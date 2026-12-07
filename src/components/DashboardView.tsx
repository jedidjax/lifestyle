import React, { useMemo } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Calendar,
  ChevronRight,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Plus,
  UserPlus,
  Users,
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
import { useAuth } from '../context/AuthContext';
import { SUBJECTS } from '../data/curriculum';
import {
  AssignmentSubmission,
  Evaluation,
  NotionStatus,
  Objective,
  PedagogicalSession,
  PdfResource,
  ScheduledSession,
  SchoolLog,
  StudentRecord,
  UserProfile,
} from '../types';
import {
  formatActivityDateTime,
  matchesStudentRecord,
  toTimestampMs,
} from '../utils/activityHelpers';
import { AdminTeacherTab } from './AppShell';

interface DashboardViewProps {
  students: StudentRecord[];
  sessions: PedagogicalSession[];
  objectives: Objective[];
  notionStatuses: NotionStatus[];
  resources: PdfResource[];
  evaluations: Evaluation[];
  teachers: UserProfile[];
  schoolLogs?: SchoolLog[];
  scheduledSessions?: ScheduledSession[];
  submissions?: AssignmentSubmission[];
  onNavigateTab: (tab: AdminTeacherTab) => void;
  onSelectStudent: (student: StudentRecord) => void;
  onOpenNewSession: () => void;
  onOpenNewStudent: () => void;
  onOpenUploadPdf: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  students,
  sessions,
  evaluations,
  teachers,
  schoolLogs = [],
  scheduledSessions = [],
  submissions = [],
  onNavigateTab,
  onSelectStudent,
  onOpenNewSession,
  onOpenNewStudent,
  onOpenUploadPdf,
}) => {
  const { currentUser, isAdmin, accountRequests, approveAccountRequest } = useAuth();
  const [approvingUid, setApprovingUid] = React.useState<string | null>(null);

  const pendingRequests = accountRequests.filter((r) => r.status === 'pending');

  const chartData = useMemo(() => {
    const days: { key: string; name: string; activites: number; devoirsCours: number }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const label = d.toLocaleDateString('fr-FR', { weekday: 'short' });
      days.push({
        key: iso,
        name: label.charAt(0).toUpperCase() + label.slice(1, 3),
        activites: 0,
        devoirsCours: 0,
      });
    }

    const toIsoDay = (val: unknown, fallback?: string): string | null => {
      if (fallback && /^\d{4}-\d{2}-\d{2}/.test(fallback)) {
        return fallback.slice(0, 10);
      }
      const ms = toTimestampMs(val, fallback);
      if (!ms) return null;
      const dt = new Date(ms);
      return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
        dt.getDate()
      ).padStart(2, '0')}`;
    };

    sessions.forEach((s) => {
      const day = toIsoDay(s.createdAt, s.date);
      const slot = days.find((d) => d.key === day);
      if (slot) slot.activites += 1;
    });

    scheduledSessions.forEach((sc) => {
      const day = toIsoDay(sc.createdAt, sc.sessionDate);
      const slot = days.find((d) => d.key === day);
      if (slot) slot.activites += 1;
    });

    schoolLogs.forEach((log) => {
      const day = toIsoDay(log.createdAt, log.courseDate);
      const slot = days.find((d) => d.key === day);
      if (slot) {
        slot.activites += 1;
        slot.devoirsCours += 1;
      }
    });

    submissions.forEach((sub) => {
      const day = toIsoDay(sub.createdAt, sub.submittedAt);
      const slot = days.find((d) => d.key === day);
      if (slot) {
        slot.activites += 1;
        slot.devoirsCours += 1;
      }
    });

    evaluations.forEach((ev) => {
      const day = toIsoDay(ev.createdAt);
      const slot = days.find((d) => d.key === day);
      if (slot) slot.devoirsCours += 1;
    });

    return days;
  }, [sessions, scheduledSessions, schoolLogs, submissions, evaluations]);

  const recentActivities = useMemo(() => {
    const items: {
      id: string;
      badge: string;
      toneCls: string;
      title: string;
      studentName: string;
      student?: StudentRecord;
      dateLabel: string;
      sortMs: number;
    }[] = [];

    schoolLogs.forEach((log) => {
      const st = students.find((s) => matchesStudentRecord(log, s));
      items.push({
        id: `log-${log.id}`,
        badge: 'Cours école',
        toneCls: 'text-emerald-700 dark:text-emerald-400',
        title: `${log.subject} · ${log.chapterOrNotion}`,
        studentName: st ? `${st.firstName} ${st.lastName}` : log.studentName,
        student: st,
        dateLabel: formatActivityDateTime(log.createdAt, log.courseDate),
        sortMs: toTimestampMs(log.createdAt, log.courseDate),
      });
    });

    submissions.forEach((sub) => {
      const st = students.find((s) => matchesStudentRecord(sub, s));
      const ev = evaluations.find((e) => e.id === sub.evaluationId);
      items.push({
        id: `sub-${sub.id}`,
        badge: 'Devoir rendu',
        toneCls: 'text-amber-700 dark:text-amber-400',
        title: ev ? ev.title : 'Correction soumise',
        studentName: st ? `${st.firstName} ${st.lastName}` : 'Élève',
        student: st,
        dateLabel: formatActivityDateTime(sub.createdAt, sub.submittedAt),
        sortMs: toTimestampMs(sub.createdAt, sub.submittedAt),
      });
    });

    evaluations.forEach((ev) => {
      const st = students.find((s) => matchesStudentRecord(ev, s));
      items.push({
        id: `ev-${ev.id}`,
        badge: 'Évaluation',
        toneCls: 'text-sky-700 dark:text-sky-400',
        title: `${ev.title} (${ev.subject})`,
        studentName: st ? `${st.firstName} ${st.lastName}` : ev.studentName || 'Élève',
        student: st,
        dateLabel: formatActivityDateTime(ev.createdAt),
        sortMs: toTimestampMs(ev.createdAt),
      });
    });

    sessions.forEach((ses) => {
      const st = students.find((s) => matchesStudentRecord(ses, s));
      const subName = SUBJECTS.find((s) => s.id === ses.subjectId)?.name || ses.subjectId;
      items.push({
        id: `ses-${ses.id}`,
        badge: 'Séance cotée',
        toneCls: 'text-[#159957] dark:text-emerald-400',
        title: `${ses.chapter} (${subName}) · ${ses.rating.calculatedScore}/100`,
        studentName: st ? `${st.firstName} ${st.lastName}` : 'Élève',
        student: st,
        dateLabel: formatActivityDateTime(ses.createdAt, ses.date),
        sortMs: toTimestampMs(ses.createdAt, ses.date),
      });
    });

    return items.sort((a, b) => b.sortMs - a.sortMs).slice(0, 6);
  }, [schoolLogs, submissions, evaluations, sessions, students]);

  if (!currentUser) return null;

  const totalStudentActivities =
    sessions.length + schoolLogs.length + evaluations.length + submissions.length;

  const avgTeacherScore =
    sessions.length > 0
      ? Math.round(sessions.reduce((acc, s) => acc + s.rating.calculatedScore, 0) / sessions.length)
      : 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Banner */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 bg-white dark:bg-[#0D131C]/95 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800">
        <div className="space-y-1">
          <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {isAdmin
              ? 'Direction · Vue globale'
              : `Espace Enseignant · ${currentUser.subject || 'Suivi pédagogique'}`}
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance">
            Bonjour, {currentUser.firstName || currentUser.name}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {isAdmin
              ? 'Supervisez les enseignants, les demandes de comptes et l’ensemble des activités élèves.'
              : 'Planifiez vos séances, suivez les notions déclarées à l’école et partagez vos fiches PDF.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!isAdmin && (
            <button
              type="button"
              onClick={onOpenNewStudent}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 text-[#159957]" />
              <span>Nouvel élève</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenNewSession}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#159957] hover:bg-[#117E47] text-white transition-colors shadow-xs cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nouvelle séance</span>
          </button>
          {!isAdmin && (
            <button
              type="button"
              onClick={() => onNavigateTab('scheduling')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Calendar className="w-3.5 h-3.5 text-[#159957]" />
              <span>Programmer</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenUploadPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5 text-rose-500" />
            <span>PDF</span>
          </button>
        </div>
      </section>

      {/* Pending Account Requests Alert Banner for Admins */}
      {isAdmin && pendingRequests.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                <UserPlus className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-amber-950 dark:text-amber-100">
                  {pendingRequests.length} demande{pendingRequests.length > 1 ? 's' : ''} de création de compte en attente
                </h2>
                <p className="text-xs text-amber-800 dark:text-amber-300">
                  Des élèves ou enseignants attendent votre validation administrative pour activer leur compte.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('teachers')}
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-xs transition-colors shrink-0 cursor-pointer"
            >
              Examiner et valider →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {pendingRequests.slice(0, 4).map((req) => (
              <div
                key={req.uid}
                className="bg-white dark:bg-slate-900 rounded-xl border border-amber-200/80 dark:border-amber-800/60 px-3.5 py-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {req.name}{' '}
                    <span className="text-slate-400 font-normal">·</span>{' '}
                    <span className="font-semibold text-amber-700 dark:text-amber-300">
                      {req.role === 'teacher' ? 'Enseignant' : 'Élève'}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {req.email}{' '}
                    {req.classLevel ? `· ${req.classLevel}` : req.subject ? `· ${req.subject}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={approvingUid === req.uid}
                  onClick={async () => {
                    setApprovingUid(req.uid);
                    try {
                      await approveAccountRequest(req.uid);
                    } finally {
                      setApprovingUid(null);
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#159957] hover:bg-[#117E47] text-white text-[11px] font-bold shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {approvingUid === req.uid ? '...' : 'Valider'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => onNavigateTab('students')}
          className="bg-white dark:bg-[#0D131C]/95 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2 cursor-pointer hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold">
              {isAdmin ? 'Élèves inscrits' : 'Mes élèves'}
            </span>
            <Users className="w-4 h-4 text-[#159957]" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {students.length}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Dossiers suivis</p>
        </div>

        {isAdmin ? (
          <div
            onClick={() => onNavigateTab('teachers')}
            className="bg-white dark:bg-[#0D131C]/95 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2 cursor-pointer hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors"
          >
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-xs font-semibold">Enseignants</span>
              <GraduationCap className="w-4 h-4 text-[#159957]" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              {teachers.length}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {pendingRequests.length > 0
                ? `${pendingRequests.length} demande(s) en attente`
                : 'Équipe pédagogique'}
            </p>
          </div>
        ) : (
          <div
            onClick={() => onNavigateTab('sessions')}
            className="bg-white dark:bg-[#0D131C]/95 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2 cursor-pointer hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors"
          >
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-xs font-semibold">Moyenne séances</span>
              <GraduationCap className="w-4 h-4 text-[#159957]" />
            </div>
            <div className="text-2xl font-extrabold text-[#159957] dark:text-emerald-400 tabular-nums">
              {sessions.length > 0 ? `${avgTeacherScore}/100` : '—'}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Score moyen des élèves</p>
          </div>
        )}

        <div
          onClick={() => onNavigateTab('sessions')}
          className="bg-white dark:bg-[#0D131C]/95 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2 cursor-pointer hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold">Séances & planning</span>
            <Calendar className="w-4 h-4 text-[#159957]" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {sessions.length + scheduledSessions.length}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {scheduledSessions.length} programmée(s)
          </p>
        </div>

        <div
          onClick={() => onNavigateTab(isAdmin ? 'activities' : 'scheduling')}
          className="bg-white dark:bg-[#0D131C]/95 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-2 cursor-pointer hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold">Activités élèves</span>
            <BarChart3 className="w-4 h-4 text-[#159957]" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {totalStudentActivities}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {schoolLogs.length} cours · {submissions.length} rendu(s)
          </p>
        </div>
      </div>

      {/* Activité récente Chart */}
      <section className="bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#159957]" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Activité des 7 derniers jours
            </h2>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-[#111C30] dark:bg-sky-400 inline-block" />
              Total activités
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500 dark:text-slate-400">
              <span className="w-2.5 h-2.5 rounded-full bg-[#159957] inline-block" />
              Cours & devoirs élèves
            </span>
          </div>
        </div>

        <div className="h-64 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#94a3b8" />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="activites"
                name="Activités totales"
                stroke="#111C30"
                strokeWidth={3}
                dot={{ r: 4, fill: '#111C30' }}
                activeDot={{ r: 6 }}
              />
              <Line
                type="monotone"
                dataKey="devoirsCours"
                name="Cours école & devoirs"
                stroke="#159957"
                strokeWidth={3}
                dot={{ r: 4, fill: '#159957' }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Students & Latest Student Activities Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-[#159957]" />
              <span>Élèves & suivi rapide ({students.length})</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('students')}
              className="text-xs font-bold text-[#159957] dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Tous les élèves →
            </button>
          </div>

          {students.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              Aucun élève inscrit pour le moment.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {students.slice(0, 5).map((st) => {
                const sesCount = sessions.filter((s) => matchesStudentRecord(s, st)).length;
                const logCount = schoolLogs.filter((l) => matchesStudentRecord(l, st)).length;
                const subCount = submissions.filter((s) => matchesStudentRecord(s, st)).length;
                return (
                  <div
                    key={st.id}
                    onClick={() => onSelectStudent(st)}
                    className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/40 rounded-lg px-2 -mx-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {st.firstName} {st.lastName}{' '}
                        <span className="text-slate-400 font-normal">·</span>{' '}
                        <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                          {st.classLevel}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-3 mt-1 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> {sesCount} séance(s)
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <BookOpen className="w-3 h-3" /> {logCount} cours
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <ClipboardCheck className="w-3 h-3" /> {subCount} rendu(s)
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#159957]" />
              <span>Dernières activités des élèves</span>
            </h2>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigateTab('activities')}
                className="text-xs font-bold text-[#159957] dark:text-emerald-400 hover:underline cursor-pointer"
              >
                Journal complet →
              </button>
            )}
          </div>

          {recentActivities.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              Aucune activité récente enregistrée par les élèves.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentActivities.map((act) => (
                <div
                  key={act.id}
                  onClick={() => act.student && onSelectStudent(act.student)}
                  className={`py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 rounded-lg px-2 -mx-2 transition-colors ${
                    act.student
                      ? 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40 cursor-pointer'
                      : ''
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5 text-xs flex-wrap">
                      <span className={`font-bold ${act.toneCls}`}>{act.badge}</span>
                      <span className="text-slate-400" aria-hidden="true">·</span>
                      <span className="font-bold text-slate-900 dark:text-white truncate">
                        {act.studentName}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                      {act.title}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                    {act.dateLabel}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
