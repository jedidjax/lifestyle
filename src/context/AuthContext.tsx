import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { deleteApp, initializeApp } from 'firebase/app';
import {
  User,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  PRIMARY_ADMIN_EMAILS,
} from '../firebase';
import { STREAM_MAP } from '../data/curriculum';
import {
  AccountRequest,
  AccountStatus,
  AppNotification,
  UserProfile,
} from '../types';

export interface AuthActionResult {
  success: boolean;
  error?: string;
  needsProfileCompletion?: boolean;
}

export interface StudentRegistrationPayload {
  firstName: string;
  lastName: string;
  classLevel: string;
  email: string;
  password: string;
  phone?: string;
}

export interface TeacherRegistrationPayload {
  firstName: string;
  lastName: string;
  subject: string;
  email: string;
  password: string;
  phone?: string;
}

export interface ProfileCompletionPayload {
  role: 'student' | 'teacher';
  firstName: string;
  lastName: string;
  classLevel?: string;
  subject?: string;
  phone?: string;
}

interface AdminMarker {
  uid: string;
  email: string;
  name: string;
  isPrimary?: boolean;
}

interface AuthContextValue {
  firebaseUser: User | null;
  currentUser: UserProfile | null;
  needsProfileCompletion: boolean;
  isPrimaryAdminEmail: boolean;
  isAdmin: boolean;
  isApproved: boolean;
  loading: boolean;
  allUsers: UserProfile[];
  teachers: UserProfile[];
  studentUsers: UserProfile[];
  adminsList: AdminMarker[];
  accountRequests: AccountRequest[];
  personalNotifications: AppNotification[];
  adminNotifications: AppNotification[];
  login: (email: string, password: string) => Promise<AuthActionResult>;
  loginWithGoogle: () => Promise<AuthActionResult>;
  resetPassword: (email: string) => Promise<AuthActionResult>;
  resendAdminVerificationEmail: () => Promise<AuthActionResult>;
  refreshAuthUser: () => Promise<AuthActionResult>;
  logout: () => Promise<void>;
  registerStudent: (payload: StudentRegistrationPayload) => Promise<AuthActionResult>;
  registerTeacher: (payload: TeacherRegistrationPayload) => Promise<AuthActionResult>;
  completeRegistrationProfile: (payload: ProfileCompletionPayload) => Promise<AuthActionResult>;
  approveAccountRequest: (uid: string) => Promise<AuthActionResult>;
  rejectAccountRequest: (uid: string, reason: string) => Promise<AuthActionResult>;
  updateAccountStatus: (uid: string, status: AccountStatus, reason?: string) => Promise<AuthActionResult>;
  revokeAdmin: (uid: string) => Promise<AuthActionResult>;
  createTeacherByAdmin: (payload: TeacherRegistrationPayload) => Promise<AuthActionResult>;
  deleteUserAccount: (uid: string) => Promise<AuthActionResult>;
  updateMyProfile: (data: { firstName: string; lastName: string; phone?: string }) => Promise<AuthActionResult>;
  changeMyPassword: (newPassword: string) => Promise<AuthActionResult>;
  markNotificationAsRead: (notifId: string) => Promise<void>;
  markAllNotificationsAsRead: (scope: 'admin' | 'personal') => Promise<void>;
  deleteNotification: (notifId: string) => Promise<void>;
  clearAllNotifications: (scope: 'admin' | 'personal') => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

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

function mapAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  const message = err instanceof Error ? err.message : String(err);
  switch (code) {
    case 'auth/email-already-in-use':
      return 'Cette adresse e-mail est déjà associée à un compte existant.';
    case 'auth/invalid-email':
      return 'Adresse e-mail invalide. Veuillez vérifier le format.';
    case 'auth/weak-password':
      return 'Le mot de passe doit contenir au moins 6 caractères.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Identifiants incorrects. Vérifiez votre e-mail et votre mot de passe.';
    case 'auth/too-many-requests':
      return 'Trop de tentatives. Veuillez patienter quelques instants avant de réessayer.';
    case 'auth/operation-not-allowed':
      return "La connexion par e-mail/mot de passe n'est pas encore activée sur le projet Firebase (liquid-aura-zt8c4). Utilisez « Continuer avec Google » ou activez « Adresse e-mail/Mot de passe » dans Firebase Authentication.";
    case 'auth/unauthorized-domain': {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'ce domaine';
      return `Le domaine « ${host} » n'est pas autorisé dans Firebase Authentication. Ajoutez-le dans Firebase Console → Authentication → Settings → Authorized domains.`;
    }
    case 'auth/popup-closed-by-user':
      return 'Connexion Google annulée.';
    case 'auth/cancelled-popup-request':
      return 'Une fenêtre de connexion Google est déjà ouverte.';
    case 'auth/popup-blocked':
      return 'La fenêtre Google a été bloquée par votre navigateur. Autorisez les popups pour ce site.';
    case 'auth/network-request-failed':
      return 'Erreur réseau. Vérifiez votre connexion Internet et réessayez.';
    default:
      return message || 'Une erreur est survenue lors de l’authentification.';
  }
}

function splitName(displayName: string | null | undefined, email: string | null | undefined): {
  firstName: string;
  lastName: string;
  fullName: string;
} {
  const raw = (displayName || '').trim() || (email || 'Utilisateur').split('@')[0];
  const parts = raw.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return { firstName: parts[0], lastName: 'HPG', fullName: parts[0] };
  }
  const firstName = parts[0];
  const lastName = parts.slice(1).join(' ');
  return { firstName, lastName, fullName: `${firstName} ${lastName}` };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [profileChecked, setProfileChecked] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [adminsList, setAdminsList] = useState<AdminMarker[]>([]);
  const [accountRequests, setAccountRequests] = useState<AccountRequest[]>([]);
  const [personalNotifications, setPersonalNotifications] = useState<AppNotification[]>([]);
  const [adminNotifications, setAdminNotifications] = useState<AppNotification[]>([]);

  const isPrimaryAdminEmail = Boolean(
    firebaseUser?.email && PRIMARY_ADMIN_EMAILS.includes(firebaseUser.email.toLowerCase())
  );

  const isBootstrappedPrimaryAdmin = Boolean(
    firebaseUser?.emailVerified && isPrimaryAdminEmail
  );

  // 1. Auth State Listener + Primary Admin Bootstrap
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setCurrentUser(null);
        setAllUsers([]);
        setAdminsList([]);
        setAccountRequests([]);
        setPersonalNotifications([]);
        setAdminNotifications([]);
        setProfileChecked(true);
        setAuthReady(true);
        return;
      }

      setProfileChecked(false);
      try {
        const emailLower = (user.email || '').toLowerCase();
        if (user.emailVerified && PRIMARY_ADMIN_EMAILS.includes(emailLower)) {
          const { firstName, lastName, fullName } = splitName(user.displayName, user.email);
          const adminRef = doc(db, 'admins', user.uid);
          const adminSnap = await getDoc(adminRef);
          if (!adminSnap.exists()) {
            await setDoc(adminRef, {
              uid: user.uid,
              email: emailLower,
              name: fullName,
              isPrimary: true,
              createdAt: serverTimestamp(),
            });
          }

          const userRef = doc(db, 'users', user.uid);
          const userSnap = await getDoc(userRef);
          if (!userSnap.exists()) {
            await setDoc(userRef, {
              uid: user.uid,
              firstName,
              lastName,
              name: fullName,
              email: emailLower,
              role: 'admin',
              status: 'approved',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
              approvedAt: serverTimestamp(),
              approvedBy: user.uid,
            });
          }
        }
      } catch (err) {
        console.error('Bootstrap admin check failed:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  // 2. Own User Profile & Personal Notifications Listeners
  useEffect(() => {
    if (!firebaseUser) return;

    const userRef = doc(db, 'users', firebaseUser.uid);
    const unsubProfile = onSnapshot(
      userRef,
      (snap) => {
        if (snap.exists()) {
          setCurrentUser({ ...(snap.data() as UserProfile), uid: snap.id });
        } else {
          setCurrentUser(null);
        }
        setProfileChecked(true);
      },
      (err) => {
        setProfileChecked(true);
        handleFirestoreError(err, OperationType.GET, `users/${firebaseUser.uid}`);
      }
    );

    const notifQ = query(
      collection(db, 'notifications'),
      where('recipientUid', '==', firebaseUser.uid)
    );
    const unsubPersonalNotifs = onSnapshot(
      notifQ,
      (snap) => {
        const items = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AppNotification, 'id'>),
        }));
        items.sort((a, b) => {
          const tA = (a.createdAt as { toMillis?: () => number })?.toMillis?.() || 0;
          const tB = (b.createdAt as { toMillis?: () => number })?.toMillis?.() || 0;
          return tB - tA;
        });
        setPersonalNotifications(items);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'notifications');
      }
    );

    return () => {
      unsubProfile();
      unsubPersonalNotifs();
    };
  }, [firebaseUser]);

  const isAdmin = Boolean(isBootstrappedPrimaryAdmin);
  const isApproved = Boolean(
    currentUser?.status === 'approved' || isBootstrappedPrimaryAdmin
  );

  // 3. Admin & Approved-Teacher Directory Listeners
  useEffect(() => {
    if (!firebaseUser || !profileChecked) return;

    if (isAdmin) {
      const unsubUsers = onSnapshot(
        query(collection(db, 'users'), orderBy('createdAt', 'desc')),
        (snap) => {
          setAllUsers(snap.docs.map((d) => ({ ...(d.data() as UserProfile), uid: d.id })));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'users')
      );

      const unsubReqs = onSnapshot(
        query(collection(db, 'accountRequests'), orderBy('createdAt', 'desc')),
        (snap) => {
          setAccountRequests(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AccountRequest, 'id'>) }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'accountRequests')
      );

      const unsubAdmins = onSnapshot(
        collection(db, 'admins'),
        (snap) => {
          setAdminsList(snap.docs.map((d) => ({ ...(d.data() as AdminMarker), uid: d.id })));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'admins')
      );

      const unsubAdminNotifs = onSnapshot(
        query(collection(db, 'notifications'), where('recipientRole', '==', 'admin')),
        (snap) => {
          const items = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<AppNotification, 'id'>),
          }));
          items.sort((a, b) => {
            const tA = (a.createdAt as { toMillis?: () => number })?.toMillis?.() || 0;
            const tB = (b.createdAt as { toMillis?: () => number })?.toMillis?.() || 0;
            return tB - tA;
          });
          setAdminNotifications(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
      );

      return () => {
        unsubUsers();
        unsubReqs();
        unsubAdmins();
        unsubAdminNotifs();
      };
    }

    if (currentUser?.status === 'approved' && currentUser?.role === 'teacher') {
      const unsubStudentUsers = onSnapshot(
        query(collection(db, 'users'), where('role', '==', 'student')),
        (snap) => {
          setAllUsers(snap.docs.map((d) => ({ ...(d.data() as UserProfile), uid: d.id })));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'users')
      );
      return () => unsubStudentUsers();
    }

    setAllUsers([]);
    setAccountRequests([]);
    setAdminsList([]);
    setAdminNotifications([]);
  }, [firebaseUser, profileChecked, isAdmin, currentUser?.status, currentUser?.role]);

  const teachers = useMemo(
    () => allUsers.filter((u) => u.role === 'teacher'),
    [allUsers]
  );
  const studentUsers = useMemo(
    () => allUsers.filter((u) => u.role === 'student'),
    [allUsers]
  );

  // Atomic Firestore profile + request + notification writer (usable for both initial signup & recovery)
  const writeRegistrationBundle = async (
    uid: string,
    email: string,
    payload: ProfileCompletionPayload
  ) => {
    const firstName = (payload.firstName.trim() || 'Utilisateur').slice(0, 80);
    const lastName = (payload.lastName.trim() || 'HPG').slice(0, 80);
    const fullName = `${firstName} ${lastName}`.trim().slice(0, 160);
    const cleanEmail = (email.trim() || `${uid}@synapse-coach.local`).toLowerCase().slice(0, 180);
    const cleanPhone = payload.phone?.trim().slice(0, 40);
    const { date, time } = formatFrDateTime();
    const nowIso = new Date().toISOString();

    const batch = writeBatch(db);
    const userRef = doc(db, 'users', uid);
    const reqRef = doc(db, 'accountRequests', uid);
    const adminNotifRef = doc(collection(db, 'notifications'));
    const userNotifRef = doc(collection(db, 'notifications'));

    const stream = payload.classLevel ? STREAM_MAP[payload.classLevel] || 'Général' : undefined;

    const userDoc: Record<string, unknown> = {
      uid,
      firstName,
      lastName,
      name: fullName,
      email: cleanEmail,
      role: payload.role,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (cleanPhone) userDoc.phone = cleanPhone;
    if (payload.role === 'student' && payload.classLevel) {
      userDoc.classLevel = payload.classLevel.slice(0, 80);
      if (stream) userDoc.stream = stream.slice(0, 40);
    }
    if (payload.role === 'teacher' && payload.subject) {
      userDoc.subject = payload.subject.slice(0, 80);
    }

    const reqDoc: Record<string, unknown> = {
      uid,
      firstName,
      lastName,
      name: fullName,
      email: cleanEmail,
      role: payload.role,
      status: 'pending',
      requestedAt: nowIso,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (cleanPhone) reqDoc.phone = cleanPhone;
    if (payload.role === 'student' && payload.classLevel) {
      reqDoc.classLevel = payload.classLevel.slice(0, 80);
    }
    if (payload.role === 'teacher' && payload.subject) {
      reqDoc.subject = payload.subject.slice(0, 80);
    }

    const roleLabel = payload.role === 'teacher' ? 'Enseignant' : 'Élève';
    const adminNotifDoc: Record<string, unknown> = {
      recipientUid: 'admin',
      recipientRole: 'admin',
      type: 'account_registration',
      title: `Nouvelle demande de compte ${roleLabel}`.slice(0, 180),
      message: `${fullName} (${cleanEmail}) souhaite rejoindre SYNAPSE COACH en tant que ${roleLabel.toLowerCase()}.`.slice(
        0,
        600
      ),
      accountRequestId: uid,
      relatedRole: payload.role,
      relatedName: fullName,
      relatedEmail: cleanEmail,
      read: false,
      date,
      time,
      createdAt: serverTimestamp(),
    };
    if (payload.subject) adminNotifDoc.relatedSubject = payload.subject.slice(0, 80);
    if (payload.classLevel) adminNotifDoc.relatedClassLevel = payload.classLevel.slice(0, 80);

    const userNotifDoc: Record<string, unknown> = {
      recipientUid: uid,
      recipientRole: payload.role,
      type: 'account_registration',
      title: 'Demande d’inscription enregistrée',
      message:
        "Votre demande de création de compte a bien été transmise à l'administrateur. Elle est en attente de validation.",
      accountRequestId: uid,
      relatedRole: payload.role,
      relatedName: fullName,
      read: false,
      date,
      time,
      createdAt: serverTimestamp(),
    };

    batch.set(userRef, userDoc);
    batch.set(reqRef, reqDoc);
    batch.set(adminNotifRef, adminNotifDoc);
    batch.set(userNotifRef, userNotifDoc);

    await batch.commit();
  };

  const login = async (email: string, password: string): Promise<AuthActionResult> => {
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      return { success: true };
    } catch (err) {
      return { success: false, error: mapAuthError(err) };
    }
  };

  const loginWithGoogle = async (): Promise<AuthActionResult> => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const user = cred.user;
      const emailLower = (user.email || '').toLowerCase();
      if (user.emailVerified && PRIMARY_ADMIN_EMAILS.includes(emailLower)) {
        return { success: true };
      }
      const userSnap = await getDoc(doc(db, 'users', user.uid));
      if (!userSnap.exists()) {
        return { success: true, needsProfileCompletion: true };
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: mapAuthError(err) };
    }
  };

  const resetPassword = async (email: string): Promise<AuthActionResult> => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return { success: true };
    } catch (err) {
      return { success: false, error: mapAuthError(err) };
    }
  };

  const resendAdminVerificationEmail = async (): Promise<AuthActionResult> => {
    if (!firebaseUser) {
      return { success: false, error: 'Session expirée. Veuillez vous reconnecter.' };
    }
    try {
      await sendEmailVerification(firebaseUser);
      return { success: true };
    } catch (err) {
      return { success: false, error: mapAuthError(err) };
    }
  };

  const refreshAuthUser = async (): Promise<AuthActionResult> => {
    if (!auth.currentUser) {
      return { success: false, error: 'Non connecté.' };
    }
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      const refreshed = auth.currentUser;
      setFirebaseUser(refreshed);
      if (refreshed.emailVerified && isPrimaryAdminEmail) {
        const { firstName, lastName, fullName } = splitName(refreshed.displayName, refreshed.email);
        const emailLower = (refreshed.email || '').toLowerCase();
        const adminRef = doc(db, 'admins', refreshed.uid);
        const adminSnap = await getDoc(adminRef);
        if (!adminSnap.exists()) {
          await setDoc(adminRef, {
            uid: refreshed.uid,
            email: emailLower,
            name: fullName,
            isPrimary: true,
            createdAt: serverTimestamp(),
          });
        }
        const userRef = doc(db, 'users', refreshed.uid);
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists()) {
          await setDoc(userRef, {
            uid: refreshed.uid,
            firstName,
            lastName,
            name: fullName,
            email: emailLower,
            role: 'admin',
            status: 'approved',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            approvedAt: serverTimestamp(),
            approvedBy: refreshed.uid,
          });
        }
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: mapAuthError(err) };
    }
  };

  const logout = async (): Promise<void> => {
    await signOut(auth);
  };

  const registerStudent = async (
    payload: StudentRegistrationPayload
  ): Promise<AuthActionResult> => {
    const emailLower = payload.email.trim().toLowerCase();
    if (PRIMARY_ADMIN_EMAILS.includes(emailLower)) {
      return {
        success: false,
        error:
          "Cette adresse e-mail est réservée exclusivement à l'administrateur de la plateforme. Connectez-vous directement via l'écran de connexion.",
      };
    }
    try {
      const cred = await createUserWithEmailAndPassword(
        auth,
        payload.email.trim(),
        payload.password
      );
      const fullName = `${payload.firstName.trim()} ${payload.lastName.trim()}`.trim();
      await updateProfile(cred.user, { displayName: fullName });
      try {
        await writeRegistrationBundle(cred.user.uid, payload.email, {
          role: 'student',
          firstName: payload.firstName,
          lastName: payload.lastName,
          classLevel: payload.classLevel,
          phone: payload.phone,
        });
      } catch (fsErr) {
        console.error('Firestore write failed after Auth signup (recoverable):', fsErr);
        return {
          success: false,
          needsProfileCompletion: true,
          error:
            'Votre compte d’authentification a été créé, mais la synchronisation du profil a échoué. Veuillez finaliser l’enregistrement ci-dessous sans recréer de compte.',
        };
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: mapAuthError(err) };
    }
  };

  const registerTeacher = async (
    payload: TeacherRegistrationPayload
  ): Promise<AuthActionResult> => {
    const emailLower = payload.email.trim().toLowerCase();
    if (PRIMARY_ADMIN_EMAILS.includes(emailLower)) {
      return {
        success: false,
        error:
          "Cette adresse e-mail est réservée exclusivement à l'administrateur de la plateforme. Connectez-vous directement via l'écran de connexion.",
      };
    }
    try {
      const cred = await createUserWithEmailAndPassword(
        auth,
        payload.email.trim(),
        payload.password
      );
      const fullName = `${payload.firstName.trim()} ${payload.lastName.trim()}`.trim();
      await updateProfile(cred.user, { displayName: fullName });
      try {
        await writeRegistrationBundle(cred.user.uid, payload.email, {
          role: 'teacher',
          firstName: payload.firstName,
          lastName: payload.lastName,
          subject: payload.subject,
          phone: payload.phone,
        });
      } catch (fsErr) {
        console.error('Firestore write failed after Auth signup (recoverable):', fsErr);
        return {
          success: false,
          needsProfileCompletion: true,
          error:
            'Votre compte d’authentification a été créé, mais l’enregistrement de la demande a échoué. Finalisez l’envoi ci-dessous.',
        };
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: mapAuthError(err) };
    }
  };

  const completeRegistrationProfile = async (
    payload: ProfileCompletionPayload
  ): Promise<AuthActionResult> => {
    if (!firebaseUser) {
      return { success: false, error: 'Session expirée. Veuillez vous reconnecter.' };
    }
    if (isBootstrappedPrimaryAdmin || isPrimaryAdminEmail) {
      return {
        success: false,
        error: "Ce compte appartient exclusivement à l'administrateur de la plateforme.",
      };
    }
    if (payload.role !== 'student' && payload.role !== 'teacher') {
      return {
        success: false,
        error: 'Seuls les comptes élève ou enseignant peuvent être créés.',
      };
    }
    try {
      const fullName = `${payload.firstName.trim()} ${payload.lastName.trim()}`.trim();
      await updateProfile(firebaseUser, { displayName: fullName });
      await writeRegistrationBundle(
        firebaseUser.uid,
        firebaseUser.email || '',
        payload
      );
      return { success: true };
    } catch (err) {
      return { success: false, error: mapAuthError(err) };
    }
  };

  const approveAccountRequest = async (uid: string): Promise<AuthActionResult> => {
    if (!firebaseUser || !isAdmin) {
      return { success: false, error: 'Action réservée à l’administrateur.' };
    }
    try {
      const userRef = doc(db, 'users', uid);
      const reqRef = doc(db, 'accountRequests', uid);
      const [userSnap, reqSnap] = await Promise.all([getDoc(userRef), getDoc(reqRef)]);
      if (!userSnap.exists()) {
        return { success: false, error: 'Utilisateur introuvable.' };
      }
      const targetUser = userSnap.data() as UserProfile;
      const { date, time } = formatFrDateTime();

      const batch = writeBatch(db);
      batch.update(userRef, {
        status: 'approved',
        rejectionReason: deleteField(),
        approvedBy: firebaseUser.uid,
        approvedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (reqSnap.exists()) {
        batch.update(reqRef, {
          status: 'approved',
          rejectionReason: deleteField(),
          reviewedBy: firebaseUser.uid,
          reviewedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      if (targetUser.role === 'student') {
        const studentRef = doc(db, 'students', uid);
        const studentSnap = await getDoc(studentRef);
        if (!studentSnap.exists()) {
          batch.set(studentRef, {
            uid,
            teacherId: firebaseUser.uid,
            firstName: targetUser.firstName,
            lastName: targetUser.lastName,
            classLevel: targetUser.classLevel || 'Terminale C',
            stream: targetUser.stream || STREAM_MAP[targetUser.classLevel || 'Terminale C'] || 'Scientifique',
            subjects: ['Mathématiques'],
            notes: 'Compte élève validé par la Direction.',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      const notifRef = doc(collection(db, 'notifications'));
      batch.set(notifRef, {
        recipientUid: uid,
        recipientRole: targetUser.role === 'teacher' ? 'teacher' : 'student',
        type: 'account_approved',
        title: 'Compte validé par la Direction',
        message:
          targetUser.role === 'teacher'
            ? 'Votre compte enseignant a été approuvé. Vous pouvez maintenant accéder à votre espace pédagogique.'
            : 'Votre compte élève a été approuvé. Vous pouvez maintenant accéder à vos cours, séances et devoirs.',
        accountRequestId: uid,
        relatedRole: targetUser.role,
        relatedName: targetUser.name,
        read: false,
        date,
        time,
        createdAt: serverTimestamp(),
      });

      await batch.commit();
      return { success: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const rejectAccountRequest = async (
    uid: string,
    reason: string
  ): Promise<AuthActionResult> => {
    if (!firebaseUser || !isAdmin) {
      return { success: false, error: 'Action réservée à l’administrateur.' };
    }
    const cleanReason =
      reason.trim() || 'Demande refusée par l’administration après examen du dossier.';
    try {
      const userRef = doc(db, 'users', uid);
      const reqRef = doc(db, 'accountRequests', uid);
      const [userSnap, reqSnap] = await Promise.all([getDoc(userRef), getDoc(reqRef)]);
      if (!userSnap.exists()) {
        return { success: false, error: 'Utilisateur introuvable.' };
      }
      const targetUser = userSnap.data() as UserProfile;
      const { date, time } = formatFrDateTime();

      const batch = writeBatch(db);
      batch.update(userRef, {
        status: 'rejected',
        rejectionReason: cleanReason,
        updatedAt: serverTimestamp(),
      });

      if (reqSnap.exists()) {
        batch.update(reqRef, {
          status: 'rejected',
          rejectionReason: cleanReason,
          reviewedBy: firebaseUser.uid,
          reviewedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const notifRef = doc(collection(db, 'notifications'));
      batch.set(notifRef, {
        recipientUid: uid,
        recipientRole: targetUser.role === 'teacher' ? 'teacher' : 'student',
        type: 'account_rejected',
        title: 'Demande de compte refusée',
        message: `Votre demande d’accès a été refusée par l’administration. Motif : ${cleanReason}`,
        rejectionReason: cleanReason,
        accountRequestId: uid,
        relatedRole: targetUser.role,
        relatedName: targetUser.name,
        read: false,
        date,
        time,
        createdAt: serverTimestamp(),
      });

      await batch.commit();
      return { success: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const updateAccountStatus = async (
    uid: string,
    status: AccountStatus,
    reason?: string
  ): Promise<AuthActionResult> => {
    if (!firebaseUser || !isAdmin) {
      return { success: false, error: 'Action réservée à l’administrateur.' };
    }
    if (uid === firebaseUser.uid && status !== 'approved') {
      return { success: false, error: 'Vous ne pouvez pas suspendre votre propre compte administrateur.' };
    }
    if (status === 'approved') {
      return approveAccountRequest(uid);
    }
    if (status === 'rejected') {
      return rejectAccountRequest(uid, reason || '');
    }

    try {
      const userRef = doc(db, 'users', uid);
      const reqRef = doc(db, 'accountRequests', uid);
      const [userSnap, reqSnap] = await Promise.all([getDoc(userRef), getDoc(reqRef)]);
      if (!userSnap.exists()) {
        return { success: false, error: 'Utilisateur introuvable.' };
      }
      const targetUser = userSnap.data() as UserProfile;
      const cleanReason =
        reason?.trim() ||
        (status === 'suspended'
          ? 'Compte temporairement suspendu par la Direction.'
          : 'Compte désactivé par la Direction.');
      const { date, time } = formatFrDateTime();

      const batch = writeBatch(db);
      batch.update(userRef, {
        status,
        rejectionReason: cleanReason,
        updatedAt: serverTimestamp(),
      });

      if (reqSnap.exists()) {
        batch.update(reqRef, {
          status,
          rejectionReason: cleanReason,
          reviewedBy: firebaseUser.uid,
          reviewedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const notifRef = doc(collection(db, 'notifications'));
      batch.set(notifRef, {
        recipientUid: uid,
        recipientRole: targetUser.role === 'teacher' ? 'teacher' : 'student',
        type: status === 'suspended' ? 'account_suspended' : 'account_disabled',
        title:
          status === 'suspended'
            ? 'Compte suspendu'
            : 'Compte désactivé',
        message: cleanReason,
        rejectionReason: cleanReason,
        accountRequestId: uid,
        relatedRole: targetUser.role,
        relatedName: targetUser.name,
        read: false,
        date,
        time,
        createdAt: serverTimestamp(),
      });

      await batch.commit();
      return { success: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  // Admin promotion is disabled: administrator access is exclusively reserved for the platform owner.

  const revokeAdmin = async (uid: string): Promise<AuthActionResult> => {
    if (!firebaseUser || !isAdmin) {
      return { success: false, error: 'Accès refusé.' };
    }
    if (uid === firebaseUser.uid) {
      return { success: false, error: 'Impossible de révoquer vos propres droits administrateur.' };
    }
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'admins', uid));
      batch.update(doc(db, 'users', uid), {
        role: 'teacher',
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      return { success: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `admins/${uid}`);
    }
  };

  const createTeacherByAdmin = async (
    payload: TeacherRegistrationPayload
  ): Promise<AuthActionResult> => {
    if (!firebaseUser || !isAdmin) {
      return { success: false, error: 'Action réservée à l’administrateur.' };
    }
    const appName = `admin-provision-${Date.now()}`;
    const secondaryApp = initializeApp(firebaseConfig, appName);
    const secondaryAuth = getAuth(secondaryApp);
    try {
      const cred = await createUserWithEmailAndPassword(
        secondaryAuth,
        payload.email.trim(),
        payload.password
      );
      const firstName = payload.firstName.trim();
      const lastName = payload.lastName.trim();
      const fullName = `${firstName} ${lastName}`.trim();
      await updateProfile(cred.user, { displayName: fullName });
      const newUid = cred.user.uid;
      await signOut(secondaryAuth);

      const userDoc: Record<string, unknown> = {
        uid: newUid,
        firstName,
        lastName,
        name: fullName,
        email: payload.email.trim().toLowerCase(),
        role: 'teacher',
        status: 'approved',
        subject: payload.subject,
        approvedBy: firebaseUser.uid,
        approvedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (payload.phone?.trim()) userDoc.phone = payload.phone.trim();

      await setDoc(doc(db, 'users', newUid), userDoc);
      return { success: true };
    } catch (err) {
      return { success: false, error: mapAuthError(err) };
    } finally {
      await deleteApp(secondaryApp).catch(() => {});
    }
  };

  const deleteUserAccount = async (uid: string): Promise<AuthActionResult> => {
    if (!firebaseUser || !isAdmin) {
      return { success: false, error: 'Accès refusé.' };
    }
    if (uid === firebaseUser.uid) {
      return { success: false, error: 'Impossible de supprimer votre propre compte.' };
    }
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', uid));
      batch.delete(doc(db, 'accountRequests', uid));
      await batch.commit();
      return { success: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
    }
  };

  const updateMyProfile = async (data: {
    firstName: string;
    lastName: string;
    phone?: string;
  }): Promise<AuthActionResult> => {
    if (!firebaseUser || !currentUser) {
      return { success: false, error: 'Non connecté.' };
    }
    try {
      const firstName = data.firstName.trim();
      const lastName = data.lastName.trim();
      const name = `${firstName} ${lastName}`.trim();
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        firstName,
        lastName,
        name,
        phone: (data.phone || '').trim(),
        updatedAt: serverTimestamp(),
      });
      await updateProfile(firebaseUser, { displayName: name });
      return { success: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
    }
  };

  const changeMyPassword = async (newPassword: string): Promise<AuthActionResult> => {
    if (!firebaseUser) {
      return { success: false, error: 'Non connecté.' };
    }
    try {
      await updatePassword(firebaseUser, newPassword);
      return { success: true };
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/requires-recent-login') {
        return {
          success: false,
          error:
            'Par sécurité, veuillez vous déconnecter puis vous reconnecter avant de modifier votre mot de passe.',
        };
      }
      return { success: false, error: mapAuthError(err) };
    }
  };

  const markNotificationAsRead = async (notifId: string): Promise<void> => {
    try {
      await updateDoc(doc(db, 'notifications', notifId), { read: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `notifications/${notifId}`);
    }
  };

  const markAllNotificationsAsRead = async (scope: 'admin' | 'personal'): Promise<void> => {
    const list = scope === 'admin' ? adminNotifications : personalNotifications;
    const unread = list.filter((n) => !n.read);
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(db);
      unread.forEach((n) => {
        batch.update(doc(db, 'notifications', n.id), { read: true });
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'notifications');
    }
  };

  const deleteNotification = async (notifId: string): Promise<void> => {
    try {
      await deleteDoc(doc(db, 'notifications', notifId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `notifications/${notifId}`);
    }
  };

  const clearAllNotifications = async (scope: 'admin' | 'personal'): Promise<void> => {
    const list = scope === 'admin' ? adminNotifications : personalNotifications;
    if (list.length === 0) return;
    try {
      const batch = writeBatch(db);
      list.forEach((n) => {
        batch.delete(doc(db, 'notifications', n.id));
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'notifications');
    }
  };

  const loading = !authReady || (Boolean(firebaseUser) && !profileChecked);
  const needsProfileCompletion = Boolean(
    authReady &&
      profileChecked &&
      firebaseUser &&
      !currentUser &&
      !isBootstrappedPrimaryAdmin &&
      !isPrimaryAdminEmail
  );

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        currentUser,
        needsProfileCompletion,
        isPrimaryAdminEmail,
        isAdmin,
        isApproved,
        loading,
        allUsers,
        teachers,
        studentUsers,
        adminsList,
        accountRequests,
        personalNotifications,
        adminNotifications,
        login,
        loginWithGoogle,
        resetPassword,
        resendAdminVerificationEmail,
        refreshAuthUser,
        logout,
        registerStudent,
        registerTeacher,
        completeRegistrationProfile,
        approveAccountRequest,
        rejectAccountRequest,
        updateAccountStatus,
        revokeAdmin,
        createTeacherByAdmin,
        deleteUserAccount,
        updateMyProfile,
        changeMyPassword,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        deleteNotification,
        clearAllNotifications,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
