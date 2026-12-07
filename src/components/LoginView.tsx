import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { REGISTRATION_CLASS_OPTIONS, SUBJECTS } from '../data/curriculum';

type ViewMode =
  | 'login'
  | 'admin-setup'
  | 'forgot-help'
  | 'select-role'
  | 'register-student'
  | 'register-teacher';

export const LoginView: React.FC = () => {
  const {
    login,
    setupInitialAdmin,
    registerStudent,
    registerTeacher,
    bootstrapStatus,
    authConnectionError,
  } = useAuth();

  const [mode, setMode] = useState<ViewMode>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // First-run admin setup fields
  const [admEmail, setAdmEmail] = useState('');
  const [admFirstName, setAdmFirstName] = useState('Direction');
  const [admLastName, setAdmLastName] = useState('HPG');
  const [admPhone, setAdmPhone] = useState('');
  const [admPassword, setAdmPassword] = useState('');
  const [admConfirmPassword, setAdmConfirmPassword] = useState('');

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
      const res = await login(identifier, password);
      if (!res.success) {
        if (res.code === 'ADMIN_SETUP_REQUIRED') {
          setAdmEmail(identifier.trim());
          setAdmPassword(password);
          setMode('admin-setup');
        }
        setError(res.error || 'Identifiants incorrects.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAdminSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!admEmail.trim()) {
      setError('Veuillez saisir votre adresse e-mail administrateur.');
      return;
    }
    if (admPassword.length < 6) {
      setError('Le mot de passe administrateur doit contenir au moins 6 caractères.');
      return;
    }
    if (admPassword !== admConfirmPassword) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await setupInitialAdmin({
        email: admEmail.trim(),
        password: admPassword,
        firstName: admFirstName,
        lastName: admLastName,
        phone: admPhone,
      });
      if (!res.success) {
        if (res.code === 'ADMIN_ALREADY_CLAIMED') {
          setIdentifier(admEmail.trim());
          setMode('login');
        }
        setError(res.error || "Impossible d'activer le compte administrateur.");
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
    if (!stPhone.trim() || stPhone.replace(/\D/g, '').length < 6) {
      setError('Veuillez saisir un numéro de téléphone valide (au moins 6 chiffres).');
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
    if (!tePhone.trim() || tePhone.replace(/\D/g, '').length < 6) {
      setError('Veuillez saisir un numéro de téléphone valide (au moins 6 chiffres).');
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
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EBF9F2] flex flex-col justify-between items-center relative overflow-x-hidden py-[44px] px-5 pb-[26px] font-['Plus_Jakarta_Sans',system-ui,-apple-system,sans-serif] text-[#0F172A]">
      {/* Signature SVG Dot Matrix + Emerald Organic Waves Background */}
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
              : mode === 'admin-setup'
              ? 'Première configuration Administrateur'
              : mode === 'forgot-help'
              ? 'Mot de passe oublié'
              : mode === 'select-role'
              ? 'Demande de création de compte'
              : mode === 'register-student'
              ? 'Demande de compte Élève'
              : 'Demande de compte Enseignant'}
          </h1>
          <p className="text-[13.5px] text-[#64748B]">
            {mode === 'login'
              ? 'Accédez à votre espace pédagogique avec votre e-mail ou téléphone'
              : mode === 'admin-setup'
              ? 'Définissez le mot de passe initial de l’administrateur principal'
              : mode === 'forgot-help'
              ? 'Assistance pour récupérer l’accès à votre compte'
              : mode === 'select-role'
              ? 'Chaque demande est transmise et validée par l’administrateur'
              : 'Renseignez votre e-mail, votre téléphone et votre mot de passe'}
          </p>
        </div>

        {(error || authConnectionError) && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-800">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="flex-1 font-medium leading-relaxed space-y-2">
              <p>{error || authConnectionError}</p>
              {((error || authConnectionError || '').includes('HTTP 403') ||
                (error || authConnectionError || '').includes('Rechargez la page')) && (
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer transition-colors"
                >
                  Recharger la page
                </button>
              )}
            </div>
          </div>
        )}

        {mode === 'login' ? (
          <>
            {!bootstrapStatus.adminClaimed && (
              <div className="mb-5 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#159957] shrink-0 mt-0.5" />
                  <div className="text-xs text-emerald-950 leading-relaxed">
                    <strong>Premier lancement :</strong> aucun mot de passe administrateur n&apos;a encore été défini.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setMode('admin-setup');
                  }}
                  className="shrink-0 px-3 py-1.5 rounded-xl bg-[#159957] hover:bg-[#117E47] text-white text-[11px] font-bold cursor-pointer transition-colors"
                >
                  Configurer
                </button>
              </div>
            )}

            <form onSubmit={handleLoginSubmit}>
              <div className="mb-4">
                <label
                  htmlFor="identifier"
                  className="block text-[11.5px] font-bold tracking-[0.06em] uppercase text-[#334155] mb-2"
                >
                  E-MAIL OU NUMÉRO DE TÉLÉPHONE
                </label>
                <div className="relative flex items-center border-[1.5px] border-[#CBD5E1] rounded-xl bg-white px-3.5 h-[46px] focus-within:border-[#16A34A] focus-within:ring-3 focus-within:ring-[#16A34A]/15 transition-all">
                  <span className="text-[#94A3B8] flex items-center mr-3 shrink-0" aria-hidden="true">
                    <Mail className="w-[18px] h-[18px]" />
                  </span>
                  <input
                    id="identifier"
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="nom@hpg-coach.com ou +33 6 00 00 00 00"
                    autoComplete="username"
                    className="w-full border-none outline-none bg-transparent text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
                  />
                </div>
              </div>

              <div className="mb-4">
                <label
                  htmlFor="password"
                  className="block text-[11.5px] font-bold tracking-[0.06em] uppercase text-[#334155] mb-2"
                >
                  MOT DE PASSE
                </label>
                <div className="relative flex items-center border-[1.5px] border-[#CBD5E1] rounded-xl bg-white px-3.5 h-[46px] focus-within:border-[#16A34A] focus-within:ring-3 focus-within:ring-[#16A34A]/15 transition-all">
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
                      setMode('forgot-help');
                      setError(null);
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
                className="w-full h-[46px] mt-1 border-none rounded-xl bg-[#159957] hover:bg-[#117E47] text-white text-[14px] font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.99] disabled:opacity-50"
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
        ) : mode === 'admin-setup' ? (
          <form onSubmit={handleAdminSetupSubmit} className="space-y-4">
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[11.5px] text-emerald-950 leading-relaxed">
              <strong>Initialisation sécurisée :</strong> saisissez votre e-mail administrateur
              autorisé et choisissez votre mot de passe d&apos;accès.
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                  Prénom
                </label>
                <input
                  type="text"
                  value={admFirstName}
                  onChange={(e) => setAdmFirstName(e.target.value)}
                  className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                  Nom
                </label>
                <input
                  type="text"
                  value={admLastName}
                  onChange={(e) => setAdmLastName(e.target.value)}
                  className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                Adresse e-mail administrateur *
              </label>
              <input
                type="email"
                required
                value={admEmail}
                onChange={(e) => setAdmEmail(e.target.value)}
                placeholder="votre-email-admin@gmail.com"
                className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                Téléphone (optionnel)
              </label>
              <input
                type="tel"
                value={admPhone}
                onChange={(e) => setAdmPhone(e.target.value)}
                placeholder="+33 6 00 00 00 00"
                className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                Mot de passe administrateur *
              </label>
              <input
                type="password"
                required
                value={admPassword}
                onChange={(e) => setAdmPassword(e.target.value)}
                placeholder="Minimum 6 caractères"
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
                value={admConfirmPassword}
                onChange={(e) => setAdmConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A]"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-[46px] border-none rounded-xl bg-[#159957] hover:bg-[#117E47] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <KeyRound className="w-4 h-4" />
                  <span>Activer l&apos;accès Administrateur</span>
                </>
              )}
            </button>

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-[#15803D] font-bold hover:underline cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Retour à la connexion</span>
              </button>
            </div>
          </form>
        ) : mode === 'forgot-help' ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed space-y-2">
              <p className="font-bold text-slate-900">
                Vous avez oublié votre mot de passe ?
              </p>
              <p>
                Les comptes étant gérés localement sans authentification Google externe, veuillez
                contacter la Direction (administrateur SYNAPSE COACH) afin qu&apos;elle réinitialise
                ou recrée votre accès en toute sécurité.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className="w-full h-[46px] rounded-xl bg-[#159957] hover:bg-[#117E47] text-white text-sm font-bold cursor-pointer transition-all"
            >
              Retour à la connexion
            </button>
          </div>
        ) : mode === 'select-role' ? (
          <div className="space-y-4">
            <p className="text-xs text-slate-600 mb-2">
              Choisissez le profil pour lequel vous souhaitez envoyer une demande d&apos;inscription :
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
                <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold shrink-0">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 group-hover:text-[#159957]">
                    Compte Élève
                  </h2>
                  <p className="text-xs text-slate-500">
                    Accès aux cours, devoirs et suivi des notions (validation Direction requise)
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#159957] shrink-0" />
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
                <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center font-bold shrink-0">
                  <UserCheck className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 group-hover:text-[#159957]">
                    Compte Enseignant (Répétiteur)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Suivi pédagogique des élèves et séances (validation Direction requise)
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#159957] shrink-0" />
            </button>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className="text-xs text-[#15803D] font-bold hover:underline cursor-pointer"
              >
                Retour à la connexion
              </button>
            </div>
          </div>
        ) : mode === 'register-student' ? (
          <form onSubmit={handleStudentSubmit} className="space-y-4">
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/80 text-[11.5px] text-amber-900 leading-relaxed">
              <strong>Validation requise :</strong> votre demande avec e-mail et numéro de téléphone
              sera transmise à l&apos;administrateur. Votre espace sera activé dès sa validation.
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
              <div className="relative flex items-center border border-[#CBD5E1] rounded-xl bg-white px-3 h-10 focus-within:border-[#159957]">
                <Mail className="w-4 h-4 text-[#94A3B8] mr-2 shrink-0" />
                <input
                  type="email"
                  required
                  value={stEmail}
                  onChange={(e) => setStEmail(e.target.value)}
                  placeholder="eleve@exemple.com"
                  className="w-full border-none outline-none bg-transparent text-xs font-semibold text-[#0F172A]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                Numéro de téléphone *
              </label>
              <div className="relative flex items-center border border-[#CBD5E1] rounded-xl bg-white px-3 h-10 focus-within:border-[#159957]">
                <Phone className="w-4 h-4 text-[#94A3B8] mr-2 shrink-0" />
                <input
                  type="tel"
                  required
                  value={stPhone}
                  onChange={(e) => setStPhone(e.target.value)}
                  placeholder="+33 6 00 00 00 00"
                  className="w-full border-none outline-none bg-transparent text-xs font-semibold text-[#0F172A]"
                />
              </div>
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
                placeholder="Minimum 6 caractères"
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
                className="text-xs text-[#15803D] font-bold hover:underline cursor-pointer"
              >
                Retour au choix du profil
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleTeacherSubmit} className="space-y-4">
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/80 text-[11.5px] text-amber-900 leading-relaxed">
              <strong>Validation requise :</strong> votre demande avec e-mail et numéro de téléphone
              sera transmise à l&apos;administrateur. Votre espace sera activé dès sa validation.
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
              <div className="relative flex items-center border border-[#CBD5E1] rounded-xl bg-white px-3 h-10 focus-within:border-[#159957]">
                <Mail className="w-4 h-4 text-[#94A3B8] mr-2 shrink-0" />
                <input
                  type="email"
                  required
                  value={teEmail}
                  onChange={(e) => setTeEmail(e.target.value)}
                  placeholder="prof@exemple.com"
                  className="w-full border-none outline-none bg-transparent text-xs font-semibold text-[#0F172A]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#334155] mb-1">
                Numéro de téléphone *
              </label>
              <div className="relative flex items-center border border-[#CBD5E1] rounded-xl bg-white px-3 h-10 focus-within:border-[#159957]">
                <Phone className="w-4 h-4 text-[#94A3B8] mr-2 shrink-0" />
                <input
                  type="tel"
                  required
                  value={tePhone}
                  onChange={(e) => setTePhone(e.target.value)}
                  placeholder="+33 6 00 00 00 00"
                  className="w-full border-none outline-none bg-transparent text-xs font-semibold text-[#0F172A]"
                />
              </div>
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
                placeholder="Minimum 6 caractères"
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
                className="text-xs text-[#15803D] font-bold hover:underline cursor-pointer"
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
