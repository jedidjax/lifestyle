import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { StudentRecord } from '../types';

export type StudentTab = 'dashboard' | 'scheduling' | 'courses' | 'assignments' | 'profile';

interface StudentLayoutProps {
  activeTab: StudentTab;
  onTabChange: (tab: StudentTab) => void;
  studentRecord: StudentRecord | null;
  children: React.ReactNode;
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
    className={`relative inline-flex items-center w-12 h-6 rounded-full p-0.5 transition-colors cursor-pointer border shrink-0 ${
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
      {isDarkMode ? <Moon className="w-3 h-3 text-slate-800" /> : null}
    </span>
  </button>
);

export const StudentLayout: React.FC<StudentLayoutProps> = ({
  activeTab,
  onTabChange,
  studentRecord,
  children,
}) => {
  const { currentUser, logout } = useAuth();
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

  const navItems: {
    id: StudentTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
    { id: 'scheduling', label: 'Cours & Planning', icon: Calendar },
    { id: 'courses', label: 'Mes cours', icon: BookOpen },
    { id: 'assignments', label: 'Mes devoirs', icon: FileText },
    { id: 'profile', label: 'Mon profil', icon: User },
  ];

  const activeNav = navItems.find((n) => n.id === activeTab) || navItems[0];

  const handleSelect = (id: StudentTab) => {
    onTabChange(id);
    setMobileOpen(false);
  };

  const initials = `${currentUser.firstName?.charAt(0) || currentUser.name.charAt(0) || 'E'}${
    currentUser.lastName?.charAt(0) || ''
  }`.toUpperCase();

  const dateLabel = now.toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const timeLabel = now.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const classLabel = studentRecord
    ? `${studentRecord.classLevel} · ${studentRecord.stream}`
    : currentUser.classLevel || 'Espace Élève';

  return (
    <div className="min-h-screen bg-[#F5F7F8] dark:bg-[#0A0E14] flex flex-col lg:flex-row text-slate-900 dark:text-slate-100 antialiased relative overflow-x-hidden">
      {/* Light Fixed SVG Background matching SYNAPSE COACH Green Waves */}
      <div
        className="light-bg-container"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 0,
          background: 'linear-gradient(135deg, #f7fcf9 0%, #ebf9f2 52%, #daf2e6 100%)',
          overflow: 'hidden',
          pointerEvents: 'none',
        }}
      >
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <pattern id="st-dots-light" x="0" y="0" width="22" height="22" patternUnits="userSpaceOnUse">
              <circle cx="4" cy="4" r="2" fill="#159957" opacity="0.22" />
            </pattern>
          </defs>
          <rect x="320" y="12" width="360" height="160" fill="url(#st-dots-light)" />
          <rect x="1280" y="220" width="120" height="160" fill="url(#st-dots-light)" />
          <rect x="290" y="590" width="110" height="150" fill="url(#st-dots-light)" />

          {/* Top-right sweeping green waves */}
          <path d="M880,0 C1020,170 1230,90 1440,220 L1440,0 Z" fill="#159957" opacity="0.28" />
          <path d="M1010,0 C1140,120 1300,55 1440,145 L1440,0 Z" fill="#0E6238" opacity="0.72" />

          {/* Bottom-left sweeping green waves (extends past sidebar) */}
          <path d="M0,620 C240,665 390,810 620,900 L0,900 Z" fill="#159957" opacity="0.28" />
          <path d="M0,715 C190,750 310,840 480,900 L0,900 Z" fill="#0E6238" opacity="0.72" />

          {/* Bottom-right green wave & circuit motif */}
          <path d="M1110,900 C1225,830 1340,858 1440,775 L1440,900 Z" fill="#159957" opacity="0.24" />
          <g stroke="#0F6B4B" strokeWidth="1.6" fill="none" opacity="0.32">
            <polyline points="1100,900 1165,820 1315,820 1375,750 1440,750" />
            <polyline points="1190,900 1245,850 1385,850 1440,800" />
            <circle cx="1165" cy="820" r="4" fill="#0F6B4B" />
            <circle cx="1375" cy="750" r="4" fill="#0F6B4B" />
            <circle cx="1245" cy="850" r="3.5" fill="#159957" />
          </g>
        </svg>
      </div>

      {/* Dark Fixed SVG Background with Emerald Green Waves */}
      <div
        className="dark-bg-container"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 0,
          background: 'linear-gradient(135deg, #070B11 0%, #0B1412 52%, #06090F 100%)',
          overflow: 'hidden',
          pointerEvents: 'none',
        }}
      >
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <pattern id="st-dots-dark" x="0" y="0" width="22" height="22" patternUnits="userSpaceOnUse">
              <circle cx="4" cy="4" r="1.8" fill="#10B981" opacity="0.22" />
            </pattern>
          </defs>
          <rect x="320" y="12" width="360" height="160" fill="url(#st-dots-dark)" />
          <rect x="1280" y="220" width="120" height="160" fill="url(#st-dots-dark)" />

          {/* Top-right emerald waves */}
          <path d="M880,0 C1020,170 1230,90 1440,220 L1440,0 Z" fill="#159957" opacity="0.22" />
          <path d="M1010,0 C1140,120 1300,55 1440,145 L1440,0 Z" fill="#0E6238" opacity="0.38" />

          {/* Bottom-left emerald waves */}
          <path d="M0,620 C240,665 390,810 620,900 L0,900 Z" fill="#159957" opacity="0.22" />
          <path d="M0,715 C190,750 310,840 480,900 L0,900 Z" fill="#0E6238" opacity="0.38" />

          {/* Bottom-right emerald wave & circuit */}
          <path d="M1110,900 C1225,830 1340,858 1440,775 L1440,900 Z" fill="#10B981" opacity="0.14" />
          <g stroke="#10B981" strokeWidth="1.5" fill="none" opacity="0.28">
            <polyline points="1100,900 1165,820 1315,820 1375,750 1440,750" />
            <polyline points="1190,900 1245,850 1385,850 1440,800" />
            <circle cx="1165" cy="820" r="4" fill="#10B981" />
            <circle cx="1375" cy="750" r="4" fill="#10B981" />
            <circle cx="1245" cy="850" r="3.5" fill="#34D399" />
          </g>
        </svg>
      </div>

      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 z-50 lg:hidden backdrop-blur-xs"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Student Sidebar */}
      <aside
        className={`shrink-0 transition-transform duration-200 z-50 print:hidden ${
          mobileOpen
            ? 'fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-white dark:bg-[#0D131C] p-5 shadow-2xl flex flex-col justify-between overflow-y-auto border-r border-slate-200 dark:border-slate-800'
            : 'hidden lg:flex lg:flex-col lg:justify-between lg:w-[264px] bg-white/78 dark:bg-[#0D131C]/86 backdrop-blur-xl border-r border-emerald-500/15 dark:border-emerald-500/20 p-5 relative z-20'
        }`}
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => handleSelect('dashboard')}
              className="flex items-center gap-3 text-left cursor-pointer group"
            >
              <div className="w-10 h-10 rounded-[38%_62%_54%_46%/48%_42%_58%_52%] bg-gradient-to-tr from-[#159957] to-[#20B58E] text-white font-extrabold text-sm flex items-center justify-center shadow-sm">
                HPG
              </div>
              <span className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                SYNAPSE COACH
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Fermer le menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#EBF9F2]/80 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900/40">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#159957] text-white flex items-center justify-center font-extrabold text-xs shrink-0">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {currentUser.name}
                </div>
                <div className="text-[11px] text-emerald-800 dark:text-emerald-300 font-medium truncate flex items-center gap-1 mt-0.5">
                  <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{classLabel}</span>
                </div>
              </div>
            </div>
          </div>

          <nav className="space-y-1" aria-label="Navigation élève">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#159957] text-white shadow-xs'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-emerald-50/70 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-white' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <div className="px-2 py-1 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Thème</span>
            <DarkModeToggle isDarkMode={isDarkMode} onToggle={() => setIsDarkMode(!isDarkMode)} />
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        {/* Top Header */}
        <header className="relative bg-[#ebf8f2]/75 dark:bg-[#0F151E]/88 backdrop-blur-xl border-b border-emerald-500/15 dark:border-emerald-500/20 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sticky top-0 z-30 print:hidden overflow-hidden">
          <div className="absolute inset-0 -z-10 pointer-events-none" aria-hidden="true">
            <svg className="w-full h-full" viewBox="0 0 1440 64" preserveAspectRatio="none">
              <path
                d="M160,48 C270,12 390,54 510,20"
                fill="none"
                stroke="#159957"
                strokeWidth="1.5"
                opacity="0.32"
              />
              <path
                d="M740,14 C860,50 980,14 1110,44"
                fill="none"
                stroke="#0E6238"
                strokeWidth="1.2"
                opacity="0.26"
              />
            </svg>
          </div>
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              aria-label="Ouvrir le menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0">
              <span className="font-bold text-slate-900 dark:text-white whitespace-nowrap">
                Portail Élève
              </span>
              <span aria-hidden="true">/</span>
              <span className="font-medium text-emerald-700 dark:text-emerald-400 truncate">
                {activeNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <span className="capitalize">{dateLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{timeLabel}</span>
            </div>

            <div className="lg:hidden">
              <DarkModeToggle isDarkMode={isDarkMode} onToggle={() => setIsDarkMode(!isDarkMode)} />
            </div>

            <button
              type="button"
              onClick={() => onTabChange('profile')}
              className="flex items-center gap-2.5 pl-1 pr-2.5 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Mon profil"
            >
              <div className="w-8 h-8 rounded-lg bg-[#159957] text-white font-bold text-xs flex items-center justify-center">
                {initials}
              </div>
              <span className="hidden md:inline text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                {currentUser.firstName || currentUser.name}
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
