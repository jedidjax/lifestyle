import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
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
  ScheduledSession,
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
  scheduledSessions?: ScheduledSession[];
  onNavigateTab: (tab: StudentTab) => void;
}

export const StudentDashboardView: React.FC<StudentDashboardViewProps> = ({
  currentUser,
  studentRecord,
  sessions,
  notionStatuses,
  resources,
  evaluations,
  scheduledSessions = [],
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
  const myUpcoming = scheduledSessions.filter(
    (sc) =>
      (sc.studentId === sid || sc.studentUid === currentUser.uid) &&
      sc.status === 'scheduled'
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
      name: `S${idx + 1} · ${s.date}`,
      score: s.rating.calculatedScore,
      chapter: s.chapter,
      notion: s.notion,
    }));

  const levelMeta = studentRecord
    ? `${studentRecord.classLevel} · Filière ${studentRecord.stream}`
    : currentUser.classLevel || 'Collège / Lycée';

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Editorial Student Hero Header */}
      <section className="bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            Espace Élève · {levelMeta}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white text-balance">
            Bonjour, {currentUser.firstName || currentUser.name}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Suivez votre progression, déclarez vos cours vus en classe et entraînez-vous sur vos devoirs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigateTab('scheduling')}
            className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Calendar className="w-4 h-4 text-[#159957]" />
            <span>Déclarer un cours</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('assignments')}
            className="px-4 py-2.5 rounded-xl bg-[#159957] hover:bg-[#117E47] text-white text-xs font-bold inline-flex items-center gap-2 transition-colors shadow-xs cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            <span>Mes devoirs & IA</span>
          </button>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => onNavigateTab('courses')}
          className="bg-white dark:bg-[#0D131C]/95 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors cursor-pointer space-y-2"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold">Séances suivies</span>
            <BookOpen className="w-4 h-4 text-[#159957]" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {mySessions.length}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Cours particuliers effectués</p>
        </div>

        <div
          onClick={() => onNavigateTab('courses')}
          className="bg-white dark:bg-[#0D131C]/95 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors cursor-pointer space-y-2"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold">Moyenne globale</span>
            <TrendingUp className="w-4 h-4 text-[#159957]" />
          </div>
          <div className="text-2xl font-extrabold text-[#159957] dark:text-emerald-400 tabular-nums">
            {mySessions.length > 0 ? `${avgScore}/100` : '—'}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Cotation des séances</p>
        </div>

        <div
          onClick={() => onNavigateTab('courses')}
          className="bg-white dark:bg-[#0D131C]/95 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors cursor-pointer space-y-2"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold">Notions maîtrisées</span>
            <CheckCircle2 className="w-4 h-4 text-[#159957]" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {assimilatedCount}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {reinforceCount} à consolider
          </p>
        </div>

        <div
          onClick={() => onNavigateTab('scheduling')}
          className="bg-white dark:bg-[#0D131C]/95 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors cursor-pointer space-y-2"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold">Séances planifiées</span>
            <Clock className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {myUpcoming.length}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {myEvals.length} devoir(s) disponible(s)
          </p>
        </div>
      </div>

      {/* Upcoming Scheduled Sessions */}
      {myUpcoming.length > 0 && (
        <section className="bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Prochaines séances programmées ({myUpcoming.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('scheduling')}
              className="text-xs font-semibold text-[#159957] dark:text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Voir le planning</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {myUpcoming.slice(0, 4).map((sc) => (
              <div
                key={sc.id}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 flex items-start justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {sc.subject} · {sc.notion}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {sc.keyPoints}
                  </p>
                </div>
                <div className="text-right text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold shrink-0">
                  <div>{sc.sessionDate}</div>
                  <div className="text-[11px] text-slate-500">{sc.sessionTime}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Score Progression Chart */}
      <section className="bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Évolution des scores de séances (/100)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Suivi chronologique de votre maîtrise au fil des séances.
            </p>
          </div>
        </div>

        <div className="h-64 w-full pt-2">
          {chartData.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs gap-2">
              <TrendingUp className="w-6 h-6 text-slate-300 dark:text-slate-600" />
              <span>Aucune donnée de score disponible pour l&apos;instant.</span>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} stroke="#94a3b8" />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="score"
                  name="Score"
                  stroke="#159957"
                  strokeWidth={3}
                  dot={{ r: 5, fill: '#159957', strokeWidth: 2, stroke: '#ffffff' }}
                  activeDot={{ r: 7, fill: '#117E47' }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* Bottom 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Derniers cours & séances dispensées
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('courses')}
              className="text-xs font-semibold text-[#159957] dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Voir tout
            </button>
          </div>

          {mySessions.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              Aucune séance enregistrée pour le moment. Votre enseignant ajoutera vos comptes-rendus ici.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {mySessions.slice(0, 5).map((s) => (
                <div
                  key={s.id}
                  className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4 text-xs"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {s.chapter}
                      </span>
                      <span className="text-slate-400" aria-hidden="true">·</span>
                      <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                        {s.notion}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                      {s.appreciation || s.objective}
                    </p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <span className="text-xs font-mono font-bold text-[#159957] dark:text-emerald-400">
                      {s.rating.calculatedScore}/100
                    </span>
                    <span className="text-[11px] text-slate-400 block">{s.date}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Fiches & Devoirs ({myResources.length + myEvals.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('assignments')}
              className="text-xs font-semibold text-[#159957] dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Ouvrir
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {myResources.slice(0, 4).map((r) => (
              <div
                key={r.id}
                className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="w-4 h-4 text-rose-500 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {r.title}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">{r.chapter}</div>
                  </div>
                </div>
                <a
                  href={r.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-bold text-[#159957] dark:text-emerald-400 hover:underline shrink-0"
                >
                  Lire
                </a>
              </div>
            ))}
            {myResources.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-6">
                Aucune fiche PDF disponible pour votre classe.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
