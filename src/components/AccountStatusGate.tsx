import React, { useState } from 'react';
import {
  AlertCircle,
  Ban,
  Bell,
  CheckCircle2,
  Clock,
  LogOut,
  Phone,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const AccountStatusGate: React.FC = () => {
  const {
    currentUser,
    authConnectionError,
    clearAuthConnectionError,
    personalNotifications,
    refreshAuthUser,
    markNotificationAsRead,
    logout,
  } = useAuth();

  const [refreshing, setRefreshing] = useState(false);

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
        {currentUser ? (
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
                    } a bien été transmise à l'administrateur. Votre espace reste en attente jusqu'à sa validation.`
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

              <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 text-[11px] font-semibold text-slate-700">
                <span>Profil :</span>
                <strong>{currentUser.role === 'teacher' ? 'Enseignant' : 'Élève'}</strong>
                <span>•</span>
                <span>{currentUser.email}</span>
                {currentUser.phone && (
                  <>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      {currentUser.phone}
                    </span>
                  </>
                )}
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
        ) : (
          <div className="text-center space-y-4 py-2">
            <div className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center bg-amber-100 text-amber-700">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h1 className="text-base font-bold text-[#0F172A]">
              Synchronisation du profil en attente
            </h1>
            <p className="text-xs text-[#64748B] leading-relaxed">
              {authConnectionError ||
                "La lecture de votre profil utilisateur n'a pas encore abouti. Vérifiez votre connexion et réessayez."}
            </p>
          </div>
        )}

        <div className="pt-2 border-t border-[#F1F5F9] flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            disabled={refreshing}
            onClick={async () => {
              clearAuthConnectionError();
              setRefreshing(true);
              await refreshAuthUser();
              setRefreshing(false);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#159957] hover:bg-[#117E47] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Actualiser le statut</span>
          </button>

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
