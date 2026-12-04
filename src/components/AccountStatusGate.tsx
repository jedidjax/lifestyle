import React, { useState } from 'react';
import {
  AlertCircle,
  Ban,
  Bell,
  CheckCircle2,
  Clock,
  GraduationCap,
  LogOut,
  MailCheck,
  RefreshCw,
  ShieldAlert,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { REGISTRATION_CLASS_OPTIONS, SUBJECTS } from '../data/curriculum';

export const AccountStatusGate: React.FC = () => {
  const {
    firebaseUser,
    currentUser,
    needsProfileCompletion,
    isPrimaryAdminEmail,
    personalNotifications,
    completeRegistrationProfile,
    resendAdminVerificationEmail,
    refreshAuthUser,
    loginWithGoogle,
    markNotificationAsRead,
    logout,
  } = useAuth();
  const [verifMsg, setVerifMsg] = useState<string | null>(null);

  const defaultName = (firebaseUser?.displayName || '').trim().split(/\s+/);
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [firstName, setFirstName] = useState(defaultName[0] || '');
  const [lastName, setLastName] = useState(defaultName.slice(1).join(' ') || '');
  const [classLevel, setClassLevel] = useState('Terminale C');
  const [subject, setSubject] = useState(SUBJECTS[0]?.name || 'Mathématiques');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleCompleteProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!firstName.trim() || !lastName.trim()) {
      setError('Veuillez saisir votre prénom et votre nom.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await completeRegistrationProfile({
        role,
        firstName,
        lastName,
        classLevel: role === 'student' ? classLevel : undefined,
        subject: role === 'teacher' ? subject : undefined,
        phone,
      });
      if (!res.success) {
        setError(res.error || 'Impossible de finaliser la demande.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EBF9F2] flex flex-col justify-between items-center relative overflow-x-hidden py-[44px] px-5 pb-[26px] font-['Plus_Jakarta_Sans',system-ui,-apple-system,sans-serif] text-[#0F172A]">
      <svg
        className="fixed inset-0 w-full h-full z-0 pointer-events-none"
        viewBox="0 0 1200 1500"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <pattern id="dotMatrixGate" x="0" y="0" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle cx="4" cy="4" r="2" fill="#159957" opacity="0.22" />
          </pattern>
        </defs>
        <rect x="1060" y="290" width="90" height="150" fill="url(#dotMatrixGate)" />
        <rect x="30" y="600" width="90" height="180" fill="url(#dotMatrixGate)" />
        <rect x="1060" y="780" width="90" height="150" fill="url(#dotMatrixGate)" />
        <path d="M630,0 C750,120 920,40 1200,80 L1200,0 Z" fill="#159957" opacity="0.32" />
        <path d="M720,0 C850,90 1020,10 1200,50 L1200,0 Z" fill="#0E6238" opacity="0.9" />
        <path d="M0,1280 C180,1220 340,1420 520,1500 L0,1500 Z" fill="#159957" opacity="0.32" />
        <path d="M0,1360 C140,1290 280,1460 420,1500 L0,1500 Z" fill="#0E6238" opacity="0.9" />
      </svg>

      <header className="relative z-10 text-center mt-3">
        <div className="text-[clamp(28px,4vw,38px)] font-extrabold tracking-tight text-[#090D16] uppercase">
          COACHPG
        </div>
      </header>

      <main className="relative z-10 w-full max-w-[500px] bg-white rounded-[24px] p-8 shadow-[0_20px_45px_rgba(15,23,42,0.06)] my-7 mx-auto space-y-5">
        {isPrimaryAdminEmail && !firebaseUser?.emailVerified ? (
          <div className="space-y-4 text-center">
            <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center bg-emerald-100 text-emerald-700">
              <MailCheck className="w-7 h-7" />
            </div>
            <h1 className="text-lg font-bold text-[#0F172A]">
              Vérification de votre adresse administrateur
            </h1>
            <p className="text-xs text-[#64748B] leading-relaxed">
              Vous êtes connecté avec l&apos;adresse administrateur{' '}
              <strong>{firebaseUser?.email}</strong>. Pour activer l&apos;accès complet par e-mail et
              mot de passe, validez le lien envoyé dans votre boîte mail ou connectez-vous avec
              Google.
            </p>
            {verifMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
                {verifMsg}
              </div>
            )}
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
                {error}
              </div>
            )}
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={async () => {
                  setError(null);
                  setSubmitting(true);
                  const res = await refreshAuthUser();
                  setSubmitting(false);
                  if (!res.success) setError(res.error || 'Vérification non encore confirmée.');
                }}
                className="w-full h-11 rounded-xl bg-[#159957] hover:bg-[#117E47] text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>J&apos;ai vérifié mon e-mail — Accéder à l&apos;admin</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={async () => {
                  setError(null);
                  setVerifMsg(null);
                  setSubmitting(true);
                  const res = await resendAdminVerificationEmail();
                  setSubmitting(false);
                  if (res.success) {
                    setVerifMsg('Lien de vérification envoyé à votre adresse e-mail.');
                  } else {
                    setError(res.error || "Impossible d'envoyer l'e-mail de vérification.");
                  }
                }}
                className="w-full h-10 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold cursor-pointer"
              >
                Envoyer / Renvoyer l&apos;e-mail de vérification
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={async () => {
                  setError(null);
                  await loginWithGoogle();
                }}
                className="w-full h-10 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold cursor-pointer"
              >
                Valider instantanément via Google
              </button>
            </div>
          </div>
        ) : needsProfileCompletion ? (
          <>
            <div className="pb-4 border-b border-[#F1F5F9]">
              <h1 className="text-[20px] font-bold text-[#0F172A] mb-1">
                Demande de création de compte
              </h1>
              <p className="text-[13px] text-[#64748B]">
                Connecté avec <strong>{firebaseUser?.email}</strong>. Choisissez votre profil (Élève
                ou Enseignant) pour envoyer votre demande : votre compte ne sera activé
                qu&apos;après validation par l&apos;administrateur.
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs text-rose-800">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleCompleteProfile} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('student')}
                  className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                    role === 'student'
                      ? 'border-[#159957] bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <GraduationCap className="w-5 h-5 shrink-0 text-[#159957]" />
                  <div>
                    <div className="text-xs font-bold">Élève</div>
                    <div className="text-[10px] text-slate-500">Cours & Devoirs</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('teacher')}
                  className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                    role === 'teacher'
                      ? 'border-[#159957] bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <UserCheck className="w-5 h-5 shrink-0 text-indigo-600" />
                  <div>
                    <div className="text-xs font-bold">Enseignant</div>
                    <div className="text-[10px] text-slate-500">Répétiteur</div>
                  </div>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                    Prénom *
                  </label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                    Nom *
                  </label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold"
                  />
                </div>
              </div>

              {role === 'student' ? (
                <div>
                  <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                    Classe / Niveau *
                  </label>
                  <select
                    value={classLevel}
                    onChange={(e) => setClassLevel(e.target.value)}
                    className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold"
                  >
                    {REGISTRATION_CLASS_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                    Matière enseignée *
                  </label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold"
                  >
                    {SUBJECTS.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name} ({s.category})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                  Téléphone (Optionnel)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+33 6 00 00 00 00"
                  className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-xl bg-[#159957] hover:bg-[#117E47] text-white text-xs font-bold cursor-pointer transition-all disabled:opacity-50"
              >
                {submitting ? 'Enregistrement...' : 'Envoyer la demande à l’administration'}
              </button>
            </form>
          </>
        ) : currentUser ? (
          <>
            <div className="text-center space-y-3 pb-4 border-b border-[#F1F5F9]">
              <div
                className={`w-14 h-14 rounded-2xl mx-auto flex items-center justify-center ${
                  currentUser.status === 'pending'
                    ? 'bg-amber-100 text-amber-700'
                    : currentUser.status === 'rejected'
                    ? 'bg-rose-100 text-rose-700'
                    : currentUser.status === 'suspended'
                    ? 'bg-orange-100 text-orange-700'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {currentUser.status === 'pending' ? (
                  <Clock className="w-7 h-7" />
                ) : currentUser.status === 'rejected' ? (
                  <XCircle className="w-7 h-7" />
                ) : currentUser.status === 'suspended' ? (
                  <ShieldAlert className="w-7 h-7" />
                ) : (
                  <Ban className="w-7 h-7" />
                )}
              </div>

              <h1 className="text-lg font-bold text-[#0F172A]">
                {currentUser.status === 'pending'
                  ? 'Compte en attente de validation'
                  : currentUser.status === 'rejected'
                  ? 'Demande de compte refusée'
                  : currentUser.status === 'suspended'
                  ? 'Compte temporairement suspendu'
                  : 'Compte désactivé'}
              </h1>

              <p className="text-xs text-[#64748B] leading-relaxed">
                {currentUser.status === 'pending'
                  ? `Bonjour ${currentUser.name}, votre demande de création de compte ${
                      currentUser.role === 'teacher' ? 'enseignant' : 'élève'
                    } a bien été transmise à l'administrateur. Votre compte reste inactif tant qu'il n'a pas été validé.`
                  : currentUser.status === 'rejected'
                  ? `Bonjour ${currentUser.name}, votre demande de création de compte a été examinée et refusée par l’administrateur.`
                  : `Bonjour ${currentUser.name}, l’accès à votre espace pédagogique est actuellement restreint par l’administrateur.`}
              </p>

              {currentUser.rejectionReason && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-left text-xs text-rose-800">
                  <div className="font-bold mb-1">Motif administratif :</div>
                  <p>{currentUser.rejectionReason}</p>
                </div>
              )}

              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 text-[11px] font-semibold text-slate-700">
                <span>Profil :</span>
                <strong>{currentUser.role === 'teacher' ? 'Enseignant' : 'Élève'}</strong>
                <span>•</span>
                <span>{currentUser.email}</span>
              </div>
            </div>

            {personalNotifications.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <Bell className="w-3.5 h-3.5 text-[#159957]" />
                  <span>Notifications récentes</span>
                </div>
                <div className="max-h-48 overflow-y-auto space-y-2">
                  {personalNotifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => !n.read && markNotificationAsRead(n.id)}
                      className={`p-3 rounded-xl border text-xs transition-colors cursor-pointer ${
                        n.read
                          ? 'bg-slate-50 border-slate-200 text-slate-600'
                          : 'bg-emerald-50/70 border-emerald-200 text-slate-900'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold flex items-center gap-1.5">
                          {n.type === 'account_approved' ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          ) : null}
                          {n.title}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {n.date} {n.time}
                        </span>
                      </div>
                      <p className="text-[11px] mt-1">{n.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : null}

        <div className="pt-2 border-t border-[#F1F5F9] flex justify-center">
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Se déconnecter</span>
          </button>
        </div>
      </main>

      <footer className="relative z-10 text-center text-[12.5px] text-[#475569] pt-2">
        <strong className="font-bold text-[#1E293B]">HPG Coach</strong> • Excellence Pédagogique ©
      </footer>
    </div>
  );
};
