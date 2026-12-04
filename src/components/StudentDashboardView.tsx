import React from 'react';
import { BookOpen, CheckCircle2, FileText, GraduationCap, TrendingUp } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Evaluation,
  NotionStatus,
  PedagogicalSession,
  PdfResource,
  StudentRecord,
  UserProfile,
} from '../types';
import { StudentTab } from './StudentLayout';

interface StudentDashboardViewProps {
  currentUser: UserProfile;
  studentRecord: StudentRecord | null;
  sessions: PedagogicalSession[];
  notionStatuses: NotionStatus[];
  resources: PdfResource[];
  evaluations: Evaluation[];
  onNavigateTab: (tab: StudentTab) => void;
}

export const StudentDashboardView: React.FC<StudentDashboardViewProps> = ({
  currentUser,
  studentRecord,
  sessions,
  notionStatuses,
  resources,
  evaluations,
  onNavigateTab,
}) => {
  const sid = studentRecord?.id || currentUser.uid;
  const mySessions = sessions.filter(
    (s) => s.studentId === sid || s.studentUid === currentUser.uid
  );
  const myNotions = notionStatuses.filter(
    (n) => n.studentId === sid || n.studentUid === currentUser.uid
  );
  const assimilatedCount = myNotions.filter((n) => n.status === 'assimilated').length;
  const reinforceCount = myNotions.filter((n) => n.status === 'to_reinforce').length;
  const myResources = resources.filter(
    (r) => !studentRecord || !r.classLevel || r.classLevel === studentRecord.classLevel
  );
  const myEvals = evaluations.filter(
    (e) => e.studentId === sid || e.studentUid === currentUser.uid
  );

  const avgScore =
    mySessions.length > 0
      ? Math.round(
          mySessions.reduce((acc, s) => acc + s.rating.calculatedScore, 0) / mySessions.length
        )
      : 0;

  const chartData = mySessions
    .slice()
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map((s, idx) => ({
      name: `Séance ${idx + 1} (${s.date})`,
      score: s.rating.calculatedScore,
      chapter: s.chapter,
      notion: s.notion,
    }));

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Indigo Welcome Banner */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-violet-900 rounded-2xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 bottom-0 opacity-10 translate-x-8 translate-y-8">
          <GraduationCap className="w-64 h-64 text-white" />
        </div>
        <div className="relative z-10 max-w-2xl space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider bg-white/10 text-indigo-200 px-3 py-1 rounded-full border border-white/10">
            Espace Élève •{' '}
            {studentRecord
              ? `${studentRecord.classLevel} (${studentRecord.stream})`
              : currentUser.classLevel || 'Collège / Lycée'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Bonjour, {currentUser.name} !
          </h1>
          <p className="text-xs sm:text-sm text-indigo-200 leading-relaxed">
            Bienvenue sur ton portail de réussite HPG Coach. Consulte tes cours et tes devoirs.
          </p>
        </div>
      </div>

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Séances Suivies</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white">
            {mySessions.length}
          </div>
          <p className="text-[11px] text-slate-400">Cours dispensés</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Score Moyen</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-600">
            {mySessions.length > 0 ? `${avgScore}%` : '—'}
          </div>
          <p className="text-[11px] text-slate-400">Maîtrise globale</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Notions Maîtrisées</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white">
            {assimilatedCount}
          </div>
          <p className="text-[11px] text-slate-400">{reinforceCount} à consolider</p>
        </div>
      </div>

      {/* Score Progression Chart */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="space-y-0.5">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <span>Évolution des Scores de Séances (/100)</span>
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Suivi chronologique de la maîtrise et des notes calculées lors de vos séances pédagogiques.
            </p>
          </div>
        </div>

        <div className="h-64 w-full pt-2">
          {chartData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-slate-400 text-xs">
              Aucune donnée de score disponible pour l'instant.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.6} />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} stroke="#94a3b8" />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="#4f46e5"
                  strokeWidth={3}
                  dot={{ r: 5, fill: '#4f46e5', strokeWidth: 2, stroke: '#ffffff' }}
                  activeDot={{ r: 7, fill: '#6366f1' }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Bottom 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Derniers Cours & Séances Dispensées
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('courses')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 cursor-pointer"
            >
              Voir tout
            </button>
          </div>
          <div className="space-y-3">
            {mySessions.length === 0 ? (
              <div className="p-6 text-center text-slate-400 text-xs">
                Aucune séance enregistrée pour le moment. Ton enseignant ajoutera tes cours au fur et à mesure.
              </div>
            ) : (
              mySessions.slice(0, 4).map((s) => (
                <div
                  key={s.id}
                  className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 flex items-center justify-between text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {s.chapter}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-medium">
                        {s.notion}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {s.appreciation || s.objective}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-mono font-bold text-emerald-600">
                      {s.rating.calculatedScore}/100
                    </span>
                    <span className="text-[10px] text-slate-400 block">{s.date}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Fiches & Devoirs ({myResources.length + myEvals.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('assignments')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
            >
              Ouvrir
            </button>
          </div>
          <div className="space-y-2.5">
            {myResources.slice(0, 3).map((r) => (
              <div
                key={r.id}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-4 h-4 text-rose-500 shrink-0" />
                  <span className="text-xs font-bold truncate">{r.title}</span>
                </div>
                <a
                  href={r.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] font-bold text-indigo-600 hover:underline shrink-0"
                >
                  Lire
                </a>
              </div>
            ))}
            {myResources.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-4">
                Aucune fiche PDF disponible pour votre classe.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
