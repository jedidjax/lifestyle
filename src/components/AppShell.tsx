import React, { useEffect, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  Calendar,
  Check,
  CheckCheck,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  Sun,
  Trash2,
  User,
  UserCheck,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AppNotification } from '../types';

export type AdminTeacherTab =
  | 'dashboard'
  | 'profile'
  | 'teachers'
  | 'students'
  | 'sessions'
  | 'scheduling'
  | 'analytics'
  | 'activities'
  | 'resources';

interface AppShellProps {
  activeTab: AdminTeacherTab;
  onTabChange: (tab: AdminTeacherTab) => void;
  children: React.ReactNode;
  notifications: AppNotification[];
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onDeleteNotification: (id: string) => void;
  onClearAllNotifications: () => void;
  onOpenProfile: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

const DarkModeToggle: React.FC<{ isDarkMode: boolean; onToggle: () => void }> = ({
  isDarkMode,
  onToggle,
}) => (
  <button
    type="button"
    onClick={onToggle}
    title={isDarkMode ? 'Passer en mode jour' : 'Passer en mode nuit'}
    aria-label="Basculer le mode sombre"
    className={`relative inline-flex items-center w-12 h-6 rounded-full p-0.5 transition-colors cursor-pointer border ${
      isDarkMode
        ? 'bg-slate-800 border-sky-400/50 text-sky-300'
        : 'bg-slate-200 border-slate-300 text-slate-700'
    }`}
  >
    <span
      className={`inline-flex items-center justify-center w-5 h-5 rounded-full bg-white shadow-xs transform transition-transform ${
        isDarkMode ? 'translate-x-6' : 'translate-x-0'
      }`}
    >
      {isDarkMode ? (
        <Moon className="w-3 h-3 text-slate-800" />
      ) : (
        <Sun className="w-3 h-3 text-amber-500" />
      )}
    </span>
  </button>
);

const NotificationsPopover: React.FC<{
  notifications: AppNotification[];
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onDeleteNotification: (id: string) => void;
  onClearAll: () => void;
  onNavigateTeachers: () => void;
}> = ({
  notifications,
  onMarkAsRead,
  onMarkAllAsRead,
  onDeleteNotification,
  onClearAll,
  onNavigateTeachers,
}) => {
  const { accountRequests, approveAccountRequest, rejectAccountRequest } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [rejectingNotifId, setRejectingNotifId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [expandedNotifId, setExpandedNotifId] = useState<string | null>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleApprove = async (notif: AppNotification) => {
    if (!notif.accountRequestId) return;
    const res = await approveAccountRequest(notif.accountRequestId);
    if (res.success) {
      onMarkAsRead(notif.id);
      setFeedback(`Compte de ${notif.relatedName || "l'utilisateur"} validé avec succès !`);
      setTimeout(() => setFeedback(null), 3500);
    }
  };

  const handleConfirmReject = async (notif: AppNotification) => {
    if (!notif.accountRequestId) return;
    const reason =
      rejectReason.trim() || 'Demande refusée par la Direction après examen du dossier.';
    const res = await rejectAccountRequest(notif.accountRequestId, reason);
    if (res.success) {
      onMarkAsRead(notif.id);
      setRejectingNotifId(null);
      setRejectReason('');
      setFeedback(`Demande de ${notif.relatedName || "l'utilisateur"} refusée.`);
      setTimeout(() => setFeedback(null), 3500);
    }
  };

  return (
    <div className="relative">
      <button
        id="admin-notifications-btn"
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-xl text-slate-600 dark:text-slate-200 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
        title="Notifications Administrateur"
        aria-label="Notifications"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-rose-500 text-white rounded-full text-[10px] font-extrabold flex items-center justify-center ring-2 ring-white animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="fixed inset-x-4 top-[74px] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200/90 dark:border-slate-700 py-3 z-50">
            <div className="px-4 pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs">
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                    Notifications Direction
                  </h3>
                  <p className="text-[10px] text-slate-400">
                    {unreadCount} notification{unreadCount > 1 ? 's' : ''} non lue
                    {unreadCount > 1 ? 's' : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllAsRead}
                    title="Tout marquer comme lu"
                    className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span className="text-[10px] hidden sm:inline">Tout lire</span>
                  </button>
                )}
                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearAll}
                    title="Vider toutes les notifications"
                    className="px-2 py-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                    <span className="text-[10px]">Vider</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  title="Fermer"
                  aria-label="Fermer les notifications"
                  className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {feedback && (
              <div className="mx-3 my-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{feedback}</span>
              </div>
            )}

            <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {notifications.length === 0 ? (
                <div className="py-8 px-4 text-center">
                  <div className="w-10 h-10 rounded-xl bg-slate-50 text-slate-400 mx-auto flex items-center justify-center mb-2">
                    <Bell className="w-5 h-5 text-slate-300" />
                  </div>
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Aucune notification
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Les alertes d'élèves et les demandes de création de compte apparaîtront ici.
                  </p>
                </div>
              ) : (
                notifications.map((n) => {
                  const isReg = n.type === 'account_registration';
                  const req = n.accountRequestId
                    ? accountRequests.find((r) => r.id === n.accountRequestId)
                    : undefined;
                  const reqStatus = req?.status || 'pending';

                  return (
                    <div
                      key={n.id}
                      onClick={() => {
                        if (!n.read) onMarkAsRead(n.id);
                        setExpandedNotifId((prev) => (prev === n.id ? null : n.id));
                      }}
                      className={`p-3.5 transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                        isReg && reqStatus === 'pending'
                          ? 'bg-indigo-50/50 hover:bg-indigo-50/80 border-l-4 border-indigo-500'
                          : n.read
                          ? 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                          : 'bg-indigo-50/40 hover:bg-indigo-50/60'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                          isReg
                            ? reqStatus === 'approved'
                              ? 'bg-emerald-100 text-emerald-700'
                              : reqStatus === 'rejected'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-indigo-100 text-indigo-700'
                            : 'bg-indigo-100 text-indigo-700'
                        }`}
                      >
                        {isReg ? (
                          reqStatus === 'approved' ? (
                            <UserCheck className="w-4 h-4" />
                          ) : reqStatus === 'rejected' ? (
                            <X className="w-4 h-4" />
                          ) : (
                            <UserPlus className="w-4 h-4" />
                          )
                        ) : (
                          <Bell className="w-4 h-4" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {n.title || n.message}
                          </span>
                          {!n.read && <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0" />}
                          {isReg && (
                            <span
                              className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-full uppercase tracking-wider ${
                                reqStatus === 'approved'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : reqStatus === 'rejected'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-indigo-100 text-indigo-800'
                              }`}
                            >
                              {reqStatus === 'approved'
                                ? 'Validé'
                                : reqStatus === 'rejected'
                                ? 'Refusé'
                                : 'À Valider'}
                            </span>
                          )}
                        </div>

                        {isReg ? (
                          <div className="mt-1.5 p-2 bg-white dark:bg-slate-800 rounded-xl border border-slate-200/70 dark:border-slate-700 space-y-1 text-xs">
                            <div className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                              <GraduationCap className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                              <span>{n.relatedName || req?.name}</span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                                {n.relatedRole === 'teacher' ? 'Enseignant' : 'Élève'}
                              </span>
                            </div>
                            {(n.relatedSubject || req?.subject) && (
                              <div className="text-[11px] text-slate-600 dark:text-slate-300">
                                Discipline :{' '}
                                <strong className="text-indigo-700 dark:text-indigo-400">
                                  {n.relatedSubject || req?.subject}
                                </strong>
                              </div>
                            )}
                            {(n.relatedClassLevel || req?.classLevel) && (
                              <div className="text-[11px] text-slate-600 dark:text-slate-300">
                                Classe :{' '}
                                <strong className="text-emerald-700 dark:text-emerald-400">
                                  {n.relatedClassLevel || req?.classLevel}
                                </strong>
                              </div>
                            )}
                            <div className="text-[11px] text-slate-500 break-all">
                              Email : {n.relatedEmail || req?.email}
                            </div>
                            {expandedNotifId === n.id && n.message && (
                              <p className="text-[11px] text-slate-600 dark:text-slate-300 pt-1 leading-relaxed">
                                {n.message}
                              </p>
                            )}

                            {reqStatus === 'pending' ? (
                              rejectingNotifId === n.id ? (
                                <div
                                  className="pt-2 space-y-2 border-t border-slate-100"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <input
                                    type="text"
                                    value={rejectReason}
                                    onChange={(e) => setRejectReason(e.target.value)}
                                    placeholder="Motif du refus (optionnel)..."
                                    className="w-full px-2.5 py-1.5 text-[11px] rounded-lg border border-slate-200"
                                  />
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleConfirmReject(n)}
                                      className="flex-1 py-1 bg-rose-600 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                                    >
                                      Confirmer le refus
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setRejectingNotifId(null)}
                                      className="px-2 py-1 bg-slate-100 text-slate-600 rounded-lg text-[11px] font-semibold cursor-pointer"
                                    >
                                      Annuler
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div
                                  className="pt-2 mt-1.5 border-t border-slate-100 flex items-center gap-2"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button
                                    type="button"
                                    onClick={() => handleApprove(n)}
                                    className="flex-1 py-1.5 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors shadow-2xs cursor-pointer"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Valider le compte</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRejectingNotifId(n.id);
                                      setRejectReason('');
                                    }}
                                    className="py-1.5 px-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                    <span>Refuser</span>
                                  </button>
                                </div>
                              )
                            ) : reqStatus === 'approved' ? (
                              <div className="pt-1 text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" />
                                <span>Compte validé • Utilisateur actif</span>
                              </div>
                            ) : (
                              <div className="pt-1 text-[11px] font-bold text-rose-600 flex items-center gap-1">
                                <X className="w-3.5 h-3.5" />
                                <span>Demande refusée par la Direction</span>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="mt-1 space-y-1">
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap break-words">
                              {n.message}
                            </p>
                            {n.studentName && (
                              <p className="text-[10.5px] text-indigo-700 dark:text-indigo-400 font-semibold">
                                Élève : {n.studentName}
                              </p>
                            )}
                          </div>
                        )}

                        <div
                          className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <span>
                            {n.date} • {n.time}
                          </span>
                          <div className="flex items-center gap-2">
                            {isReg && (
                              <button
                                type="button"
                                onClick={() => {
                                  setIsOpen(false);
                                  onNavigateTeachers();
                                }}
                                className="text-indigo-600 hover:underline font-semibold cursor-pointer"
                              >
                                Gérer
                              </button>
                            )}
                            {!n.read && (
                              <button
                                type="button"
                                onClick={() => onMarkAsRead(n.id)}
                                className="text-slate-500 hover:text-indigo-600 cursor-pointer"
                              >
                                Marquer lu
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onDeleteNotification(n.id)}
                              className="text-slate-400 hover:text-rose-600 cursor-pointer"
                              title="Supprimer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

const NetworkStatusBanner: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [showReconnected, setShowReconnected] = useState(false);

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      setShowReconnected(true);
      const t = setTimeout(() => setShowReconnected(false), 4000);
      return () => clearTimeout(t);
    };
    const onOffline = () => {
      setIsOnline(false);
      setShowReconnected(true);
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline && !showReconnected) return null;

  return (
    <div
      aria-label="État de la connexion Internet"
      className={`fixed bottom-4 left-4 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-xl shadow-xl text-xs font-semibold text-white transition-all duration-300 ${
        isOnline ? 'bg-emerald-600' : 'bg-amber-600 animate-bounce'
      }`}
    >
      {isOnline ? (
        <>
          <Wifi className="w-4 h-4" />
          <span>Connexion rétablie — Synchronisation active.</span>
        </>
      ) : (
        <>
          <WifiOff className="w-4 h-4" />
          <span>Mode Hors-Ligne — Consultation et saisie locales activées.</span>
        </>
      )}
    </div>
  );
};

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onTabChange,
  children,
  notifications,
  onMarkAsRead,
  onMarkAllAsRead,
  onDeleteNotification,
  onClearAllNotifications,
  onOpenProfile,
  searchQuery,
  onSearchChange,
}) => {
  const { currentUser, isAdmin, logout, accountRequests } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(
    () => localStorage.getItem('synapse_hpg_dark_mode') === 'true'
  );
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      document.body.classList.add('hpg-dark-theme');
      localStorage.setItem('synapse_hpg_dark_mode', 'true');
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.remove('hpg-dark-theme');
      localStorage.setItem('synapse_hpg_dark_mode', 'false');
    }
  }, [isDarkMode]);

  if (!currentUser) return null;

  const pendingCount = accountRequests.filter((r) => r.status === 'pending').length;

  const navItems: { id: AdminTeacherTab; label: string; icon: React.ComponentType<{ className?: string }> }[] =
    isAdmin
      ? [
          { id: 'profile', label: 'Profil', icon: Award },
          { id: 'dashboard', label: 'Vue Globale', icon: LayoutDashboard },
          { id: 'teachers', label: 'Enseignants & Demandes', icon: Users },
          { id: 'students', label: 'Élèves', icon: GraduationCap },
          { id: 'sessions', label: 'Séances', icon: Calendar },
          { id: 'scheduling', label: 'Programmation des séances', icon: Calendar },
          { id: 'analytics', label: 'Analyses', icon: BarChart3 },
          { id: 'activities', label: 'Journal', icon: Activity },
          { id: 'resources', label: 'Ressources', icon: FileText },
        ]
      : [
          { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
          { id: 'students', label: 'Mes Élèves', icon: Users },
          { id: 'sessions', label: 'Mes Séances', icon: Calendar },
          { id: 'scheduling', label: 'Programmation des séances', icon: Calendar },
          { id: 'resources', label: 'Mes Fichiers PDF', icon: FileText },
          { id: 'profile', label: 'Mon Profil', icon: User },
        ];

  const dateLabel = now.toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const timeLabel = now.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="min-h-screen bg-[#F5F7F8] dark:bg-[#0A0E14] flex flex-col font-sans text-slate-900 dark:text-slate-100 antialiased justify-between relative overflow-hidden">
      {/* Light Fixed SVG Background */}
      <div
        className="light-bg-container"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 0,
          background: 'linear-gradient(135deg, #ffffff 0%, #ebf8f2 50%, #d8f1e5 100%)',
          overflow: 'hidden',
          pointerEvents: 'none',
        }}
      >
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M900,0 C1050,180 1250,120 1440,280 L1440,0 Z" fill="#158059" opacity="0.12" />
          <path d="M1050,0 C1180,140 1320,90 1440,210 L1440,0 Z" fill="#0f6b4b" opacity="0.10" />
          <path d="M0,620 C220,680 320,820 550,900 L0,900 Z" fill="#158059" opacity="0.14" />
          <path d="M0,720 C160,760 240,850 400,900 L0,900 Z" fill="#0f6b4b" opacity="0.12" />
          <g stroke="#0f6b4b" strokeWidth="1.5" fill="none" opacity="0.22">
            <polyline points="1120,900 1180,820 1320,820 1380,750 1440,750" />
            <polyline points="1200,900 1250,850 1390,850 1440,800" />
            <circle cx="1180" cy="820" r="4" fill="#0f6b4b" />
            <circle cx="1380" cy="750" r="4" fill="#0f6b4b" />
            <circle cx="1250" cy="850" r="3.5" fill="#158059" />
          </g>
          <defs>
            <pattern id="dots-light" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.5" fill="#0f6b4b" opacity="0.18" />
            </pattern>
          </defs>
          <rect x="260" y="0" width="420" height="220" fill="url(#dots-light)" />
        </svg>
      </div>

      {/* Dark Fixed SVG Background */}
      <div
        className="dark-bg-container"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 0,
          background: 'linear-gradient(135deg, #0A0E14 0%, #0F151E 50%, #070A0F 100%)',
          overflow: 'hidden',
          pointerEvents: 'none',
        }}
      >
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M900,0 C1050,180 1250,120 1440,280 L1440,0 Z" fill="#7DD3FC" opacity="0.12" />
          <path d="M1050,0 C1180,140 1320,90 1440,210 L1440,0 Z" fill="#38BDF8" opacity="0.10" />
          <path d="M0,620 C220,680 320,820 550,900 L0,900 Z" fill="#7DD3FC" opacity="0.14" />
          <path d="M0,720 C160,760 240,850 400,900 L0,900 Z" fill="#38BDF8" opacity="0.12" />
          <g stroke="#7DD3FC" strokeWidth="1.5" fill="none" opacity="0.24">
            <polyline points="1120,900 1180,820 1320,820 1380,750 1440,750" />
            <polyline points="1200,900 1250,850 1390,850 1440,800" />
            <circle cx="1180" cy="820" r="4" fill="#7DD3FC" />
            <circle cx="1380" cy="750" r="4" fill="#7DD3FC" />
            <circle cx="1250" cy="850" r="3.5" fill="#38BDF8" />
          </g>
          <defs>
            <pattern id="dots-dark" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.5" fill="#7DD3FC" opacity="0.18" />
            </pattern>
          </defs>
          <rect x="260" y="0" width="420" height="220" fill="url(#dots-dark)" />
        </svg>
      </div>

      <div className="flex flex-1 relative z-10">
        {/* Mobile Backdrop */}
        {mobileOpen && (
          <div
            className="fixed inset-0 bg-slate-900/60 z-50 lg:hidden backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
        )}

        {/* Sidebar (Desktop Icon Rail + Mobile Drawer) */}
        <aside
          className={`transition-all duration-300 ease-in-out z-40 print:hidden ${
            mobileOpen
              ? 'fixed inset-y-0 left-0 w-72 bg-white dark:bg-slate-900 text-slate-900 dark:text-white p-5 shadow-2xl flex flex-col justify-between overflow-y-auto z-50 border-r border-slate-200 dark:border-slate-800 rounded-r-3xl'
              : 'sidebar hidden lg:flex'
          }`}
          aria-label="Barre latérale"
        >
          <div className="hpg-sidebar-wave" aria-hidden="true" />
          <div
            className="brand-logo cursor-pointer"
            title="HPG COACH"
            onClick={() => {
              onTabChange('dashboard');
              setMobileOpen(false);
            }}
          >
            HPG
          </div>

          <nav className={`flex flex-col ${mobileOpen ? 'items-stretch gap-2' : 'items-center gap-3'} w-full`}>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return mobileOpen ? (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onTabChange(item.id);
                    setMobileOpen(false);
                  }}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#1d8f6d] text-white'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-[18px] h-[18px]" />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'teachers' && pendingCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-500 text-white">
                      {pendingCount}
                    </span>
                  )}
                </button>
              ) : (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`nav-item relative ${isActive ? 'active' : ''}`}
                  title={item.label}
                  aria-label={item.label}
                >
                  <Icon className="w-[19px] h-[19px]" />
                  {item.id === 'teachers' && pendingCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center ring-2 ring-[#E8F4EF]">
                      {pendingCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={logout}
            className={
              mobileOpen
                ? 'flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer'
                : 'nav-item'
            }
            title="Déconnexion"
            aria-label="Déconnexion"
          >
            <LogOut className="w-[19px] h-[19px]" />
            {mobileOpen && <span>Déconnexion</span>}
          </button>
        </aside>

        {/* Main Column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Topbar */}
          <header className="relative flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 px-4 sm:px-6 py-3 min-h-[70px] sm:min-h-[76px] border-b border-[#158059]/15 font-sans shadow-xs z-40 bg-[#ebf8f2]/80 dark:bg-[#0F151E]/90 backdrop-blur-xl transition-colors print:hidden">
            <div className="absolute inset-0 overflow-hidden -z-10 pointer-events-none" aria-hidden="true">
              <svg
                className="w-full h-full"
                viewBox="0 0 1440 90"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="hpgTopGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#EBF8F2" stopOpacity="0.85" />
                    <stop offset="45%" stopColor="#D8F1E5" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#EBF8F2" stopOpacity="0.85" />
                  </linearGradient>
                  <linearGradient id="hpgBrandBlob" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#158059" />
                    <stop offset="100%" stopColor="#0F6B4B" />
                  </linearGradient>
                </defs>
                <rect width="1440" height="90" fill="url(#hpgTopGrad)" className="dark:hidden" />
                <rect width="1440" height="90" fill="#0F151E" className="hidden dark:block" />
                <path d="M0,0 L165,0 C155,42 120,78 65,90 L0,90 Z" fill="url(#hpgBrandBlob)" opacity="0.88" />
                <path
                  d="M180,68 C260,25 340,75 430,30"
                  fill="none"
                  stroke="#158059"
                  strokeWidth="1.4"
                  opacity="0.35"
                  className="dark:stroke-[#7DD3FC]"
                />
                <path
                  d="M520,15 C610,65 700,15 790,55"
                  fill="none"
                  stroke="#0F6B4B"
                  strokeWidth="1.2"
                  opacity="0.3"
                  className="dark:stroke-[#38BDF8]"
                />
              </svg>
            </div>

            <div className="flex items-center gap-3 relative z-10">
              <button
                type="button"
                onClick={() => setMobileOpen(!mobileOpen)}
                className="lg:hidden p-2 rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="Basculer le menu"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
              <div
                onClick={() => onTabChange('dashboard')}
                className="cursor-pointer flex items-center hover:opacity-95 transition-opacity"
                title="Accueil HPG COACH"
              >
                <div className="w-[66px] h-[54px] rounded-[42%_58%_54%_46%/48%_42%_58%_52%] bg-gradient-to-tr from-[#7DD3FC] to-[#38BDF8] shadow-md flex items-center justify-center text-[#071018] font-extrabold text-lg tracking-tight">
                  HPG
                </div>
              </div>
            </div>

            <div className="hidden md:flex items-center flex-1 max-w-md mx-4 relative z-10">
              <div className="flex items-center gap-2.5 w-full h-11 px-3.5 bg-[#0F151E]/90 border-b-2 border-[#7DD3FC] rounded-[12px_12px_18px_18px] shadow-2xl">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    onSearchChange(e.target.value);
                    onTabChange('students');
                  }}
                  onFocus={() => {
                    if (activeTab !== 'students' && searchQuery) onTabChange('students');
                  }}
                  placeholder="Rechercher un élève par nom..."
                  aria-label="Rechercher un élève par nom"
                  className="w-full bg-transparent border-none outline-none text-xs text-slate-100 placeholder-slate-400"
                />
              </div>
            </div>

            <div className="flex items-center gap-4 sm:gap-5 relative z-10">
              {isAdmin && (
                <NotificationsPopover
                  notifications={notifications}
                  onMarkAsRead={onMarkAsRead}
                  onMarkAllAsRead={onMarkAllAsRead}
                  onDeleteNotification={onDeleteNotification}
                  onClearAll={onClearAllNotifications}
                  onNavigateTeachers={() => onTabChange('teachers')}
                />
              )}

              <div className="hidden sm:flex items-center gap-2.5 bg-[#0F151E]/85 px-3 py-1.5 rounded-xl border border-slate-700/60">
                <Calendar className="w-4 h-4 text-[#7DD3FC]" />
                <div className="flex flex-col leading-tight">
                  <strong className="text-[11px] font-bold text-slate-100 capitalize">
                    {dateLabel}
                  </strong>
                  <span className="text-[10px] text-slate-400 font-mono">{timeLabel}</span>
                </div>
              </div>

              <div
                onClick={onOpenProfile}
                className="cursor-pointer flex items-center gap-2.5 group bg-[#0F151E]/85 px-2.5 py-1 rounded-2xl border border-slate-700/60"
                title="Mon Compte"
              >
                <div className="w-[38px] h-[36px] rounded-[45%_55%_48%_52%/50%_45%_55%_50%] bg-gradient-to-tr from-[#7DD3FC] to-[#38BDF8] shadow-sm flex items-center justify-center text-[#071018] shrink-0 ring-2 ring-sky-500/20">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="#071018" aria-hidden="true">
                    <path d="M12 12c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm0 2c-3.33 0-10 1.67-10 5v3h20v-3c0-3.33-6.67-5-10-5z" />
                  </svg>
                </div>
                <div className="hidden sm:flex flex-col leading-tight pr-1">
                  <strong className="text-xs font-bold text-slate-100 group-hover:text-[#7DD3FC] transition-colors">
                    {currentUser.name}
                  </strong>
                  <span className="text-[10px] text-slate-400">
                    {isAdmin ? 'Direction' : currentUser.subject || 'Enseignant'}
                  </span>
                </div>
              </div>

              <DarkModeToggle isDarkMode={isDarkMode} onToggle={() => setIsDarkMode(!isDarkMode)} />

              <button
                type="button"
                onClick={onOpenProfile}
                title="Paramètres du compte"
                aria-label="Paramètres"
                className="border-none bg-transparent p-1 cursor-pointer flex items-center justify-center rounded-lg hover:bg-[#0F6B4B]/10 transition-all hover:rotate-12"
              >
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-slate-600 dark:text-slate-300"
                >
                  <polygon points="12 2 20.66 7 20.66 17 12 22 3.34 17 3.34 7 12 2" />
                  <circle cx="12" cy="12" r="4" />
                </svg>
              </button>
            </div>
          </header>

          <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex-1">{children}</main>
        </div>
      </div>

      <NetworkStatusBanner />
    </div>
  );
};
