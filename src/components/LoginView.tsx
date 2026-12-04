import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { REGISTRATION_CLASS_OPTIONS, SUBJECTS } from '../data/curriculum';

type ViewMode =
  | 'login'
  | 'forgot-password'
  | 'select-role'
  | 'register-student'
  | 'register-teacher';

export const LoginView: React.FC = () => {
  const { login, loginWithGoogle, resetPassword, registerStudent, registerTeacher } = useAuth();

  const [mode, setMode] = useState<ViewMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetSentMsg, setResetSentMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedSuccessMsg, setSubmittedSuccessMsg] = useState<string | null>(null);

  // Student registration fields
  const [stFirstName, setStFirstName] = useState('');
  const [stLastName, setStLastName] = useState('');
  const [stClassLevel, setStClassLevel] = useState('Terminale C');
  const [stEmail, setStEmail] = useState('');
  const [stPhone, setStPhone] = useState('');
  const [stPassword, setStPassword] = useState('');
  const [stConfirmPassword, setStConfirmPassword] = useState('');

  // Teacher registration fields
  const [teFirstName, setTeFirstName] = useState('');
  const [teLastName, setTeLastName] = useState('');
  const [teSubject, setTeSubject] = useState(SUBJECTS[0]?.name || 'Mathématiques');
  const [teEmail, setTeEmail] = useState('');
  const [tePhone, setTePhone] = useState('');
  const [tePassword, setTePassword] = useState('');
  const [teConfirmPassword, setTeConfirmPassword] = useState('');

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await login(email, password);
      if (!res.success) {
        setError(res.error || 'Identifiants incorrects.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResetSentMsg(null);
    if (!email.trim()) {
      setError('Veuillez saisir votre adresse e-mail.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await resetPassword(email);
      if (!res.success) {
        setError(res.error || "Impossible d'envoyer l'e-mail de réinitialisation.");
      } else {
        setResetSentMsg(
          `Un lien de réinitialisation / définition du mot de passe a été envoyé à ${email.trim()}.`
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await loginWithGoogle();
      if (!res.success) {
        setError(res.error || 'Erreur lors de la connexion Google.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!stFirstName.trim() || !stLastName.trim()) {
      setError('Veuillez renseigner votre prénom et votre nom.');
      return;
    }
    if (!stEmail.trim()) {
      setError('Veuillez saisir une adresse e-mail valide pour votre compte élève.');
      return;
    }
    if (stPassword.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (stPassword !== stConfirmPassword) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await registerStudent({
        firstName: stFirstName,
        lastName: stLastName,
        classLevel: stClassLevel,
        email: stEmail,
        phone: stPhone,
        password: stPassword,
      });
      if (!res.success) {
        setError(res.error || "Erreur lors de l'inscription.");
      } else {
        setSubmittedSuccessMsg(
          'Votre demande de compte élève a été transmise à la Direction. Vous pourrez accéder à votre espace dès sa validation.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTeacherSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!teFirstName.trim() || !teLastName.trim()) {
      setError('Veuillez renseigner votre prénom et votre nom.');
      return;
    }
    if (!teEmail.trim()) {
      setError('Veuillez saisir votre adresse e-mail professionnelle.');
      return;
    }
    if (tePassword.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (tePassword !== teConfirmPassword) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await registerTeacher({
        firstName: teFirstName,
        lastName: teLastName,
        subject: teSubject,
        email: teEmail,
        phone: tePhone,
        password: tePassword,
      });
      if (!res.success) {
        setError(res.error || 'Erreur lors de l’envoi de la demande.');
      } else {
        setSubmittedSuccessMsg(
          'Votre demande de compte enseignant a été transmise à la Direction pour validation administrative.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EBF9F2] flex flex-col justify-between items-center relative overflow-x-hidden py-[44px] px-5 pb-[26px] font-['Plus_Jakarta_Sans',system-ui,-apple-system,sans-serif] text-[#0F172A]">
      {/* Exact SVG Dot Matrix + Organic Waves Background */}
      <svg
        className="fixed inset-0 w-full h-full z-0 pointer-events-none"
        viewBox="0 0 1200 1500"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <pattern id="dotMatrix" x="0" y="0" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle cx="4" cy="4" r="2" fill="#159957" opacity="0.22" />
          </pattern>
        </defs>
        <rect x="1060" y="290" width="90" height="150" fill="url(#dotMatrix)" />
        <rect x="30" y="600" width="90" height="180" fill="url(#dotMatrix)" />
        <rect x="1060" y="780" width="90" height="150" fill="url(#dotMatrix)" />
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

      <main className="relative z-10 w-full max-w-[470px] bg-white rounded-[24px] p-9 sm:p-[36px_34px_30px] shadow-[0_20px_45px_rgba(15,23,42,0.06)] my-7 mx-auto">
        <div className="pb-[18px] mb-6 border-b border-[#F1F5F9]">
          <h1 className="text-[21px] font-bold text-[#0F172A] mb-1">
            {mode === 'login'
              ? 'Connexion'
              : mode === 'forgot-password'
              ? 'Mot de passe oublié'
              : mode === 'select-role'
              ? 'Demande de création de compte'
              : mode === 'register-student'
              ? 'Demande de compte Élève'
              : 'Demande de compte Enseignant'}
          </h1>
          <p className="text-[13.5px] text-[#64748B]">
            {mode === 'login'
              ? 'Accédez à votre espace pédagogique'
              : mode === 'forgot-password'
              ? 'Recevez un lien pour définir ou réinitialiser votre mot de passe'
              : mode === 'select-role'
              ? 'Chaque compte doit être validé par l’administrateur'
              : mode === 'register-student'
              ? 'Votre demande sera envoyée à l’administrateur pour validation'
              : 'Votre demande sera envoyée à l’administrateur pour validation'}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-800">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="flex-1 font-medium">{error}</div>
          </div>
        )}

        {submittedSuccessMsg ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">Demande transmise à l'administrateur</h3>
            <p className="text-xs text-slate-600">{submittedSuccessMsg}</p>
            <button
              type="button"
              onClick={() => {
                setSubmittedSuccessMsg(null);
                setMode('login');
              }}
              className="w-full py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold cursor-pointer hover:bg-emerald-700 transition-all"
            >
              Retour à la connexion
            </button>
          </div>
        ) : mode === 'login' ? (
          <>
            <form onSubmit={handleLoginSubmit}>
              <div className="mb-5">
                <label
                  htmlFor="email"
                  className="block text-[11.5px] font-bold tracking-[0.06em] uppercase text-[#334155] mb-2"
                >
                  ADRESSE E-MAIL
                </label>
                <div className="relative flex items-center border-[1.5px] border-[#CBD5E1] rounded-xl bg-white px-3.5 h-[48px] focus-within:border-[#16A34A] focus-within:ring-3 focus-within:ring-[#16A34A]/15 transition-all">
                  <span className="text-[#94A3B8] flex items-center mr-3 shrink-0" aria-hidden="true">
                    <Mail className="w-[18px] h-[18px]" />
                  </span>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nom@hpg-coach.com"
                    autoComplete="email"
                    className="w-full border-none outline-none bg-transparent text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
                  />
                </div>
              </div>

              <div className="mb-5">
                <label
                  htmlFor="password"
                  className="block text-[11.5px] font-bold tracking-[0.06em] uppercase text-[#334155] mb-2"
                >
                  MOT DE PASSE
                </label>
                <div className="relative flex items-center border-[1.5px] border-[#CBD5E1] rounded-xl bg-white px-3.5 h-[48px] focus-within:border-[#16A34A] focus-within:ring-3 focus-within:ring-[#16A34A]/15 transition-all">
                  <span className="text-[#94A3B8] flex items-center mr-3 shrink-0" aria-hidden="true">
                    <Lock className="w-[18px] h-[18px]" />
                  </span>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    className="w-full border-none outline-none bg-transparent text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="border-none bg-transparent text-[#64748B] hover:text-[#0F172A] cursor-pointer flex items-center justify-center p-1 ml-2"
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  >
                    {showPassword ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
                  </button>
                </div>
                <div className="flex justify-end mt-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot-password');
                      setError(null);
                      setResetSentMsg(null);
                    }}
                    className="text-xs font-semibold text-[#15803D] hover:underline bg-transparent border-none cursor-pointer p-0"
                  >
                    Mot de passe oublié ?
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-[48px] mt-2 border-none rounded-xl bg-[#159957] hover:bg-[#117E47] text-white text-[14.5px] font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.99] disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Se connecter</span>
                    <span aria-hidden="true">→</span>
                  </>
                )}
              </button>
            </form>

            <div className="mt-4 pt-4 border-t border-[#F1F5F9]">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleGoogleSignIn}
                className="w-full h-[44px] rounded-xl border-[1.5px] border-[#CBD5E1] bg-white hover:bg-slate-50 text-[#0F172A] text-xs font-bold inline-flex items-center justify-center gap-2.5 cursor-pointer transition-all disabled:opacity-50"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>Continuer avec Google</span>
              </button>
            </div>

            <div className="mt-[22px] text-center text-[13.5px] text-[#64748B]">
              Pas encore de compte ?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('select-role');
                  setError(null);
                }}
                className="text-[#15803D] font-semibold bg-transparent border-none cursor-pointer hover:underline p-0"
              >
                Créer un compte
              </button>
            </div>
          </>
        ) : mode === 'forgot-password' ? (
          <form onSubmit={handleResetPassword} className="space-y-4">
            {resetSentMsg && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="flex-1 font-medium">{resetSentMsg}</div>
              </div>
            )}
            <div>
              <label
                htmlFor="reset-email"
                className="block text-[11.5px] font-bold tracking-[0.06em] uppercase text-[#334155] mb-2"
              >
                ADRESSE E-MAIL DU COMPTE
              </label>
              <div className="relative flex items-center border-[1.5px] border-[#CBD5E1] rounded-xl bg-white px-3.5 h-[48px] focus-within:border-[#16A34A] focus-within:ring-3 focus-within:ring-[#16A34A]/15 transition-all">
                <span className="text-[#94A3B8] flex items-center mr-3 shrink-0" aria-hidden="true">
                  <Mail className="w-[18px] h-[18px]" />
                </span>
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nom@hpg-coach.com"
                  autoComplete="email"
                  className="w-full border-none outline-none bg-transparent text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-[48px] border-none rounded-xl bg-[#159957] hover:bg-[#117E47] text-white text-[14.5px] font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <span>Envoyer le lien par e-mail</span>
              )}
            </button>
            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setResetSentMsg(null);
                }}
                className="text-xs text-[#15803D] font-bold hover:underline cursor-pointer"
              >
                Retour à la connexion
              </button>
            </div>
          </form>
        ) : mode === 'select-role' ? (
          <div className="space-y-4">
            <p className="text-xs text-slate-600 mb-2">
              Veuillez choisir le type de compte que vous souhaitez créer :
            </p>
            <button
              type="button"
              onClick={() => {
                setMode('register-student');
                setError(null);
              }}
              className="w-full p-4 rounded-2xl border-2 border-slate-200 hover:border-[#159957] bg-slate-50 hover:bg-emerald-50/50 flex items-center justify-between transition-all group cursor-pointer text-left"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#159957]">
                    Compte Élève
                  </h3>
                  <p className="text-xs text-slate-500">
                    Accès aux cours, devoirs et suivi des notions (validation Direction requise)
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#159957]" />
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('register-teacher');
                setError(null);
              }}
              className="w-full p-4 rounded-2xl border-2 border-slate-200 hover:border-[#159957] bg-slate-50 hover:bg-emerald-50/50 flex items-center justify-between transition-all group cursor-pointer text-left"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                  <UserCheck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#159957]">
                    Compte Enseignant (Répétiteur)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Demande de compte validée par la Direction
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#159957]" />
            </button>

            <div className="pt-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleGoogleSignIn}
                className="w-full h-[42px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-all"
              >
                <span>S'inscrire rapidement avec Google</span>
              </button>
            </div>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className="text-xs text-[#15803D] font-bold hover:underline"
              >
                Retour à la connexion
              </button>
            </div>
          </div>
        ) : mode === 'register-student' ? (
          <form onSubmit={handleStudentSubmit} className="space-y-4">
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/80 text-[11.5px] text-amber-900 leading-relaxed">
              <strong>Validation requise :</strong> votre compte élève ne sera créé et activé
              qu&apos;après validation de votre demande par l&apos;administrateur.
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                  Prénom *
                </label>
                <input
                  type="text"
                  required
                  value={stFirstName}
                  onChange={(e) => setStFirstName(e.target.value)}
                  placeholder="Ex: Kenza"
                  className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                  Nom *
                </label>
                <input
                  type="text"
                  required
                  value={stLastName}
                  onChange={(e) => setStLastName(e.target.value)}
                  placeholder="Ex: Diallo"
                  className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                Classe / Niveau *
              </label>
              <select
                value={stClassLevel}
                onChange={(e) => setStClassLevel(e.target.value)}
                className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A]"
              >
                {REGISTRATION_CLASS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                Adresse E-mail *
              </label>
              <input
                type="email"
                required
                value={stEmail}
                onChange={(e) => setStEmail(e.target.value)}
                placeholder="eleve@hpg-coach.com"
                className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                Téléphone parent / élève (Optionnel)
              </label>
              <input
                type="tel"
                value={stPhone}
                onChange={(e) => setStPhone(e.target.value)}
                placeholder="+33 6 00 00 00 00"
                className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                Mot de passe *
              </label>
              <input
                type="password"
                required
                value={stPassword}
                onChange={(e) => setStPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                Confirmer le mot de passe *
              </label>
              <input
                type="password"
                required
                value={stConfirmPassword}
                onChange={(e) => setStConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A]"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-[48px] mt-2 border-none rounded-xl bg-[#159957] hover:bg-[#117E47] text-white text-[14.5px] font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <span>Envoyer la demande à l&apos;administrateur</span>
              )}
            </button>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => {
                  setMode('select-role');
                  setError(null);
                }}
                className="text-xs text-[#15803D] font-bold hover:underline"
              >
                Retour au choix du profil
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleTeacherSubmit} className="space-y-4">
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/80 text-[11.5px] text-amber-900 leading-relaxed">
              <strong>Validation requise :</strong> votre compte enseignant ne sera créé et activé
              qu&apos;après validation de votre demande par l&apos;administrateur.
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                  Prénom *
                </label>
                <input
                  type="text"
                  required
                  value={teFirstName}
                  onChange={(e) => setTeFirstName(e.target.value)}
                  placeholder="Ex: Amadou"
                  className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                  Nom *
                </label>
                <input
                  type="text"
                  required
                  value={teLastName}
                  onChange={(e) => setTeLastName(e.target.value)}
                  placeholder="Ex: Diallo"
                  className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                Matière enseignée *
              </label>
              <select
                value={teSubject}
                onChange={(e) => setTeSubject(e.target.value)}
                className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A]"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name} ({s.category})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                Adresse E-mail *
              </label>
              <input
                type="email"
                required
                value={teEmail}
                onChange={(e) => setTeEmail(e.target.value)}
                placeholder="prof@hpg-coach.com"
                className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                Téléphone (Optionnel)
              </label>
              <input
                type="tel"
                value={tePhone}
                onChange={(e) => setTePhone(e.target.value)}
                placeholder="+33 6 00 00 00 00"
                className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                Mot de passe *
              </label>
              <input
                type="password"
                required
                value={tePassword}
                onChange={(e) => setTePassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                Confirmer le mot de passe *
              </label>
              <input
                type="password"
                required
                value={teConfirmPassword}
                onChange={(e) => setTeConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A]"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-[48px] mt-2 border-none rounded-xl bg-[#159957] hover:bg-[#117E47] text-white text-[14.5px] font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <span>Envoyer la demande à l&apos;administrateur</span>
              )}
            </button>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => {
                  setMode('select-role');
                  setError(null);
                }}
                className="text-xs text-[#15803D] font-bold hover:underline"
              >
                Retour au choix du profil
              </button>
            </div>
          </form>
        )}
      </main>

      <footer className="relative z-10 text-center text-[12.5px] text-[#475569] pt-2">
        <strong className="font-bold text-[#1E293B]">HPG Coach</strong> • Excellence Pédagogique ©
      </footer>
    </div>
  );
};
