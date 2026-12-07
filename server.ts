/// <reference types="node" />
import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import express, { NextFunction, Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { PRIMARY_ADMIN_EMAILS } from './src/config/constants';
import { STREAM_MAP, SUBJECTS } from './src/data/curriculum';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '.data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_PATH = path.join(DATA_DIR, 'synapse.db');

const db = new DatabaseSync(DB_PATH);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;

  CREATE TABLE IF NOT EXISTS admin_config (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS users (
    uid TEXT PRIMARY KEY,
    firstName TEXT NOT NULL,
    lastName TEXT NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT,
    phoneNormalized TEXT,
    role TEXT NOT NULL,
    status TEXT NOT NULL,
    classLevel TEXT,
    stream TEXT,
    subject TEXT,
    passwordHash TEXT NOT NULL,
    rejectionReason TEXT,
    approvedBy TEXT,
    createdAt INTEGER NOT NULL,
    updatedAt INTEGER NOT NULL,
    approvedAt INTEGER
  );

  CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phoneNormalized);
  CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

  CREATE TABLE IF NOT EXISTS account_requests (
    uid TEXT PRIMARY KEY,
    firstName TEXT NOT NULL,
    lastName TEXT NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    role TEXT NOT NULL,
    status TEXT NOT NULL,
    classLevel TEXT,
    subject TEXT,
    phone TEXT,
    rejectionReason TEXT,
    reviewedBy TEXT,
    requestedAt TEXT NOT NULL,
    createdAt INTEGER NOT NULL,
    updatedAt INTEGER NOT NULL,
    reviewedAt INTEGER
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    recipientUid TEXT NOT NULL,
    recipientRole TEXT NOT NULL,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    rejectionReason TEXT,
    accountRequestId TEXT,
    relatedRole TEXT,
    relatedName TEXT,
    relatedEmail TEXT,
    relatedSubject TEXT,
    relatedClassLevel TEXT,
    studentName TEXT,
    read INTEGER NOT NULL DEFAULT 0,
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    createdAt INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_notifs_recipient_uid ON notifications(recipientUid, createdAt);
  CREATE INDEX IF NOT EXISTS idx_notifs_recipient_role ON notifications(recipientRole, createdAt);

  CREATE TABLE IF NOT EXISTS records (
    collection TEXT NOT NULL,
    id TEXT NOT NULL,
    ownerUid TEXT,
    teacherId TEXT,
    studentUid TEXT,
    data TEXT NOT NULL,
    createdAt INTEGER NOT NULL,
    updatedAt INTEGER NOT NULL,
    PRIMARY KEY (collection, id)
  );

  CREATE INDEX IF NOT EXISTS idx_records_col_teacher ON records(collection, teacherId);
  CREATE INDEX IF NOT EXISTS idx_records_col_student ON records(collection, studentUid);
`);

const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

interface DbUserRow {
  uid: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  phone: string | null;
  phoneNormalized: string | null;
  role: 'student' | 'teacher' | 'admin';
  status: 'pending' | 'approved' | 'rejected' | 'suspended' | 'disabled';
  classLevel: string | null;
  stream: string | null;
  subject: string | null;
  passwordHash: string;
  rejectionReason: string | null;
  approvedBy: string | null;
  createdAt: number;
  updatedAt: number;
  approvedAt: number | null;
}

interface AuthenticatedRequest extends Request {
  authUser?: DbUserRow;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const original = Buffer.from(originalHex, 'hex');
    if (derived.length !== original.length) return false;
    return crypto.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}

function constantTimeEquals(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function signToken(uid: string, role: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      uid,
      role,
      iat: Date.now(),
      exp: Date.now() + TOKEN_TTL_MS,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): { uid: string; role: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;
  try {
    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(payload)
      .digest('base64url');
    const bufA = Buffer.from(sig);
    const bufB = Buffer.from(expectedSig);
    if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
      return null;
    }
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    ) as { uid?: string; role?: string; exp?: number };
    if (!decoded.uid || !decoded.role || !decoded.exp) return null;
    if (decoded.exp <= Date.now()) return null;
    return { uid: decoded.uid, role: decoded.role };
  } catch {
    return null;
  }
}

function normalizePhone(raw: string): string {
  return raw
    .trim()
    .replace(/[\s().-]/g, '')
    .replace(/^00/, '+');
}

function isValidEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim());
}

function formatFrDateTime(date = new Date()): { date: string; time: string } {
  const d = date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const t = date.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return { date: d, time: t };
}

function stripUser(row: DbUserRow) {
  return {
    uid: row.uid,
    firstName: row.firstName,
    lastName: row.lastName,
    name: row.name,
    email: row.email,
    phone: row.phone || undefined,
    role: row.role,
    status: row.status,
    classLevel: row.classLevel || undefined,
    stream: row.stream || undefined,
    subject: row.subject || undefined,
    rejectionReason: row.rejectionReason || undefined,
    approvedBy: row.approvedBy || undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    approvedAt: row.approvedAt || undefined,
  };
}

function getConfigValue(key: string): string | null {
  const row = db
    .prepare('SELECT value FROM admin_config WHERE key = ?')
    .get(key) as { value: string } | undefined;
  return row ? row.value : null;
}

function setConfigValue(key: string, value: string): void {
  db.prepare(
    'INSERT INTO admin_config (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  ).run(key, value);
}

function isAdminClaimed(): boolean {
  if (getConfigValue('admin_password_hash')) return true;
  const existingAdmin = db
    .prepare("SELECT uid FROM users WHERE role = 'admin' LIMIT 1")
    .get();
  return Boolean(existingAdmin);
}

function createNotification(params: {
  recipientUid: string;
  recipientRole: 'admin' | 'student' | 'teacher';
  type: string;
  title: string;
  message: string;
  rejectionReason?: string;
  accountRequestId?: string;
  relatedRole?: string;
  relatedName?: string;
  relatedEmail?: string;
  relatedSubject?: string;
  relatedClassLevel?: string;
  studentName?: string;
}) {
  const id = crypto.randomUUID();
  const now = Date.now();
  const { date, time } = formatFrDateTime(new Date(now));
  db.prepare(
    `INSERT INTO notifications (
      id, recipientUid, recipientRole, type, title, message,
      rejectionReason, accountRequestId, relatedRole, relatedName,
      relatedEmail, relatedSubject, relatedClassLevel, studentName,
      read, date, time, createdAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`
  ).run(
    id,
    params.recipientUid,
    params.recipientRole,
    params.type,
    params.title.slice(0, 180),
    params.message.slice(0, 600),
    params.rejectionReason || null,
    params.accountRequestId || null,
    params.relatedRole || null,
    params.relatedName || null,
    params.relatedEmail || null,
    params.relatedSubject || null,
    params.relatedClassLevel || null,
    params.studentName || null,
    date,
    time,
    now
  );
}

function mapNotificationRow(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    recipientUid: String(row.recipientUid),
    recipientRole: String(row.recipientRole),
    type: String(row.type),
    title: String(row.title),
    message: String(row.message),
    rejectionReason: row.rejectionReason ? String(row.rejectionReason) : undefined,
    accountRequestId: row.accountRequestId ? String(row.accountRequestId) : undefined,
    relatedRole: row.relatedRole ? String(row.relatedRole) : undefined,
    relatedName: row.relatedName ? String(row.relatedName) : undefined,
    relatedEmail: row.relatedEmail ? String(row.relatedEmail) : undefined,
    relatedSubject: row.relatedSubject ? String(row.relatedSubject) : undefined,
    relatedClassLevel: row.relatedClassLevel ? String(row.relatedClassLevel) : undefined,
    studentName: row.studentName ? String(row.studentName) : undefined,
    read: Boolean(row.read),
    date: String(row.date),
    time: String(row.time),
    createdAt: Number(row.createdAt),
  };
}

function ensureStudentDossier(student: DbUserRow, fallbackTeacherId: string) {
  const existing = db
    .prepare(
      "SELECT id FROM records WHERE collection = 'students' AND (id = ? OR studentUid = ?) LIMIT 1"
    )
    .get(student.uid, student.uid);
  if (existing) return;

  const now = Date.now();
  const level = student.classLevel || 'Terminale C';
  const payload = {
    uid: student.uid,
    teacherId: fallbackTeacherId,
    firstName: student.firstName || 'Élève',
    lastName: student.lastName || 'HPG',
    classLevel: level,
    stream: student.stream || STREAM_MAP[level] || 'Scientifique',
    subjects: ['Mathématiques'],
    notes: 'Compte élève validé par la Direction.',
    createdAt: now,
    updatedAt: now,
  };
  db.prepare(
    `INSERT INTO records (collection, id, ownerUid, teacherId, studentUid, data, createdAt, updatedAt)
     VALUES ('students', ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    student.uid,
    fallbackTeacherId,
    fallbackTeacherId,
    student.uid,
    JSON.stringify(payload),
    now,
    now
  );
}

function getRecordsForCollection(
  collection: string,
  user: DbUserRow
): Array<Record<string, unknown>> {
  let rows: Array<{ id: string; data: string }>;
  if (user.role === 'admin') {
    rows = db
      .prepare('SELECT id, data FROM records WHERE collection = ? ORDER BY createdAt DESC')
      .all(collection) as Array<{ id: string; data: string }>;
  } else if (user.role === 'teacher') {
    rows = db
      .prepare(
        'SELECT id, data FROM records WHERE collection = ? AND teacherId = ? ORDER BY createdAt DESC'
      )
      .all(collection, user.uid) as Array<{ id: string; data: string }>;
  } else {
    rows = db
      .prepare(
        'SELECT id, data FROM records WHERE collection = ? AND (studentUid = ? OR id = ?) ORDER BY createdAt DESC'
      )
      .all(collection, user.uid, user.uid) as Array<{ id: string; data: string }>;
  }

  return rows.map((r) => {
    const parsed = JSON.parse(r.data) as Record<string, unknown>;
    return { ...parsed, id: r.id };
  });
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ error: 'Authentification requise.' });
    return;
  }
  const verified = verifyToken(match[1].trim());
  if (!verified) {
    res.status(401).json({ error: 'Session expirée ou invalide. Veuillez vous reconnecter.' });
    return;
  }
  const user = db
    .prepare('SELECT * FROM users WHERE uid = ?')
    .get(verified.uid) as DbUserRow | undefined;
  if (!user) {
    res.status(401).json({ error: 'Compte utilisateur introuvable.' });
    return;
  }
  req.authUser = user;
  next();
}

function requireApproved(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    const user = req.authUser!;
    if (user.role !== 'admin' && user.status !== 'approved') {
      res.status(422).json({
        error: 'Votre compte est en attente de validation administrative.',
      });
      return;
    }
    next();
  });
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    const user = req.authUser!;
    if (user.role !== 'admin' || user.status !== 'approved') {
      res.status(422).json({ error: 'Action réservée exclusivement à l’administrateur.' });
      return;
    }
    next();
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // =========================================================================
  // AUTH & BOOTSTRAP ROUTES
  // =========================================================================
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/auth/bootstrap-status', (_req, res) => {
    res.json({
      adminClaimed: isAdminClaimed(),
      envPasscodeConfigured: false,
    });
  });

  app.post('/api/auth/admin-setup', (req, res) => {
    if (isAdminClaimed()) {
      res.status(409).json({
        code: 'ADMIN_ALREADY_CLAIMED',
        error:
          "L'administrateur principal est déjà configuré. Connectez-vous directement avec votre e-mail et votre mot de passe.",
      });
      return;
    }

    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const phone = String(req.body?.phone || '').trim();
    const firstName = String(req.body?.firstName || 'Direction').trim().slice(0, 80);
    const lastName = String(req.body?.lastName || 'HPG').trim().slice(0, 80);

    if (!PRIMARY_ADMIN_EMAILS.includes(email)) {
      res.status(422).json({
        error:
          "Cette adresse e-mail n'est pas autorisée pour l'activation administrateur principale.",
      });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({
        error: 'Le mot de passe administrateur doit contenir au moins 6 caractères.',
      });
      return;
    }

    const now = Date.now();
    const uid = `admin-${crypto.createHash('sha256').update(email).digest('hex').slice(0, 16)}`;
    const fullName = `${firstName} ${lastName}`.trim();
    const passwordHash = hashPassword(password);
    const phoneNorm = phone ? normalizePhone(phone) : null;

    setConfigValue('admin_password_hash', passwordHash);
    setConfigValue('admin_email', email);

    db.prepare(
      `INSERT INTO users (
        uid, firstName, lastName, name, email, phone, phoneNormalized,
        role, status, passwordHash, approvedBy, createdAt, updatedAt, approvedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'admin', 'approved', ?, ?, ?, ?, ?)
      ON CONFLICT(email) DO UPDATE SET
        passwordHash = excluded.passwordHash,
        role = 'admin',
        status = 'approved',
        updatedAt = excluded.updatedAt`
    ).run(
      uid,
      firstName,
      lastName,
      fullName,
      email,
      phone || null,
      phoneNorm,
      passwordHash,
      uid,
      now,
      now,
      now
    );

    const saved = db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(email) as unknown as DbUserRow;
    const token = signToken(saved.uid, saved.role);
    res.status(201).json({ token, user: stripUser(saved) });
  });

  app.post('/api/auth/login', (req, res) => {
    const rawIdentifier = String(
      req.body?.identifier ?? req.body?.email ?? ''
    ).trim();
    const password = String(req.body?.password ?? '');

    if (!rawIdentifier || !password) {
      res.status(400).json({
        error: 'Veuillez saisir votre adresse e-mail (ou téléphone) et votre mot de passe.',
      });
      return;
    }

    const identifierLower = rawIdentifier.toLowerCase();

    // Handle Primary Admin login
    if (PRIMARY_ADMIN_EMAILS.includes(identifierLower)) {
      let adminRow = db
        .prepare('SELECT * FROM users WHERE email = ?')
        .get(identifierLower) as DbUserRow | undefined;

      if (!isAdminClaimed()) {
        res.status(422).json({
          code: 'ADMIN_SETUP_REQUIRED',
          error:
            "Aucun mot de passe administrateur n'est encore enregistré : choisissez votre mot de passe ci-dessous pour activer votre accès.",
        });
        return;
      }

      const storedHash =
        adminRow?.passwordHash || getConfigValue('admin_password_hash');
      if (!storedHash || !verifyPassword(password, storedHash)) {
        res.status(401).json({
          error: 'Identifiants administrateur incorrects.',
        });
        return;
      }

      if (!adminRow) {
        const now = Date.now();
        const uid = `admin-${crypto
          .createHash('sha256')
          .update(identifierLower)
          .digest('hex')
          .slice(0, 16)}`;
        db.prepare(
          `INSERT INTO users (
            uid, firstName, lastName, name, email, role, status, passwordHash,
            approvedBy, createdAt, updatedAt, approvedAt
          ) VALUES (?, 'Direction', 'HPG', 'Direction HPG', ?, 'admin', 'approved', ?, ?, ?, ?, ?)`
        ).run(uid, identifierLower, storedHash, uid, now, now, now);
        adminRow = db
          .prepare('SELECT * FROM users WHERE email = ?')
          .get(identifierLower) as unknown as DbUserRow;
      }

      const token = signToken(adminRow.uid, adminRow.role);
      res.json({ token, user: stripUser(adminRow) });
      return;
    }

    // Standard user lookup by email OR normalized phone
    const phoneNorm = normalizePhone(rawIdentifier);
    let user = db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(identifierLower) as DbUserRow | undefined;

    if (!user && phoneNorm.length >= 6) {
      user = db
        .prepare('SELECT * FROM users WHERE phoneNormalized = ?')
        .get(phoneNorm) as DbUserRow | undefined;
    }

    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({
        error:
          'Identifiants incorrects. Vérifiez votre e-mail ou numéro de téléphone ainsi que votre mot de passe.',
      });
      return;
    }

    const token = signToken(user.uid, user.role);
    res.json({ token, user: stripUser(user) });
  });

  app.post('/api/auth/register', (req, res) => {
    const role = req.body?.role;
    if (role !== 'student' && role !== 'teacher') {
      res.status(400).json({
        error: 'Seuls les comptes élève ou enseignant peuvent être demandés.',
      });
      return;
    }

    const firstName = String(req.body?.firstName || '').trim().slice(0, 80);
    const lastName = String(req.body?.lastName || '').trim().slice(0, 80);
    const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 180);
    const phone = String(req.body?.phone || '').trim().slice(0, 40);
    const password = String(req.body?.password || '');
    const classLevel = String(req.body?.classLevel || 'Terminale C').trim().slice(0, 80);
    const subject = String(req.body?.subject || SUBJECTS[0]?.name || 'Mathématiques')
      .trim()
      .slice(0, 80);

    if (!firstName || !lastName) {
      res.status(400).json({ error: 'Veuillez renseigner votre prénom et votre nom.' });
      return;
    }
    if (!email || !isValidEmail(email)) {
      res.status(400).json({ error: 'Adresse e-mail invalide. Veuillez vérifier le format.' });
      return;
    }
    if (PRIMARY_ADMIN_EMAILS.includes(email)) {
      res.status(422).json({
        error:
          "Cette adresse e-mail est réservée exclusivement à l'administrateur de la plateforme.",
      });
      return;
    }
    const phoneNorm = normalizePhone(phone);
    if (!phone || phoneNorm.length < 6) {
      res.status(400).json({
        error: 'Veuillez saisir un numéro de téléphone valide (au moins 6 chiffres).',
      });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({
        error: 'Le mot de passe doit contenir au moins 6 caractères.',
      });
      return;
    }

    const existingEmail = db
      .prepare('SELECT uid FROM users WHERE email = ?')
      .get(email);
    if (existingEmail) {
      res.status(409).json({
        error: 'Cette adresse e-mail est déjà associée à un compte existant.',
      });
      return;
    }

    const existingPhone = db
      .prepare('SELECT uid FROM users WHERE phoneNormalized = ?')
      .get(phoneNorm);
    if (existingPhone) {
      res.status(409).json({
        error: 'Ce numéro de téléphone est déjà associé à un compte existant.',
      });
      return;
    }

    const uid = crypto.randomUUID();
    const fullName = `${firstName} ${lastName}`.trim().slice(0, 160);
    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const stream =
      role === 'student' ? STREAM_MAP[classLevel] || 'Général' : null;
    const passwordHash = hashPassword(password);

    db.prepare(
      `INSERT INTO users (
        uid, firstName, lastName, name, email, phone, phoneNormalized,
        role, status, classLevel, stream, subject, passwordHash,
        createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?)`
    ).run(
      uid,
      firstName,
      lastName,
      fullName,
      email,
      phone,
      phoneNorm,
      role,
      role === 'student' ? classLevel : null,
      stream,
      role === 'teacher' ? subject : null,
      passwordHash,
      now,
      now
    );

    db.prepare(
      `INSERT INTO account_requests (
        uid, firstName, lastName, name, email, role, status,
        classLevel, subject, phone, requestedAt, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?)`
    ).run(
      uid,
      firstName,
      lastName,
      fullName,
      email,
      role,
      role === 'student' ? classLevel : null,
      role === 'teacher' ? subject : null,
      phone,
      nowIso,
      now,
      now
    );

    const roleLabel = role === 'teacher' ? 'Enseignant' : 'Élève';
    createNotification({
      recipientUid: 'admin',
      recipientRole: 'admin',
      type: 'account_registration',
      title: `Nouvelle demande de compte ${roleLabel}`,
      message: `${fullName} (${email} · ${phone}) souhaite rejoindre SYNAPSE COACH en tant que ${roleLabel.toLowerCase()}.`,
      accountRequestId: uid,
      relatedRole: role,
      relatedName: fullName,
      relatedEmail: email,
      relatedSubject: role === 'teacher' ? subject : undefined,
      relatedClassLevel: role === 'student' ? classLevel : undefined,
    });

    createNotification({
      recipientUid: uid,
      recipientRole: role,
      type: 'account_registration',
      title: 'Demande d’inscription enregistrée',
      message:
        "Votre demande de création de compte a bien été transmise à l'administrateur. Elle est en attente de validation.",
      accountRequestId: uid,
      relatedRole: role,
      relatedName: fullName,
    });

    const created = db
      .prepare('SELECT * FROM users WHERE uid = ?')
      .get(uid) as unknown as DbUserRow;
    const token = signToken(created.uid, created.role);
    res.status(201).json({ token, user: stripUser(created) });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const personalNotifs = db
      .prepare(
        'SELECT * FROM notifications WHERE recipientUid = ? ORDER BY createdAt DESC LIMIT 100'
      )
      .all(user.uid)
      .map((r) => mapNotificationRow(r as Record<string, unknown>));

    res.json({
      user: stripUser(user),
      personalNotifications: personalNotifs,
    });
  });

  app.patch('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const firstName = String(req.body?.firstName || user.firstName).trim().slice(0, 80);
    const lastName = String(req.body?.lastName || user.lastName).trim().slice(0, 80);
    const phone = String(req.body?.phone ?? '').trim().slice(0, 40);
    if (!firstName || !lastName) {
      res.status(400).json({ error: 'Le prénom et le nom sont obligatoires.' });
      return;
    }
    const phoneNorm = phone ? normalizePhone(phone) : null;
    if (phoneNorm && phoneNorm.length >= 6) {
      const conflict = db
        .prepare('SELECT uid FROM users WHERE phoneNormalized = ? AND uid != ?')
        .get(phoneNorm, user.uid);
      if (conflict) {
        res.status(409).json({
          error: 'Ce numéro de téléphone est déjà utilisé par un autre compte.',
        });
        return;
      }
    }

    const name = `${firstName} ${lastName}`.trim();
    const now = Date.now();
    db.prepare(
      `UPDATE users SET firstName = ?, lastName = ?, name = ?, phone = ?, phoneNormalized = ?, updatedAt = ? WHERE uid = ?`
    ).run(firstName, lastName, name, phone || null, phoneNorm, now, user.uid);

    const updated = db
      .prepare('SELECT * FROM users WHERE uid = ?')
      .get(user.uid) as unknown as DbUserRow;
    res.json({ user: stripUser(updated) });
  });

  app.post('/api/auth/password', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const newPassword = String(req.body?.newPassword || '');
    if (newPassword.length < 6) {
      res.status(400).json({
        error: 'Le nouveau mot de passe doit contenir au moins 6 caractères.',
      });
      return;
    }
    const newHash = hashPassword(newPassword);
    db.prepare('UPDATE users SET passwordHash = ?, updatedAt = ? WHERE uid = ?').run(
      newHash,
      Date.now(),
      user.uid
    );
    if (user.role === 'admin' && PRIMARY_ADMIN_EMAILS.includes(user.email.toLowerCase())) {
      setConfigValue('admin_password_hash', newHash);
    }
    res.json({ success: true });
  });

  // =========================================================================
  // NOTIFICATIONS ROUTES (requireAuth + ownership check)
  // =========================================================================
  app.patch(
    '/api/notifications/:id/read',
    requireAuth,
    (req: AuthenticatedRequest, res) => {
      const user = req.authUser!;
      const notif = db
        .prepare('SELECT * FROM notifications WHERE id = ?')
        .get(req.params.id) as Record<string, unknown> | undefined;
      if (!notif) {
        res.status(404).json({ error: 'Notification introuvable.' });
        return;
      }
      const isOwner =
        notif.recipientUid === user.uid ||
        (user.role === 'admin' && notif.recipientRole === 'admin');
      if (!isOwner) {
        res.status(422).json({ error: 'Accès refusé.' });
        return;
      }
      db.prepare('UPDATE notifications SET read = 1 WHERE id = ?').run(req.params.id);
      res.json({ success: true });
    }
  );

  app.post(
    '/api/notifications/read-all',
    requireAuth,
    (req: AuthenticatedRequest, res) => {
      const user = req.authUser!;
      const scope = req.body?.scope === 'admin' ? 'admin' : 'personal';
      if (scope === 'admin') {
        if (user.role !== 'admin') {
          res.status(422).json({ error: 'Accès réservé à l’administrateur.' });
          return;
        }
        db.prepare("UPDATE notifications SET read = 1 WHERE recipientRole = 'admin'").run();
      } else {
        db.prepare('UPDATE notifications SET read = 1 WHERE recipientUid = ?').run(
          user.uid
        );
      }
      res.json({ success: true });
    }
  );

  app.delete(
    '/api/notifications/:id',
    requireAuth,
    (req: AuthenticatedRequest, res) => {
      const user = req.authUser!;
      const notif = db
        .prepare('SELECT * FROM notifications WHERE id = ?')
        .get(req.params.id) as Record<string, unknown> | undefined;
      if (!notif) {
        res.status(404).json({ error: 'Notification introuvable.' });
        return;
      }
      const isOwner =
        notif.recipientUid === user.uid ||
        (user.role === 'admin' && notif.recipientRole === 'admin');
      if (!isOwner) {
        res.status(422).json({ error: 'Accès refusé.' });
        return;
      }
      db.prepare('DELETE FROM notifications WHERE id = ?').run(req.params.id);
      res.json({ success: true });
    }
  );

  app.delete(
    '/api/notifications',
    requireAuth,
    (req: AuthenticatedRequest, res) => {
      const user = req.authUser!;
      const scope = req.query.scope === 'admin' ? 'admin' : 'personal';
      if (scope === 'admin') {
        if (user.role !== 'admin') {
          res.status(422).json({ error: 'Accès réservé à l’administrateur.' });
          return;
        }
        db.prepare("DELETE FROM notifications WHERE recipientRole = 'admin'").run();
      } else {
        db.prepare('DELETE FROM notifications WHERE recipientUid = ?').run(user.uid);
      }
      res.json({ success: true });
    }
  );

  // =========================================================================
  // ADMIN DIRECTORY & ACCOUNT APPROVAL ROUTES
  // =========================================================================
  app.get('/api/admin/directory', requireAdmin, (req: AuthenticatedRequest, res) => {
    const adminUser = req.authUser!;
    const userRows = db
      .prepare('SELECT * FROM users ORDER BY createdAt DESC')
      .all() as unknown as DbUserRow[];

    // Ensure every approved student has a student dossier
    userRows
      .filter((u) => u.role === 'student' && u.status === 'approved')
      .forEach((stu) => ensureStudentDossier(stu, adminUser.uid));

    const reqRows = db
      .prepare('SELECT * FROM account_requests ORDER BY createdAt DESC')
      .all() as Array<Record<string, unknown>>;

    const adminNotifRows = db
      .prepare(
        "SELECT * FROM notifications WHERE recipientRole = 'admin' ORDER BY createdAt DESC LIMIT 150"
      )
      .all() as Array<Record<string, unknown>>;

    const admins = userRows
      .filter((u) => u.role === 'admin')
      .map((u) => ({
        uid: u.uid,
        email: u.email,
        name: u.name,
        isPrimary: PRIMARY_ADMIN_EMAILS.includes(u.email.toLowerCase()),
      }));

    res.json({
      users: userRows.map(stripUser),
      accountRequests: reqRows.map((r) => ({
        id: String(r.uid),
        uid: String(r.uid),
        firstName: String(r.firstName),
        lastName: String(r.lastName),
        name: String(r.name),
        email: String(r.email),
        role: String(r.role) as 'student' | 'teacher',
        status: String(r.status),
        classLevel: r.classLevel ? String(r.classLevel) : undefined,
        subject: r.subject ? String(r.subject) : undefined,
        phone: r.phone ? String(r.phone) : undefined,
        rejectionReason: r.rejectionReason ? String(r.rejectionReason) : undefined,
        reviewedBy: r.reviewedBy ? String(r.reviewedBy) : undefined,
        requestedAt: String(r.requestedAt),
        createdAt: Number(r.createdAt),
        updatedAt: Number(r.updatedAt),
        reviewedAt: r.reviewedAt ? Number(r.reviewedAt) : undefined,
      })),
      admins,
      adminNotifications: adminNotifRows.map(mapNotificationRow),
    });
  });

  app.get(
    '/api/teacher/student-users',
    requireApproved,
    (req: AuthenticatedRequest, res) => {
      const user = req.authUser!;
      if (user.role !== 'teacher' && user.role !== 'admin') {
        res.status(422).json({ error: 'Accès refusé.' });
        return;
      }
      const rows = db
        .prepare("SELECT * FROM users WHERE role = 'student' ORDER BY createdAt DESC")
        .all() as unknown as DbUserRow[];
      res.json({ studentUsers: rows.map(stripUser) });
    }
  );

  app.post(
    '/api/admin/requests/:uid/approve',
    requireAdmin,
    (req: AuthenticatedRequest, res) => {
      const admin = req.authUser!;
      const targetUid = req.params.uid;
      const targetUser = db
        .prepare('SELECT * FROM users WHERE uid = ?')
        .get(targetUid) as DbUserRow | undefined;
      if (!targetUser) {
        res.status(404).json({ error: 'Utilisateur introuvable.' });
        return;
      }
      const now = Date.now();
      db.prepare(
        `UPDATE users SET status = 'approved', rejectionReason = NULL, approvedBy = ?, approvedAt = ?, updatedAt = ? WHERE uid = ?`
      ).run(admin.uid, now, now, targetUid);

      db.prepare(
        `UPDATE account_requests SET status = 'approved', rejectionReason = NULL, reviewedBy = ?, reviewedAt = ?, updatedAt = ? WHERE uid = ?`
      ).run(admin.uid, now, now, targetUid);

      if (targetUser.role === 'student') {
        ensureStudentDossier(targetUser, admin.uid);
      }

      createNotification({
        recipientUid: targetUid,
        recipientRole: targetUser.role === 'teacher' ? 'teacher' : 'student',
        type: 'account_approved',
        title: 'Compte validé par la Direction',
        message:
          targetUser.role === 'teacher'
            ? 'Votre compte enseignant a été approuvé. Vous pouvez maintenant accéder à votre espace pédagogique.'
            : 'Votre compte élève a été approuvé. Vous pouvez maintenant accéder à vos cours, séances et devoirs.',
        accountRequestId: targetUid,
        relatedRole: targetUser.role,
        relatedName: targetUser.name,
      });

      res.json({ success: true });
    }
  );

  app.post(
    '/api/admin/requests/:uid/reject',
    requireAdmin,
    (req: AuthenticatedRequest, res) => {
      const admin = req.authUser!;
      const targetUid = req.params.uid;
      const targetUser = db
        .prepare('SELECT * FROM users WHERE uid = ?')
        .get(targetUid) as DbUserRow | undefined;
      if (!targetUser) {
        res.status(404).json({ error: 'Utilisateur introuvable.' });
        return;
      }
      if (targetUser.role === 'admin') {
        res.status(400).json({ error: 'Impossible de refuser un administrateur.' });
        return;
      }
      const cleanReason =
        String(req.body?.reason || '').trim() ||
        'Demande refusée par l’administration après examen du dossier.';
      const now = Date.now();

      db.prepare(
        `UPDATE users SET status = 'rejected', rejectionReason = ?, updatedAt = ? WHERE uid = ?`
      ).run(cleanReason, now, targetUid);

      db.prepare(
        `UPDATE account_requests SET status = 'rejected', rejectionReason = ?, reviewedBy = ?, reviewedAt = ?, updatedAt = ? WHERE uid = ?`
      ).run(cleanReason, admin.uid, now, now, targetUid);

      createNotification({
        recipientUid: targetUid,
        recipientRole: targetUser.role === 'teacher' ? 'teacher' : 'student',
        type: 'account_rejected',
        title: 'Demande de compte refusée',
        message: `Votre demande d’accès a été refusée par l’administration. Motif : ${cleanReason}`,
        rejectionReason: cleanReason,
        accountRequestId: targetUid,
        relatedRole: targetUser.role,
        relatedName: targetUser.name,
      });

      res.json({ success: true });
    }
  );

  app.post(
    '/api/admin/users/:uid/status',
    requireAdmin,
    (req: AuthenticatedRequest, res) => {
      const admin = req.authUser!;
      const targetUid = req.params.uid;
      const status = req.body?.status;
      if (!['approved', 'rejected', 'suspended', 'disabled'].includes(status)) {
        res.status(400).json({ error: 'Statut invalide.' });
        return;
      }
      if (targetUid === admin.uid && status !== 'approved') {
        res.status(400).json({
          error: 'Vous ne pouvez pas suspendre votre propre compte administrateur.',
        });
        return;
      }

      const targetUser = db
        .prepare('SELECT * FROM users WHERE uid = ?')
        .get(targetUid) as DbUserRow | undefined;
      if (!targetUser) {
        res.status(404).json({ error: 'Utilisateur introuvable.' });
        return;
      }

      if (status === 'approved') {
        const now = Date.now();
        db.prepare(
          `UPDATE users SET status = 'approved', rejectionReason = NULL, approvedBy = ?, approvedAt = ?, updatedAt = ? WHERE uid = ?`
        ).run(admin.uid, now, now, targetUid);
        db.prepare(
          `UPDATE account_requests SET status = 'approved', rejectionReason = NULL, reviewedBy = ?, reviewedAt = ?, updatedAt = ? WHERE uid = ?`
        ).run(admin.uid, now, now, targetUid);
        if (targetUser.role === 'student') {
          ensureStudentDossier(targetUser, admin.uid);
        }
        createNotification({
          recipientUid: targetUid,
          recipientRole: targetUser.role === 'teacher' ? 'teacher' : 'student',
          type: 'account_approved',
          title: 'Compte réactivé par la Direction',
          message: 'Votre accès à SYNAPSE COACH a été réactivé par l’administrateur.',
          accountRequestId: targetUid,
          relatedRole: targetUser.role,
          relatedName: targetUser.name,
        });
        res.json({ success: true });
        return;
      }

      const cleanReason =
        String(req.body?.reason || '').trim() ||
        (status === 'suspended'
          ? 'Compte temporairement suspendu par la Direction.'
          : status === 'disabled'
          ? 'Compte désactivé par la Direction.'
          : 'Demande refusée par l’administration après examen du dossier.');

      const now = Date.now();
      db.prepare(
        `UPDATE users SET status = ?, rejectionReason = ?, updatedAt = ? WHERE uid = ?`
      ).run(status, cleanReason, now, targetUid);
      db.prepare(
        `UPDATE account_requests SET status = ?, rejectionReason = ?, reviewedBy = ?, reviewedAt = ?, updatedAt = ? WHERE uid = ?`
      ).run(status, cleanReason, admin.uid, now, now, targetUid);

      createNotification({
        recipientUid: targetUid,
        recipientRole: targetUser.role === 'teacher' ? 'teacher' : 'student',
        type:
          status === 'rejected'
            ? 'account_rejected'
            : status === 'suspended'
            ? 'account_suspended'
            : 'account_disabled',
        title:
          status === 'rejected'
            ? 'Demande de compte refusée'
            : status === 'suspended'
            ? 'Compte suspendu'
            : 'Compte désactivé',
        message: cleanReason,
        rejectionReason: cleanReason,
        accountRequestId: targetUid,
        relatedRole: targetUser.role,
        relatedName: targetUser.name,
      });

      res.json({ success: true });
    }
  );

  app.post('/api/admin/teachers', requireAdmin, (req: AuthenticatedRequest, res) => {
    const admin = req.authUser!;
    const firstName = String(req.body?.firstName || '').trim().slice(0, 80);
    const lastName = String(req.body?.lastName || '').trim().slice(0, 80);
    const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 180);
    const phone = String(req.body?.phone || '').trim().slice(0, 40);
    const subject = String(req.body?.subject || SUBJECTS[0]?.name || 'Mathématiques')
      .trim()
      .slice(0, 80);
    const password = String(req.body?.password || '');

    if (!firstName || !lastName || !email || !isValidEmail(email)) {
      res.status(400).json({ error: 'Informations enseignant incomplètes ou invalides.' });
      return;
    }
    if (PRIMARY_ADMIN_EMAILS.includes(email)) {
      res.status(400).json({ error: 'Cette adresse est réservée à l’administrateur.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({
        error: 'Le mot de passe doit contenir au moins 6 caractères.',
      });
      return;
    }
    if (db.prepare('SELECT uid FROM users WHERE email = ?').get(email)) {
      res.status(409).json({ error: 'Cette adresse e-mail est déjà utilisée.' });
      return;
    }
    const phoneNorm = phone ? normalizePhone(phone) : null;
    if (phoneNorm && phoneNorm.length >= 6) {
      if (db.prepare('SELECT uid FROM users WHERE phoneNormalized = ?').get(phoneNorm)) {
        res.status(409).json({ error: 'Ce numéro de téléphone est déjà utilisé.' });
        return;
      }
    }

    const uid = crypto.randomUUID();
    const fullName = `${firstName} ${lastName}`.trim();
    const now = Date.now();
    db.prepare(
      `INSERT INTO users (
        uid, firstName, lastName, name, email, phone, phoneNormalized,
        role, status, subject, passwordHash, approvedBy, createdAt, updatedAt, approvedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'teacher', 'approved', ?, ?, ?, ?, ?, ?)`
    ).run(
      uid,
      firstName,
      lastName,
      fullName,
      email,
      phone || null,
      phoneNorm,
      subject,
      hashPassword(password),
      admin.uid,
      now,
      now,
      now
    );

    const created = db
      .prepare('SELECT * FROM users WHERE uid = ?')
      .get(uid) as unknown as DbUserRow;
    res.status(201).json({ user: stripUser(created) });
  });

  app.delete('/api/admin/users/:uid', requireAdmin, (req: AuthenticatedRequest, res) => {
    const admin = req.authUser!;
    const targetUid = req.params.uid;
    if (targetUid === admin.uid) {
      res.status(400).json({ error: 'Impossible de supprimer votre propre compte.' });
      return;
    }
    const target = db
      .prepare('SELECT role FROM users WHERE uid = ?')
      .get(targetUid) as { role: string } | undefined;
    if (target?.role === 'admin') {
      res.status(422).json({ error: 'Impossible de supprimer un administrateur principal.' });
      return;
    }
    db.prepare('DELETE FROM users WHERE uid = ?').run(targetUid);
    db.prepare('DELETE FROM account_requests WHERE uid = ?').run(targetUid);
    res.json({ success: true });
  });

  app.post(
    '/api/admin/admins/:uid/revoke',
    requireAdmin,
    (req: AuthenticatedRequest, res) => {
      const admin = req.authUser!;
      const targetUid = req.params.uid;
      if (targetUid === admin.uid) {
        res.status(400).json({
          error: 'Impossible de révoquer vos propres droits administrateur.',
        });
        return;
      }
      const target = db
        .prepare('SELECT email FROM users WHERE uid = ?')
        .get(targetUid) as { email: string } | undefined;
      if (target && PRIMARY_ADMIN_EMAILS.includes(target.email.toLowerCase())) {
        res.status(422).json({
          error: 'Impossible de révoquer un administrateur principal.',
        });
        return;
      }
      db.prepare("UPDATE users SET role = 'teacher', updatedAt = ? WHERE uid = ?").run(
        Date.now(),
        targetUid
      );
      res.json({ success: true });
    }
  );

  // =========================================================================
  // PEDAGOGICAL WORKSPACE & CRUD ROUTES (requireApproved + RBAC ownership)
  // =========================================================================
  app.get('/api/workspace', requireApproved, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    if (user.role === 'student') {
      ensureStudentDossier(user, user.approvedBy || user.uid);
    }
    res.json({
      students: getRecordsForCollection('students', user),
      sessions: getRecordsForCollection('sessions', user),
      objectives: getRecordsForCollection('objectives', user),
      notionStatuses: getRecordsForCollection('notionStatuses', user),
      resources: getRecordsForCollection('resources', user),
      schoolLogs: getRecordsForCollection('schoolLogs', user),
      scheduledSessions: getRecordsForCollection('scheduledSessions', user),
      evaluations: getRecordsForCollection('evaluations', user),
      submissions: getRecordsForCollection('submissions', user),
    });
  });

  // Students CRUD
  app.post('/api/students', requireApproved, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    if (user.role !== 'admin' && user.role !== 'teacher') {
      res.status(422).json({ error: 'Accès refusé.' });
      return;
    }
    const body = req.body ?? {};
    const teacherId =
      user.role === 'admin' && body.teacherId ? String(body.teacherId) : user.uid;
    const now = Date.now();
    const id = crypto.randomUUID();
    const payload = {
      teacherId,
      uid: body.uid ? String(body.uid) : undefined,
      firstName: String(body.firstName || '').trim(),
      lastName: String(body.lastName || '').trim(),
      classLevel: String(body.classLevel || 'Terminale C').trim(),
      stream: String(body.stream || 'Général').trim(),
      subjects: Array.isArray(body.subjects) ? body.subjects : ['Mathématiques'],
      parentPhone: body.parentPhone ? String(body.parentPhone).trim() : undefined,
      parentEmail: body.parentEmail ? String(body.parentEmail).trim() : undefined,
      notes: body.notes ? String(body.notes).trim() : undefined,
      createdAt: now,
      updatedAt: now,
    };
    db.prepare(
      `INSERT INTO records (collection, id, ownerUid, teacherId, studentUid, data, createdAt, updatedAt)
       VALUES ('students', ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      user.uid,
      teacherId,
      payload.uid || null,
      JSON.stringify(payload),
      now,
      now
    );
    res.status(201).json({ ...payload, id });
  });

  app.patch('/api/students/:id', requireApproved, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    if (user.role !== 'admin' && user.role !== 'teacher') {
      res.status(422).json({ error: 'Accès refusé.' });
      return;
    }
    const existing = db
      .prepare("SELECT * FROM records WHERE collection = 'students' AND id = ?")
      .get(req.params.id) as { teacherId: string; studentUid: string | null; data: string } | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Fiche élève introuvable.' });
      return;
    }
    if (user.role !== 'admin' && existing.teacherId !== user.uid) {
      res.status(422).json({ error: 'Accès refusé.' });
      return;
    }
    const prev = JSON.parse(existing.data) as Record<string, unknown>;
    const body = req.body ?? {};
    const teacherId =
      user.role === 'admin' && body.teacherId
        ? String(body.teacherId)
        : String(prev.teacherId || user.uid);
    const now = Date.now();
    const updated = {
      ...prev,
      teacherId,
      firstName: body.firstName ?? prev.firstName,
      lastName: body.lastName ?? prev.lastName,
      classLevel: body.classLevel ?? prev.classLevel,
      stream: body.stream ?? prev.stream,
      subjects: Array.isArray(body.subjects) ? body.subjects : prev.subjects,
      parentPhone: body.parentPhone !== undefined ? body.parentPhone : prev.parentPhone,
      parentEmail: body.parentEmail !== undefined ? body.parentEmail : prev.parentEmail,
      notes: body.notes !== undefined ? body.notes : prev.notes,
      updatedAt: now,
    };
    db.prepare(
      "UPDATE records SET teacherId = ?, data = ?, updatedAt = ? WHERE collection = 'students' AND id = ?"
    ).run(teacherId, JSON.stringify(updated), now, req.params.id);
    res.json({ ...updated, id: req.params.id });
  });

  app.delete('/api/students/:id', requireApproved, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    if (user.role !== 'admin' && user.role !== 'teacher') {
      res.status(422).json({ error: 'Accès refusé.' });
      return;
    }
    const existing = db
      .prepare("SELECT teacherId FROM records WHERE collection = 'students' AND id = ?")
      .get(req.params.id) as { teacherId: string } | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Fiche élève introuvable.' });
      return;
    }
    if (user.role !== 'admin' && existing.teacherId !== user.uid) {
      res.status(422).json({ error: 'Accès refusé.' });
      return;
    }
    db.prepare("DELETE FROM records WHERE collection = 'students' AND id = ?").run(
      req.params.id
    );
    res.json({ success: true });
  });

  // Sessions CRUD (+ atomic NotionStatus upsert)
  app.post('/api/sessions', requireApproved, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    if (user.role !== 'admin' && user.role !== 'teacher') {
      res.status(422).json({ error: 'Accès refusé.' });
      return;
    }
    const body = req.body ?? {};
    const data = body.session ?? body;
    const notionStatusVal = body.notionStatusVal || 'studied';
    const teacherId =
      user.role === 'admin' && data.teacherId ? String(data.teacherId) : user.uid;
    const now = Date.now();
    const id = crypto.randomUUID();
    const sesPayload = {
      studentId: String(data.studentId || ''),
      studentUid: data.studentUid ? String(data.studentUid) : undefined,
      teacherId,
      date: String(data.date || ''),
      durationMinutes: Number(data.durationMinutes || 60),
      subjectId: String(data.subjectId || 'maths'),
      chapter: String(data.chapter || ''),
      notion: String(data.notion || ''),
      objective: String(data.objective || ''),
      contentWorked: data.contentWorked ? String(data.contentWorked) : undefined,
      appreciation: String(data.appreciation || ''),
      rating: data.rating || {},
      createdAt: now,
      updatedAt: now,
    };

    db.prepare(
      `INSERT INTO records (collection, id, ownerUid, teacherId, studentUid, data, createdAt, updatedAt)
       VALUES ('sessions', ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      user.uid,
      teacherId,
      sesPayload.studentUid || null,
      JSON.stringify(sesPayload),
      now,
      now
    );

    const subjectName =
      SUBJECTS.find((s) => s.id === sesPayload.subjectId)?.name || 'Mathématiques';
    const existingNotions = db
      .prepare("SELECT id, data FROM records WHERE collection = 'notionStatuses'")
      .all() as Array<{ id: string; data: string }>;

    const matched = existingNotions.find((row) => {
      const parsed = JSON.parse(row.data) as {
        studentId?: string;
        notion?: string;
      };
      return (
        parsed.studentId === sesPayload.studentId &&
        String(parsed.notion || '').toLowerCase() === sesPayload.notion.toLowerCase()
      );
    });

    if (matched) {
      const prevNs = JSON.parse(matched.data) as Record<string, unknown>;
      const updatedNs = {
        ...prevNs,
        status: notionStatusVal,
        sessionCount: Number(prevNs.sessionCount || 0) + 1,
        updatedAt: now,
      };
      db.prepare(
        "UPDATE records SET data = ?, updatedAt = ? WHERE collection = 'notionStatuses' AND id = ?"
      ).run(JSON.stringify(updatedNs), now, matched.id);
    } else {
      const nsId = crypto.randomUUID();
      const nsPayload = {
        studentId: sesPayload.studentId,
        studentUid: sesPayload.studentUid,
        teacherId,
        subject: subjectName,
        chapter: sesPayload.chapter,
        notion: sesPayload.notion,
        status: notionStatusVal,
        sessionCount: 1,
        updatedAt: now,
      };
      db.prepare(
        `INSERT INTO records (collection, id, ownerUid, teacherId, studentUid, data, createdAt, updatedAt)
         VALUES ('notionStatuses', ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        nsId,
        user.uid,
        teacherId,
        sesPayload.studentUid || null,
        JSON.stringify(nsPayload),
        now,
        now
      );
    }

    res.status(201).json({ ...sesPayload, id });
  });

  // Objectives CRUD
  app.post('/api/objectives', requireApproved, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    if (user.role !== 'admin' && user.role !== 'teacher') {
      res.status(422).json({ error: 'Accès refusé.' });
      return;
    }
    const body = req.body ?? {};
    const teacherId =
      user.role === 'admin' && body.teacherId ? String(body.teacherId) : user.uid;
    const now = Date.now();
    const id = crypto.randomUUID();
    const payload = {
      studentId: String(body.studentId || ''),
      studentUid: body.studentUid ? String(body.studentUid) : undefined,
      teacherId,
      title: String(body.title || ''),
      description: body.description ? String(body.description) : undefined,
      targetDate: body.targetDate ? String(body.targetDate) : undefined,
      status: body.status || 'in_progress',
      progressPercent: Number(body.progressPercent ?? 0),
      createdAt: now,
      updatedAt: now,
    };
    db.prepare(
      `INSERT INTO records (collection, id, ownerUid, teacherId, studentUid, data, createdAt, updatedAt)
       VALUES ('objectives', ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      user.uid,
      teacherId,
      payload.studentUid || null,
      JSON.stringify(payload),
      now,
      now
    );
    res.status(201).json({ ...payload, id });
  });

  app.patch('/api/objectives/:id', requireApproved, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    if (user.role !== 'admin' && user.role !== 'teacher') {
      res.status(422).json({ error: 'Accès refusé.' });
      return;
    }
    const existing = db
      .prepare("SELECT teacherId, data FROM records WHERE collection = 'objectives' AND id = ?")
      .get(req.params.id) as { teacherId: string; data: string } | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Objectif introuvable.' });
      return;
    }
    if (user.role !== 'admin' && existing.teacherId !== user.uid) {
      res.status(422).json({ error: 'Accès refusé.' });
      return;
    }
    const prev = JSON.parse(existing.data) as Record<string, unknown>;
    const status = req.body?.status || prev.status;
    const now = Date.now();
    const updated = {
      ...prev,
      status,
      progressPercent:
        status === 'achieved'
          ? 100
          : req.body?.progressPercent ?? prev.progressPercent,
      updatedAt: now,
    };
    db.prepare(
      "UPDATE records SET data = ?, updatedAt = ? WHERE collection = 'objectives' AND id = ?"
    ).run(JSON.stringify(updated), now, req.params.id);
    res.json({ ...updated, id: req.params.id });
  });

  // Notion Statuses CRUD
  app.post('/api/notion-statuses', requireApproved, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    if (user.role !== 'admin' && user.role !== 'teacher') {
      res.status(422).json({ error: 'Accès refusé.' });
      return;
    }
    const body = req.body ?? {};
    const now = Date.now();
    const id = crypto.randomUUID();
    const payload = {
      studentId: String(body.studentId || ''),
      studentUid: body.studentUid ? String(body.studentUid) : undefined,
      teacherId: user.uid,
      subject: String(body.subject || ''),
      chapter: String(body.chapter || ''),
      notion: String(body.notion || ''),
      status: body.status || 'studied',
      sessionCount: Number(body.sessionCount ?? 0),
      updatedAt: now,
    };
    db.prepare(
      `INSERT INTO records (collection, id, ownerUid, teacherId, studentUid, data, createdAt, updatedAt)
       VALUES ('notionStatuses', ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      user.uid,
      user.uid,
      payload.studentUid || null,
      JSON.stringify(payload),
      now,
      now
    );
    res.status(201).json({ ...payload, id });
  });

  app.patch(
    '/api/notion-statuses/:id',
    requireApproved,
    (req: AuthenticatedRequest, res) => {
      const user = req.authUser!;
      if (user.role !== 'admin' && user.role !== 'teacher') {
        res.status(422).json({ error: 'Accès refusé.' });
        return;
      }
      const existing = db
        .prepare(
          "SELECT teacherId, data FROM records WHERE collection = 'notionStatuses' AND id = ?"
        )
        .get(req.params.id) as { teacherId: string; data: string } | undefined;
      if (!existing) {
        res.status(404).json({ error: 'Notion introuvable.' });
        return;
      }
      if (user.role !== 'admin' && existing.teacherId !== user.uid) {
        res.status(422).json({ error: 'Accès refusé.' });
        return;
      }
      const prev = JSON.parse(existing.data) as Record<string, unknown>;
      const now = Date.now();
      const updated = {
        ...prev,
        status: req.body?.status || prev.status,
        updatedAt: now,
      };
      db.prepare(
        "UPDATE records SET data = ?, updatedAt = ? WHERE collection = 'notionStatuses' AND id = ?"
      ).run(JSON.stringify(updated), now, req.params.id);
      res.json({ ...updated, id: req.params.id });
    }
  );

  // Resources CRUD
  app.post('/api/resources', requireApproved, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    if (user.role !== 'admin' && user.role !== 'teacher') {
      res.status(422).json({ error: 'Accès refusé.' });
      return;
    }
    const body = req.body ?? {};
    const teacherId =
      user.role === 'admin' && body.teacherId ? String(body.teacherId) : user.uid;
    const now = Date.now();
    const id = crypto.randomUUID();
    const payload = {
      teacherId,
      studentId: body.studentId ? String(body.studentId) : undefined,
      studentUid: body.studentUid ? String(body.studentUid) : undefined,
      title: String(body.title || ''),
      chapter: String(body.chapter || ''),
      subjectId: String(body.subjectId || 'maths'),
      classLevel: body.classLevel ? String(body.classLevel) : undefined,
      stream: body.stream ? String(body.stream) : undefined,
      fileUrl: String(body.fileUrl || ''),
      fileName: String(body.fileName || ''),
      fileSize: Number(body.fileSize || 0),
      description: body.description ? String(body.description) : undefined,
      isHomework: body.isHomework ? true : undefined,
      deadlineDays: body.deadlineDays ? Number(body.deadlineDays) : undefined,
      uploadedAt: new Date(now).toISOString(),
    };
    db.prepare(
      `INSERT INTO records (collection, id, ownerUid, teacherId, studentUid, data, createdAt, updatedAt)
       VALUES ('resources', ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      user.uid,
      teacherId,
      payload.studentUid || null,
      JSON.stringify(payload),
      now,
      now
    );
    res.status(201).json({ ...payload, id });
  });

  // School Logs CRUD
  app.post('/api/school-logs', requireApproved, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const body = req.body ?? {};
    const now = Date.now();
    const id = crypto.randomUUID();
    const studentUid =
      user.role === 'student' ? user.uid : String(body.studentUid || user.uid);
    const studentName = String(body.studentName || user.name);
    const teacherId = String(body.teacherId || user.approvedBy || user.uid);
    const comprehensionLevel = String(body.comprehensionLevel || 'bien_compris');
    const payload = {
      studentId: String(body.studentId || studentUid),
      studentUid,
      studentName,
      teacherId,
      subject: String(body.subject || ''),
      chapterOrNotion: String(body.chapterOrNotion || ''),
      courseDate: String(body.courseDate || ''),
      comprehensionLevel,
      createdAt: now,
    };
    db.prepare(
      `INSERT INTO records (collection, id, ownerUid, teacherId, studentUid, data, createdAt, updatedAt)
       VALUES ('schoolLogs', ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, user.uid, teacherId, studentUid, JSON.stringify(payload), now, now);

    createNotification({
      recipientUid: 'admin',
      recipientRole: 'admin',
      type: 'session_alert',
      title: `Notion déclarée (${payload.subject})`,
      message: `${studentName} a déclaré la notion « ${payload.chapterOrNotion} » (${
        comprehensionLevel === 'en_difficulte'
          ? 'En difficulté'
          : comprehensionLevel === 'a_approfondir'
          ? 'À approfondir'
          : 'Bien compris'
      }).`,
      studentName,
    });

    res.status(201).json({ ...payload, id });
  });

  app.delete(
    '/api/school-logs/:id',
    requireApproved,
    (req: AuthenticatedRequest, res) => {
      const user = req.authUser!;
      const existing = db
        .prepare(
          "SELECT ownerUid, teacherId, studentUid FROM records WHERE collection = 'schoolLogs' AND id = ?"
        )
        .get(req.params.id) as
        | { ownerUid: string; teacherId: string; studentUid: string | null }
        | undefined;
      if (!existing) {
        res.status(404).json({ error: 'Journal introuvable.' });
        return;
      }
      const allowed =
        user.role === 'admin' ||
        existing.ownerUid === user.uid ||
        existing.studentUid === user.uid ||
        existing.teacherId === user.uid;
      if (!allowed) {
        res.status(422).json({ error: 'Accès refusé.' });
        return;
      }
      db.prepare("DELETE FROM records WHERE collection = 'schoolLogs' AND id = ?").run(
        req.params.id
      );
      res.json({ success: true });
    }
  );

  // Scheduled Sessions CRUD
  app.post(
    '/api/scheduled-sessions',
    requireApproved,
    (req: AuthenticatedRequest, res) => {
      const user = req.authUser!;
      if (user.role !== 'admin' && user.role !== 'teacher') {
        res.status(422).json({ error: 'Accès refusé.' });
        return;
      }
      const body = req.body ?? {};
      const now = Date.now();
      const id = crypto.randomUUID();
      const payload = {
        studentId: String(body.studentId || ''),
        studentUid: body.studentUid ? String(body.studentUid) : undefined,
        studentName: String(body.studentName || ''),
        teacherId: user.uid,
        schoolLogId: body.schoolLogId ? String(body.schoolLogId) : undefined,
        subject: String(body.subject || ''),
        notion: String(body.notion || ''),
        sessionDate: String(body.sessionDate || ''),
        sessionTime: String(body.sessionTime || ''),
        keyPoints: String(body.keyPoints || ''),
        status: 'scheduled',
        createdAt: now,
      };
      db.prepare(
        `INSERT INTO records (collection, id, ownerUid, teacherId, studentUid, data, createdAt, updatedAt)
         VALUES ('scheduledSessions', ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        user.uid,
        user.uid,
        payload.studentUid || null,
        JSON.stringify(payload),
        now,
        now
      );
      res.status(201).json({ ...payload, id });
    }
  );

  app.patch(
    '/api/scheduled-sessions/:id',
    requireApproved,
    (req: AuthenticatedRequest, res) => {
      const user = req.authUser!;
      if (user.role !== 'admin' && user.role !== 'teacher') {
        res.status(422).json({ error: 'Accès refusé.' });
        return;
      }
      const existing = db
        .prepare(
          "SELECT teacherId, data FROM records WHERE collection = 'scheduledSessions' AND id = ?"
        )
        .get(req.params.id) as { teacherId: string; data: string } | undefined;
      if (!existing) {
        res.status(404).json({ error: 'Séance planifiée introuvable.' });
        return;
      }
      if (user.role !== 'admin' && existing.teacherId !== user.uid) {
        res.status(422).json({ error: 'Accès refusé.' });
        return;
      }
      const prev = JSON.parse(existing.data) as Record<string, unknown>;
      const now = Date.now();
      const updated = {
        ...prev,
        status: req.body?.status || prev.status,
      };
      db.prepare(
        "UPDATE records SET data = ?, updatedAt = ? WHERE collection = 'scheduledSessions' AND id = ?"
      ).run(JSON.stringify(updated), now, req.params.id);
      res.json({ ...updated, id: req.params.id });
    }
  );

  app.delete(
    '/api/scheduled-sessions/:id',
    requireApproved,
    (req: AuthenticatedRequest, res) => {
      const user = req.authUser!;
      if (user.role !== 'admin' && user.role !== 'teacher') {
        res.status(422).json({ error: 'Accès refusé.' });
        return;
      }
      const existing = db
        .prepare(
          "SELECT teacherId FROM records WHERE collection = 'scheduledSessions' AND id = ?"
        )
        .get(req.params.id) as { teacherId: string } | undefined;
      if (!existing) {
        res.status(404).json({ error: 'Séance planifiée introuvable.' });
        return;
      }
      if (user.role !== 'admin' && existing.teacherId !== user.uid) {
        res.status(422).json({ error: 'Accès refusé.' });
        return;
      }
      db.prepare(
        "DELETE FROM records WHERE collection = 'scheduledSessions' AND id = ?"
      ).run(req.params.id);
      res.json({ success: true });
    }
  );

  // Evaluations CRUD
  app.post('/api/evaluations', requireApproved, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const body = req.body ?? {};
    const now = Date.now();
    const id = crypto.randomUUID();
    const studentUid =
      user.role === 'student'
        ? user.uid
        : body.studentUid
        ? String(body.studentUid)
        : undefined;
    const teacherId =
      user.role === 'teacher' || user.role === 'admin'
        ? user.uid
        : String(body.teacherId || user.uid);
    const payload = {
      studentId: String(body.studentId || studentUid || user.uid),
      studentUid,
      studentName: body.studentName ? String(body.studentName) : undefined,
      teacherId,
      classLevel: String(body.classLevel || 'Terminale C'),
      stream: body.stream ? String(body.stream) : undefined,
      subject: String(body.subject || 'Mathématiques'),
      notionsEvaluated: Array.isArray(body.notionsEvaluated)
        ? body.notionsEvaluated
        : undefined,
      title: String(body.title || ''),
      totalScore: Number(body.totalScore || 20),
      deadline: body.deadline ? String(body.deadline) : undefined,
      instructions: String(body.instructions || ''),
      exercises: Array.isArray(body.exercises) ? body.exercises : [],
      createdAt: now,
    };
    db.prepare(
      `INSERT INTO records (collection, id, ownerUid, teacherId, studentUid, data, createdAt, updatedAt)
       VALUES ('evaluations', ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      user.uid,
      teacherId,
      studentUid || null,
      JSON.stringify(payload),
      now,
      now
    );
    res.status(201).json({ ...payload, id });
  });

  // Assignment Submissions CRUD
  app.post('/api/submissions', requireApproved, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const body = req.body ?? {};
    const now = Date.now();
    const id = crypto.randomUUID();
    const studentUid =
      user.role === 'student' ? user.uid : String(body.studentUid || user.uid);
    const teacherId = body.teacherId ? String(body.teacherId) : user.approvedBy || user.uid;
    const payload = {
      evaluationId: String(body.evaluationId || ''),
      studentId: String(body.studentId || studentUid),
      studentUid,
      teacherId,
      comment: body.comment ? String(body.comment) : undefined,
      fileName: body.fileName ? String(body.fileName) : undefined,
      fileSize: body.fileSize !== undefined ? Number(body.fileSize) : undefined,
      fileDataUrl: body.fileDataUrl ? String(body.fileDataUrl) : undefined,
      status: 'submitted',
      submittedAt: new Date(now).toLocaleString('fr-FR'),
      createdAt: now,
    };
    db.prepare(
      `INSERT INTO records (collection, id, ownerUid, teacherId, studentUid, data, createdAt, updatedAt)
       VALUES ('submissions', ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, user.uid, teacherId, studentUid, JSON.stringify(payload), now, now);

    const studentName = String(body.studentName || user.name);
    createNotification({
      recipientUid: 'admin',
      recipientRole: 'admin',
      type: 'session_alert',
      title: 'Nouveau devoir rendu',
      message: `${studentName} a soumis un travail${
        payload.fileName ? ` (${payload.fileName})` : ''
      }.`,
      studentName,
    });

    res.status(201).json({ ...payload, id });
  });

  app.patch(
    '/api/submissions/:id/review',
    requireApproved,
    (req: AuthenticatedRequest, res) => {
      const user = req.authUser!;
      if (user.role !== 'admin' && user.role !== 'teacher') {
        res.status(422).json({ error: 'Accès refusé.' });
        return;
      }
      const existing = db
        .prepare(
          "SELECT teacherId, studentUid, data FROM records WHERE collection = 'submissions' AND id = ?"
        )
        .get(req.params.id) as
        | { teacherId: string; studentUid: string | null; data: string }
        | undefined;
      if (!existing) {
        res.status(404).json({ error: 'Devoir soumis introuvable.' });
        return;
      }
      if (user.role !== 'admin' && existing.teacherId !== user.uid) {
        res.status(422).json({ error: 'Accès refusé.' });
        return;
      }
      const status = req.body?.status === 'validated' ? 'validated' : 'needs_revision';
      const feedback = String(req.body?.feedback || '').slice(0, 1000);
      const prev = JSON.parse(existing.data) as Record<string, unknown>;
      const now = Date.now();
      const updated = {
        ...prev,
        status,
        ...(feedback ? { teacherFeedback: feedback } : {}),
      };
      db.prepare(
        "UPDATE records SET data = ?, updatedAt = ? WHERE collection = 'submissions' AND id = ?"
      ).run(JSON.stringify(updated), now, req.params.id);

      if (existing.studentUid) {
        createNotification({
          recipientUid: existing.studentUid,
          recipientRole: 'student',
          type: 'general',
          title:
            status === 'validated'
              ? 'Devoir validé'
              : 'Révision demandée sur votre devoir',
          message: feedback
            ? `${
                status === 'validated'
                  ? 'Votre devoir a été validé.'
                  : 'Une correction est demandée.'
              } Appréciation : ${feedback}`
            : status === 'validated'
            ? 'Votre devoir rendu a été validé par la Direction / votre enseignant.'
            : 'Votre enseignant / la Direction demande une révision sur votre devoir.',
        });
      }

      res.json({ ...updated, id: req.params.id });
    }
  );

  // =========================================================================
  // AI EVALUATION GENERATOR (Protected by requireApproved)
  // =========================================================================
  app.post('/api/generate-evaluation', requireApproved, async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({
          error:
            'La clé Gemini API n’est pas configurée côté serveur (Settings > Secrets).',
        });
        return;
      }

      const {
        studentName = 'Élève',
        classLevel = 'Terminale C',
        stream = 'Général',
        subject = 'Mathématiques',
        notionsToEvaluate = ['Raisonnement par récurrence'],
        difficulty = 'personnalisé (renforcement)',
      } = req.body ?? {};

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const prompt = `Tu es un professeur certifié de ${subject} dans l'établissement SYNAPSE COACH (HPG Coach).
Rédige une évaluation personnalisée en français pour l'élève ${studentName} en classe de ${classLevel} (filière ${stream}).
Niveau de difficulté : ${difficulty}.
Notions ciblées : ${
        Array.isArray(notionsToEvaluate)
          ? notionsToEvaluate.join(', ')
          : String(notionsToEvaluate)
      }.

Génère exactement 3 exercices progressifs (total 20 points). Utilise la syntaxe LaTeX entre $...$ ou $$...$$ pour les formules mathématiques si nécessaire. Fournis également un corrigé détaillé pour chaque exercice.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              totalScore: { type: Type.NUMBER },
              instructions: { type: Type.STRING },
              exercises: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING },
                    points: { type: Type.NUMBER },
                    statement: { type: Type.STRING },
                    solution: { type: Type.STRING },
                  },
                  required: ['title', 'points', 'statement', 'solution'],
                },
              },
            },
            required: ['title', 'totalScore', 'instructions', 'exercises'],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err) {
      console.error('Error generating evaluation:', err);
      const message =
        err instanceof Error
          ? err.message
          : 'Erreur lors de la génération de l’évaluation par l’IA.';
      res.status(500).json({ error: message });
    }
  });

  // =========================================================================
  // AI PEDAGOGICAL CHATBOT (Streaming SSE + Multimodal + Voice Transcription)
  // =========================================================================
  const ALLOWED_IMAGE_MIMES = new Set([
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp',
    'image/gif',
  ]);

  const ALLOWED_AUDIO_MIMES = new Set([
    'audio/webm',
    'audio/mp4',
    'audio/mpeg',
    'audio/mp3',
    'audio/ogg',
    'audio/wav',
  ]);

  function formatGeminiErrorMessage(err: unknown): string {
    const rawMessage = err instanceof Error ? err.message : '';
    if (
      rawMessage.includes('API_KEY_INVALID') ||
      rawMessage.includes('PERMISSION_DENIED') ||
      rawMessage.includes('403')
    ) {
      return 'Clé Gemini API invalide ou non autorisée. Vérifiez la configuration dans Settings > Secrets.';
    }
    if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
      return 'Limite de requêtes atteinte temporairement. Patientez quelques secondes puis réessayez.';
    }
    if (rawMessage === 'GEMINI_TIMEOUT') {
      return 'Le délai de réponse a été dépassé. Essayez avec une question plus ciblée.';
    }
    return rawMessage || 'Impossible d’obtenir une réponse pour le moment. Réessayez dans quelques instants.';
  }

  function buildChatPayload(req: AuthenticatedRequest) {
    const user = req.authUser!;
    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];

    type SanitizedImg = { mimeType: string; data: string };
    type SanitizedMsg = { role: 'user' | 'model'; text: string; images: SanitizedImg[] };

    const sanitizedMessages: SanitizedMsg[] = rawMessages
      .slice(-16)
      .map((m: unknown) => {
        const item = (m && typeof m === 'object' ? m : {}) as {
          role?: unknown;
          text?: unknown;
          images?: unknown;
        };
        const role: 'user' | 'model' = item.role === 'model' ? 'model' : 'user';
        const text = String(item.text || '').trim().slice(0, 6000);
        const rawImgs = Array.isArray(item.images) ? item.images : [];
        const images: SanitizedImg[] = rawImgs
          .slice(0, 3)
          .map((img: unknown) => {
            const obj = (img && typeof img === 'object' ? img : {}) as {
              mimeType?: unknown;
              data?: unknown;
            };
            const mime = String(obj.mimeType || '').toLowerCase().trim();
            const cleanData = String(obj.data || '').replace(/^data:[^;]+;base64,/, '').trim();
            if (!ALLOWED_IMAGE_MIMES.has(mime) || !cleanData || cleanData.length > 6_500_000) {
              return null;
            }
            return { mimeType: mime === 'image/jpg' ? 'image/jpeg' : mime, data: cleanData };
          })
          .filter((x): x is SanitizedImg => x !== null);
        return { role, text, images };
      })
      .filter((m: SanitizedMsg) => m.text.length > 0 || m.images.length > 0);

    if (sanitizedMessages.length === 0) {
      return { error: 'Veuillez saisir une question ou joindre une image.' };
    }

    const lastMessage = sanitizedMessages[sanitizedMessages.length - 1];
    if (lastMessage.role !== 'user') {
      return { error: 'Le dernier message doit provenir de l’utilisateur.' };
    }

    const firstUserIdx = sanitizedMessages.findIndex((m) => m.role === 'user');
    const ordered = firstUserIdx >= 0 ? sanitizedMessages.slice(firstUserIdx) : sanitizedMessages;

    const activeSection = String(req.body?.activeSection || '').trim().slice(0, 80);

    let roleGuidance = '';
    if (user.role === 'student') {
      roleGuidance = `L'utilisateur est un élève nommé ${user.firstName} en classe de ${user.classLevel || 'Lycée'} (filière ${user.stream || 'Générale'}). Explique les notions de cours étape par étape avec bienveillance, clarté et rigueur.`;
    } else if (user.role === 'teacher') {
      roleGuidance = `L'utilisateur est un enseignant nommé ${user.firstName} spécialisé en ${user.subject || 'soutien scolaire'}. Aide-le à préparer des cours, exercices, corrigés ou supports pédagogiques.`;
    } else {
      roleGuidance = `L'utilisateur est le responsable pédagogique (Direction) de SYNAPSE COACH. Réponds de manière claire, structurée et professionnelle.`;
    }

    const systemInstruction = `Tu es l'assistant pédagogique intelligent de SYNAPSE COACH.
Réponds toujours en français clair, naturel et bien structuré (titres Markdown ##, listes à puces, mise en gras).
${roleGuidance}
${activeSection ? `Contexte actuel : ${activeSection}.` : ''}

Règles de formatage :
1. Formules mathématiques : utilise LaTeX propre entre $...$ (en ligne) ou $$...$$ (bloc).
2. Analyse d'images : si l'utilisateur joint une image (photo d'exercice, schéma, copie, graphique), analyse-la attentivement et réponds de manière détaillée et pédagogique.
3. Création de documents : si l'utilisateur demande de créer ou rédiger un document (fiche de révision, devoir, cours, lettre, compte-rendu), rédige un document complet et prêt à être téléchargé avec des titres clairs (# Titre, ## Sections) sans texte parasite autour.
4. Courbes mathématiques : si l'utilisateur demande explicitement à voir la courbe ou le graphe d'une fonction (ex. second degré $ax^2+bx+c$, droite, exponentielle, sinus), tu peux inclure un bloc délimité par \`\`\`graph et \`\`\` contenant du JSON valide :
\`\`\`graph
{
  "title": "Courbe de f(x) = x² - 2x - 3",
  "xMin": -4,
  "xMax": 6,
  "yMin": -5,
  "yMax": 8,
  "curves": [
    { "label": "f(x) = x² - 2x - 3", "expression": "x^2 - 2*x - 3", "color": "#159957" }
  ]
}
\`\`\`
N'utilise un bloc \`\`\`graph que lorsqu'une courbe mathématique est pertinente, avec uniquement +, -, *, /, ^, x, sin(), cos(), tan(), sqrt(), abs(), exp(), ln(), log().`;

    const contents = ordered.map((m) => ({
      role: m.role,
      parts: [
        ...m.images.map((img) => ({
          inlineData: { mimeType: img.mimeType, data: img.data },
        })),
        ...(m.text ? [{ text: m.text }] : []),
      ],
    }));

    return { systemInstruction, contents };
  }

  app.post('/api/chat/stream', requireApproved, async (req: AuthenticatedRequest, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        error: 'La clé Gemini API n’est pas configurée côté serveur (Settings > Secrets).',
      });
      return;
    }

    const built = buildChatPayload(req);
    if ('error' in built) {
      res.status(400).json({ error: built.error });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let closed = false;
    req.on('close', () => {
      closed = true;
    });

    const writeEvent = (payload: Record<string, unknown>) => {
      if (!closed && !res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const stream = await ai.models.generateContentStream({
        model: 'gemini-4-hydrogen',
        contents: built.contents,
        config: {
          systemInstruction: built.systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      let emittedAny = false;
      for await (const chunk of stream) {
        if (closed) break;
        const text = chunk.text ?? '';
        if (text) {
          emittedAny = true;
          writeEvent({ chunk: text });
        }
      }

      if (!closed) {
        if (!emittedAny) {
          writeEvent({ error: 'Aucune réponse générée. Veuillez reformuler votre question.' });
        } else {
          writeEvent({ done: true });
        }
        res.end();
      }
    } catch (err) {
      console.error('Error in /api/chat/stream:', err);
      if (!closed && !res.writableEnded) {
        writeEvent({ error: formatGeminiErrorMessage(err) });
        res.end();
      }
    }
  });

  app.post('/api/chat', requireApproved, async (req: AuthenticatedRequest, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({
          error:
            'La clé Gemini API n’est pas configurée côté serveur (Settings > Secrets).',
        });
        return;
      }

      const built = buildChatPayload(req);
      if ('error' in built) {
        res.status(400).json({ error: built.error });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('GEMINI_TIMEOUT')), 30000);
      });

      const response = await Promise.race([
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: built.contents,
          config: {
            systemInstruction: built.systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        }),
        timeoutPromise,
      ]);

      const reply = (response.text ?? '').trim();
      if (!reply) {
        res.status(500).json({
          error: 'Aucune réponse générée par le modèle. Veuillez reformuler votre question.',
        });
        return;
      }

      res.json({ reply });
    } catch (err) {
      console.error('Error in /api/chat:', err);
      res.status(500).json({ error: formatGeminiErrorMessage(err) });
    }
  });

  app.post('/api/chat/transcribe', requireApproved, async (req: AuthenticatedRequest, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({
          error: 'La clé Gemini API n’est pas configurée côté serveur (Settings > Secrets).',
        });
        return;
      }

      const rawMime = String(req.body?.mimeType || 'audio/webm')
        .split(';')[0]
        .trim()
        .toLowerCase();
      const mimeType = ALLOWED_AUDIO_MIMES.has(rawMime) ? rawMime : 'audio/webm';
      const data = String(req.body?.data || '')
        .replace(/^data:[^;]+;base64,/, '')
        .trim();

      if (!data || data.length > 8_000_000) {
        res.status(400).json({ error: 'Enregistrement audio invalide ou trop volumineux.' });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            { inlineData: { mimeType, data } },
            {
              text: 'Transcris fidèlement cet enregistrement vocal en français (ou dans la langue parlée). Renvoie uniquement le texte prononcé, sans guillemets ni commentaire.',
            },
          ],
        },
      });

      const transcript = (response.text ?? '').trim();
      res.json({ transcript });
    } catch (err) {
      console.error('Error in /api/chat/transcribe:', err);
      res.status(500).json({ error: formatGeminiErrorMessage(err) });
    }
  });

  app.use(
    '/api',
    (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
      console.error('API Error:', err);
      const msg =
        err instanceof Error ? err.message : 'Erreur interne du serveur.';
      res.status(500).json({ error: msg });
    }
  );

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`SYNAPSE COACH server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
