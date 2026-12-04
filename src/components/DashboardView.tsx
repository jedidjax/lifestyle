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

  // Compute genuine 7-day rolling activity data from real records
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
      badgeCls: string;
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
        badgeCls: 'bg-emerald-100 text-emerald-800',
        title: `${log.subject} — ${log.chapterOrNotion}`,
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
        badgeCls: 'bg-amber-100 text-amber-800',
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
        badgeCls: 'bg-violet-100 text-violet-800',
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
        badgeCls: 'bg-indigo-100 text-indigo-800',
        title: `${ses.chapter} (${subName}) • ${ses.rating.calculatedScore}/100`,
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

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="w-1.5 h-8 bg-[#20B58E] rounded-full shrink-0" />
          <div>
            <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <span>Bonjour, {currentUser.firstName || currentUser.name}</span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isAdmin
                ? "Bienvenue sur votre espace d'administration SYNAPSE COACH"
                : `Espace Enseignant • ${currentUser.subject || 'Suivi Pédagogique'}`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isAdmin && (
            <button
              type="button"
              onClick={onOpenNewStudent}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Élève</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenNewSession}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#159957] hover:bg-[#117E47] text-white transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nouvelle Séance</span>
          </button>
          <button
            type="button"
            onClick={onOpenUploadPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/60 transition-colors cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>PDF</span>
          </button>
        </div>
      </div>

      {/* Pending Account Requests Alert Banner for Admins */}
      {isAdmin && pendingRequests.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-3xl p-4 sm:p-5 space-y-4 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                <UserPlus className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-amber-950 dark:text-amber-100">
                  {pendingRequests.length} demande{pendingRequests.length > 1 ? 's' : ''} de création de compte en attente
                </h2>
                <p className="text-xs text-amber-800 dark:text-amber-300">
                  Des élèves ou enseignants attendent votre validation administrative pour activer leur compte SYNAPSE COACH.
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
                className="bg-white dark:bg-slate-900 rounded-2xl border border-amber-200/80 dark:border-amber-800/60 px-3.5 py-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {req.name}{' '}
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 ml-1">
                      {req.role === 'teacher' ? 'Enseignant' : 'Élève'}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {req.email} {req.classLevel ? `• ${req.classLevel}` : req.subject ? `• ${req.subject}` : ''}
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
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shrink-0 cursor-pointer disabled:opacity-50"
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
          className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-3 cursor-pointer hover:border-[#20B58E]/50 transition-all"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-[#20B58E] flex items-center justify-center font-bold">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              {students.length}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Élèves inscrits</p>
          </div>
        </div>

        <div
          onClick={() => isAdmin && onNavigateTab('teachers')}
          className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-3 cursor-pointer hover:border-[#20B58E]/50 transition-all"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-[#20B58E] flex items-center justify-center font-bold">
              <GraduationCap className="w-5 h-5" />
            </div>
            {isAdmin && pendingRequests.length > 0 && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                +{pendingRequests.length} en attente
              </span>
            )}
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              {teachers.length}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Enseignants</p>
          </div>
        </div>

        <div
          onClick={() => onNavigateTab('sessions')}
          className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-3 cursor-pointer hover:border-[#20B58E]/50 transition-all"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-[#20B58E] flex items-center justify-center font-bold">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              {sessions.length + scheduledSessions.length}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Séances & programmations
            </p>
          </div>
        </div>

        <div
          onClick={() => isAdmin ? onNavigateTab('activities') : onNavigateTab('students')}
          className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-3 cursor-pointer hover:border-[#20B58E]/50 transition-all"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-[#20B58E] flex items-center justify-center font-bold">
              <BarChart3 className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              {totalStudentActivities}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Activités élèves suivies
            </p>
          </div>
        </div>
      </div>

      {/* Activité récente Chart */}
      <div className="w-full">
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-[#20B58E]" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Activité des 7 derniers jours
              </h2>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                <span className="w-2.5 h-2.5 rounded-full bg-[#111C30] dark:bg-emerald-500 inline-block" />
                <span>Total activités</span>
              </div>
              <div className="flex items-center gap-1.5 font-semibold text-slate-500">
                <span className="w-2.5 h-2.5 rounded-full bg-[#20B58E] inline-block" />
                <span>Cours & devoirs élèves</span>
              </div>
            </div>
          </div>

          <div className="h-64 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.5} />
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
                  stroke="#20B58E"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#20B58E' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Students & Latest Student Activities Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Students list quick view */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-[#20B58E]" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Élèves & Suivi rapide ({students.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('students')}
              className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
            >
              Tous les élèves →
            </button>
          </div>

          {students.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              Aucun élève inscrit pour le moment.
            </p>
          ) : (
            <div className="space-y-2.5">
              {students.slice(0, 5).map((st) => {
                const sesCount = sessions.filter((s) => matchesStudentRecord(s, st)).length;
                const logCount = schoolLogs.filter((l) => matchesStudentRecord(l, st)).length;
                const subCount = submissions.filter((s) => matchesStudentRecord(s, st)).length;
                return (
                  <div
                    key={st.id}
                    onClick={() => onSelectStudent(st)}
                    className="p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 hover:border-indigo-300 flex items-center justify-between gap-3 cursor-pointer transition-all"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {st.firstName} {st.lastName}{' '}
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 ml-1">
                          {st.classLevel}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-3 mt-1">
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
        </div>

        {/* Latest Student Activities */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Dernières activités des élèves
              </h2>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigateTab('activities')}
                className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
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
            <div className="space-y-2.5">
              {recentActivities.map((act) => (
                <div
                  key={act.id}
                  onClick={() => act.student && onSelectStudent(act.student)}
                  className={`p-3 rounded-2xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 flex items-center justify-between gap-3 ${
                    act.student ? 'hover:border-indigo-300 cursor-pointer' : ''
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${act.badgeCls}`}>
                        {act.badge}
                      </span>
                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {act.studentName}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                      {act.title}
                    </p>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 shrink-0">
                    {act.dateLabel}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
