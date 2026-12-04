import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Eye,
  FileText,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  RotateCcw,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react';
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
  formatActivityDate,
  formatActivityDateTime,
  matchesStudentRecord,
  toTimestampMs,
} from '../utils/activityHelpers';
import { D3ComprehensionChart } from './D3ComprehensionChart';
import { MathContent } from './MathContent';

interface StudentDetailViewProps {
  student: StudentRecord;
  teacher?: UserProfile;
  studentUser?: UserProfile;
  sessions: PedagogicalSession[];
  objectives: Objective[];
  notionStatuses: NotionStatus[];
  resources: PdfResource[];
  schoolLogs?: SchoolLog[];
  scheduledSessions?: ScheduledSession[];
  evaluations?: Evaluation[];
  submissions?: AssignmentSubmission[];
  onBack: () => void;
  onOpenNewSession: () => void;
  onOpenNewObjective: () => void;
  onOpenUploadPdf: () => void;
  onUpdateNotionStatus: (notion: NotionStatus, status: NotionStatus['status']) => Promise<void>;
  onAddCustomNotion: (subject: string, chapter: string, notion: string) => Promise<void>;
  onUpdateObjectiveStatus: (objective: Objective, status: Objective['status']) => Promise<void>;
  onReviewSubmission?: (
    submission: AssignmentSubmission,
    status: 'validated' | 'needs_revision',
    feedback: string
  ) => Promise<void>;
  onUpdateScheduledStatus?: (id: string, status: ScheduledSession['status']) => Promise<void>;
  onDeleteScheduledSession?: (id: string) => Promise<void>;
}

type DetailTab =
  | 'activities'
  | 'school_logs'
  | 'sessions'
  | 'evaluations'
  | 'notions'
  | 'objectives'
  | 'resources'
  | 'evolution';

const ACCOUNT_STATUS_LABELS: Record<string, { label: string; classes: string }> = {
  approved: {
    label: 'Compte actif',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  pending: {
    label: 'En attente de validation',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  rejected: {
    label: 'Refusé',
    classes: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  suspended: {
    label: 'Suspendu',
    classes: 'bg-orange-50 text-orange-800 border-orange-200',
  },
  disabled: {
    label: 'Désactivé',
    classes: 'bg-slate-100 text-slate-700 border-slate-300',
  },
};

export const StudentDetailView: React.FC<StudentDetailViewProps> = ({
  student,
  teacher,
  studentUser,
  sessions,
  objectives,
  notionStatuses,
  resources,
  schoolLogs = [],
  scheduledSessions = [],
  evaluations = [],
  submissions = [],
  onBack,
  onOpenNewSession,
  onOpenNewObjective,
  onOpenUploadPdf,
  onUpdateNotionStatus,
  onAddCustomNotion,
  onUpdateObjectiveStatus,
  onReviewSubmission,
  onUpdateScheduledStatus,
  onDeleteScheduledSession,
}) => {
  const [activeTab, setActiveTab] = useState<DetailTab>('activities');
  const [activityFilter, setActivityFilter] = useState<
    'all' | 'school_log' | 'session' | 'scheduled' | 'evaluation' | 'submission' | 'other'
  >('all');
  const [showAddNotion, setShowAddNotion] = useState(false);
  const [customSubject, setCustomSubject] = useState(student.subjects?.[0] || 'Mathématiques');
  const [customChapter, setCustomChapter] = useState('');
  const [customNotion, setCustomNotion] = useState('');

  // Evaluation expansion & submission review state
  const [expandedEvalId, setExpandedEvalId] = useState<string | null>(null);
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<string, string>>({});
  const [reviewingSubId, setReviewingSubId] = useState<string | null>(null);
  const [reviewMessage, setReviewMessage] = useState<string | null>(null);

  const studentSessions = useMemo(
    () =>
      sessions
        .filter((s) => matchesStudentRecord(s, student))
        .sort((a, b) => toTimestampMs(b.createdAt, b.date) - toTimestampMs(a.createdAt, a.date)),
    [sessions, student]
  );

  const studentNotions = useMemo(
    () => notionStatuses.filter((n) => matchesStudentRecord(n, student)),
    [notionStatuses, student]
  );

  const studentObjectives = useMemo(
    () => objectives.filter((o) => matchesStudentRecord(o, student)),
    [objectives, student]
  );

  const studentResources = useMemo(
    () =>
      resources.filter(
        (r) =>
          matchesStudentRecord(r, student) ||
          (!r.studentId && !r.studentUid && (!r.classLevel || r.classLevel === student.classLevel))
      ),
    [resources, student]
  );

  const studentSchoolLogs = useMemo(
    () =>
      schoolLogs
        .filter((l) => matchesStudentRecord(l, student))
        .sort(
          (a, b) =>
            toTimestampMs(b.createdAt, b.courseDate) - toTimestampMs(a.createdAt, a.courseDate)
        ),
    [schoolLogs, student]
  );

  const studentScheduled = useMemo(
    () =>
      scheduledSessions
        .filter((sc) => matchesStudentRecord(sc, student))
        .sort(
          (a, b) =>
            toTimestampMs(b.createdAt, b.sessionDate) - toTimestampMs(a.createdAt, a.sessionDate)
        ),
    [scheduledSessions, student]
  );

  const studentEvaluations = useMemo(
    () =>
      evaluations
        .filter((ev) => matchesStudentRecord(ev, student))
        .sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt)),
    [evaluations, student]
  );

  const studentSubmissions = useMemo(
    () =>
      submissions
        .filter((sub) => matchesStudentRecord(sub, student))
        .sort(
          (a, b) =>
            toTimestampMs(b.createdAt, b.submittedAt) - toTimestampMs(a.createdAt, a.submittedAt)
        ),
    [submissions, student]
  );

  type StudentTimelineItem = {
    id: string;
    category: 'school_log' | 'session' | 'scheduled' | 'evaluation' | 'submission' | 'other';
    badgeLabel: string;
    badgeClass: string;
    title: string;
    detail: string;
    dateLabel: string;
    sortMs: number;
    targetTab: DetailTab;
  };

  const timelineItems = useMemo<StudentTimelineItem[]>(() => {
    const items: StudentTimelineItem[] = [];

    studentSessions.forEach((ses) => {
      const subName = SUBJECTS.find((s) => s.id === ses.subjectId)?.name || ses.subjectId;
      items.push({
        id: `ses-${ses.id}`,
        category: 'session',
        badgeLabel: 'Séance cotée',
        badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
        title: `${ses.chapter} — ${ses.notion} (${subName})`,
        detail: `Cotation : ${ses.rating.calculatedScore}/100 • Durée : ${ses.durationMinutes} min • Objectif : ${ses.objective}`,
        dateLabel: formatActivityDate(ses.createdAt, ses.date),
        sortMs: toTimestampMs(ses.createdAt, ses.date),
        targetTab: 'sessions',
      });
    });

    studentSchoolLogs.forEach((log) => {
      const levelLabel =
        log.comprehensionLevel === 'bien_compris'
          ? 'Bien compris'
          : log.comprehensionLevel === 'a_approfondir'
          ? 'À approfondir'
          : 'En difficulté';
      items.push({
        id: `log-${log.id}`,
        category: 'school_log',
        badgeLabel: 'Cours à l’école',
        badgeClass:
          log.comprehensionLevel === 'en_difficulte'
            ? 'bg-rose-100 text-rose-800 border-rose-200'
            : log.comprehensionLevel === 'a_approfondir'
            ? 'bg-amber-100 text-amber-800 border-amber-200'
            : 'bg-emerald-100 text-emerald-800 border-emerald-200',
        title: `${log.subject} : ${log.chapterOrNotion}`,
        detail: `Déclaré par l'élève le ${formatActivityDate(undefined, log.courseDate)} • Niveau : ${levelLabel}`,
        dateLabel: formatActivityDateTime(log.createdAt, log.courseDate),
        sortMs: toTimestampMs(log.createdAt, log.courseDate),
        targetTab: 'school_logs',
      });
    });

    studentScheduled.forEach((sc) => {
      const stLabel =
        sc.status === 'completed'
          ? 'Effectuée'
          : sc.status === 'cancelled'
          ? 'Annulée'
          : 'Programmée';
      items.push({
        id: `sched-${sc.id}`,
        category: 'scheduled',
        badgeLabel: 'Séance programmée',
        badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
        title: `${sc.subject} : ${sc.notion}`,
        detail: `Prévue le ${sc.sessionDate} à ${sc.sessionTime} (${stLabel}) • Points clés : ${sc.keyPoints}`,
        dateLabel: formatActivityDateTime(sc.createdAt, sc.sessionDate),
        sortMs: toTimestampMs(sc.createdAt, sc.sessionDate),
        targetTab: 'sessions',
      });
    });

    studentEvaluations.forEach((ev) => {
      const sub = studentSubmissions.find((s) => s.evaluationId === ev.id);
      items.push({
        id: `eval-${ev.id}`,
        category: 'evaluation',
        badgeLabel: 'Évaluation / Devoir',
        badgeClass: 'bg-violet-100 text-violet-800 border-violet-200',
        title: `${ev.title} (${ev.subject})`,
        detail: `${ev.exercises.length} exercice(s) • Barème /${ev.totalScore} pts • ${
          sub
            ? sub.status === 'validated'
              ? 'Correction validée'
              : sub.status === 'needs_revision'
              ? 'Révision demandée'
              : 'Devoir rendu (en attente)'
            : 'Pas encore rendu'
        }`,
        dateLabel: formatActivityDateTime(ev.createdAt),
        sortMs: toTimestampMs(ev.createdAt),
        targetTab: 'evaluations',
      });
    });

    studentSubmissions.forEach((sub) => {
      const ev = studentEvaluations.find((e) => e.id === sub.evaluationId);
      const stLabel =
        sub.status === 'validated'
          ? 'Validé'
          : sub.status === 'needs_revision'
          ? 'À corriger'
          : 'En attente de validation';
      items.push({
        id: `sub-${sub.id}`,
        category: 'submission',
        badgeLabel: 'Travail rendu',
        badgeClass:
          sub.status === 'validated'
            ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
            : sub.status === 'needs_revision'
            ? 'bg-rose-100 text-rose-800 border-rose-200'
            : 'bg-amber-100 text-amber-800 border-amber-200',
        title: ev ? `Correction rendue : ${ev.title}` : 'Correction / Devoir rendu',
        detail: `Statut : ${stLabel}${sub.fileName ? ` • Pièce jointe : ${sub.fileName}` : ''}${
          sub.comment ? ` • « ${sub.comment} »` : ''
        }`,
        dateLabel: formatActivityDateTime(sub.createdAt, sub.submittedAt),
        sortMs: toTimestampMs(sub.createdAt, sub.submittedAt),
        targetTab: 'evaluations',
      });
    });

    studentObjectives.forEach((obj) => {
      items.push({
        id: `obj-${obj.id}`,
        category: 'other',
        badgeLabel: 'Objectif',
        badgeClass: 'bg-teal-100 text-teal-800 border-teal-200',
        title: obj.title,
        detail: `Progression : ${obj.progressPercent}% (${
          obj.status === 'achieved'
            ? 'Atteint'
            : obj.status === 'delayed'
            ? 'En retard'
            : 'En cours'
        })`,
        dateLabel: formatActivityDateTime(obj.createdAt, obj.targetDate),
        sortMs: toTimestampMs(obj.createdAt, obj.targetDate),
        targetTab: 'objectives',
      });
    });

    resources
      .filter((r) => matchesStudentRecord(r, student))
      .forEach((res) => {
        items.push({
          id: `res-${res.id}`,
          category: 'other',
          badgeLabel: res.isHomework ? 'Devoir PDF' : 'Ressource PDF',
          badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
          title: `${res.title} (${res.chapter})`,
          detail: `Fichier : ${res.fileName}`,
          dateLabel: formatActivityDateTime(res.uploadedAt),
          sortMs: toTimestampMs(res.uploadedAt),
          targetTab: 'resources',
        });
      });

    return items.sort((a, b) => b.sortMs - a.sortMs);
  }, [
    studentSessions,
    studentSchoolLogs,
    studentScheduled,
    studentEvaluations,
    studentSubmissions,
    studentObjectives,
    resources,
    student,
  ]);

  const filteredTimeline = timelineItems.filter(
    (item) => activityFilter === 'all' || item.category === activityFilter
  );

  const avgScore =
    studentSessions.length > 0
      ? Math.round(
          studentSessions.reduce((acc, s) => acc + s.rating.calculatedScore, 0) /
            studentSessions.length
        )
      : null;

  const assimilatedCount = studentNotions.filter((n) => n.status === 'assimilated').length;
  const assimilationRate =
    studentNotions.length > 0
      ? Math.round((assimilatedCount / studentNotions.length) * 100)
      : 0;

  const handleAddNotionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customNotion.trim()) return;
    await onAddCustomNotion(
      customSubject,
      customChapter.trim() || 'Programme général',
      customNotion.trim()
    );
    setCustomChapter('');
    setCustomNotion('');
    setShowAddNotion(false);
  };

  const handleSubmissionDecision = async (
    sub: AssignmentSubmission,
    status: 'validated' | 'needs_revision'
  ) => {
    if (!onReviewSubmission) return;
    setReviewingSubId(sub.id);
    try {
      const fb = (feedbackDrafts[sub.id] ?? sub.teacherFeedback ?? '').trim();
      await onReviewSubmission(sub, status, fb);
      setReviewMessage(
        status === 'validated'
          ? 'Travail de l’élève validé avec succès !'
          : 'Demande de révision transmise à l’élève.'
      );
      setTimeout(() => setReviewMessage(null), 4000);
    } finally {
      setReviewingSubId(null);
    }
  };

  const accountBadge = studentUser ? ACCOUNT_STATUS_LABELS[studentUser.status] : null;
  const displayEmail = studentUser?.email || student.parentEmail;
  const displayPhone = studentUser?.phone || student.parentPhone;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Retour à la liste des élèves</span>
      </button>

      {/* Header Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-2xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-black text-slate-900 dark:text-white">
                {student.firstName} {student.lastName}
              </h1>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold border border-indigo-100">
                {student.classLevel}
              </span>
              {student.stream !== 'Général' && (
                <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold">
                  Filière {student.stream}
                </span>
              )}
              {accountBadge && (
                <span
                  className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold border ${accountBadge.classes}`}
                >
                  {accountBadge.label}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
              {displayPhone && (
                <span className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {displayPhone}
                </span>
              )}
              {displayEmail && (
                <span className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  {displayEmail}
                </span>
              )}
              {teacher && (
                <span className="text-indigo-700 dark:text-indigo-400 font-medium">
                  Enseignant référent : {teacher.name} ({teacher.subject || 'Général'})
                </span>
              )}
            </div>

            {student.notes && (
              <p className="text-xs text-slate-600 dark:text-slate-400 pt-2 italic">
                Remarques : « {student.notes} »
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start">
            <button
              type="button"
              onClick={onOpenNewSession}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Séance</span>
            </button>
            <button
              type="button"
              onClick={onOpenNewObjective}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
            >
              <Target className="w-3.5 h-3.5" />
              <span>+ Objectif</span>
            </button>
            <button
              type="button"
              onClick={onOpenUploadPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>+ PDF</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
            <span className="text-[11px] text-slate-500 font-medium">Séances totales</span>
            <div className="text-lg font-black text-slate-900 dark:text-white">
              {studentSessions.length}
            </div>
          </div>
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
            <span className="text-[11px] text-slate-500 font-medium">Moy. Cotation</span>
            <div className="text-lg font-black text-indigo-700 dark:text-indigo-400 font-mono">
              {avgScore !== null ? `${avgScore}/100` : '—'}
            </div>
          </div>
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
            <span className="text-[11px] text-slate-500 font-medium">Cours à l'école</span>
            <div className="text-lg font-black text-emerald-700 dark:text-emerald-400">
              {studentSchoolLogs.length}
            </div>
          </div>
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
            <span className="text-[11px] text-slate-500 font-medium">Devoirs / Rendus</span>
            <div className="text-lg font-black text-violet-700 dark:text-violet-400">
              {studentEvaluations.length} / {studentSubmissions.length}
            </div>
          </div>
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
            <span className="text-[11px] text-slate-500 font-medium">Assimilation Notions</span>
            <div className="text-lg font-black text-emerald-600">{assimilationRate}%</div>
          </div>
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
            <span className="text-[11px] text-slate-500 font-medium">Objectifs Actifs</span>
            <div className="text-lg font-black text-slate-900 dark:text-white">
              {studentObjectives.length}
            </div>
          </div>
        </div>
      </div>

      {reviewMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{reviewMessage}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-800 overflow-x-auto">
        <nav className="flex space-x-5 min-w-max">
          {[
            {
              id: 'activities',
              label: `Toutes les activités (${timelineItems.length})`,
              icon: Activity,
            },
            {
              id: 'school_logs',
              label: `Cours à l'école (${studentSchoolLogs.length})`,
              icon: BookOpen,
            },
            {
              id: 'sessions',
              label: `Séances (${studentSessions.length + studentScheduled.length})`,
              icon: Calendar,
            },
            {
              id: 'evaluations',
              label: `Devoirs & Rendus (${studentEvaluations.length})`,
              icon: ClipboardCheck,
            },
            {
              id: 'notions',
              label: `Notions (${studentNotions.length})`,
            },
            {
              id: 'objectives',
              label: `Objectifs (${studentObjectives.length})`,
            },
            {
              id: 'resources',
              label: `PDF (${studentResources.length})`,
            },
            {
              id: 'evolution',
              label: "Évolution",
              icon: TrendingUp,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as DetailTab)}
                className={`pb-3 text-xs font-bold transition-all relative flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'text-indigo-600 border-b-2 border-indigo-600'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {Icon && <Icon className="w-3.5 h-3.5" />}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* TAB 1: Unified All Activities Timeline */}
      {activeTab === 'activities' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Historique complet des activités de {student.firstName}
              </h2>
              <p className="text-xs text-slate-500">
                Vue chronologique regroupant les cours déclarés à l’école, séances, devoirs, travaux rendus, objectifs et PDF.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: `Tout (${timelineItems.length})` },
                {
                  id: 'school_log',
                  label: `Cours école (${timelineItems.filter((i) => i.category === 'school_log').length})`,
                },
                {
                  id: 'session',
                  label: `Séances cotées (${timelineItems.filter((i) => i.category === 'session').length})`,
                },
                {
                  id: 'scheduled',
                  label: `Programmations (${timelineItems.filter((i) => i.category === 'scheduled').length})`,
                },
                {
                  id: 'evaluation',
                  label: `Devoirs (${timelineItems.filter((i) => i.category === 'evaluation').length})`,
                },
                {
                  id: 'submission',
                  label: `Travaux rendus (${timelineItems.filter((i) => i.category === 'submission').length})`,
                },
                {
                  id: 'other',
                  label: `Objectifs & PDF (${timelineItems.filter((i) => i.category === 'other').length})`,
                },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setActivityFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                  activityFilter === f.id
                    ? 'bg-[#159957] text-white shadow-2xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredTimeline.length === 0 ? (
            <div className="p-10 text-center text-slate-400 text-xs space-y-1.5">
              <Activity className="w-7 h-7 mx-auto text-slate-300" />
              <p className="font-semibold text-slate-600 dark:text-slate-300">
                Aucune activité enregistrée dans cette catégorie pour cet élève.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTimeline.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setActiveTab(item.targetTab)}
                  className="p-4 rounded-2xl bg-slate-50/75 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700 hover:border-indigo-300 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${item.badgeClass}`}
                      >
                        {item.badgeLabel}
                      </span>
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{item.detail}</p>
                  </div>
                  <div className="text-right shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-1">
                    <span className="text-[11px] font-mono text-slate-400">{item.dateLabel}</span>
                    <span className="text-[11px] font-bold text-indigo-600 hover:underline">
                      Détails →
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: School Logs declared by student */}
      {activeTab === 'school_logs' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-4">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Cours & Notions déclarés à l'école ({studentSchoolLogs.length})
            </h2>
            <p className="text-xs text-slate-500">
              Suivi des leçons saisies par {student.firstName} dans son espace élève avec son ressenti de compréhension.
            </p>
          </div>

          {studentSchoolLogs.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              Cet élève n’a pas encore déclaré de cours suivi à l’école.
            </div>
          ) : (
            <div className="space-y-3">
              {studentSchoolLogs.map((log) => {
                const badge =
                  log.comprehensionLevel === 'bien_compris'
                    ? {
                        bg: 'bg-emerald-100 text-emerald-800 border-emerald-200',
                        label: 'Bien compris',
                      }
                    : log.comprehensionLevel === 'a_approfondir'
                    ? {
                        bg: 'bg-amber-100 text-amber-800 border-amber-200',
                        label: 'À approfondir',
                      }
                    : {
                        bg: 'bg-rose-100 text-rose-800 border-rose-200',
                        label: 'En difficulté',
                      };
                return (
                  <div
                    key={log.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                          {log.subject}
                        </span>
                        <span className="text-[11px] text-slate-500 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          Cours du {formatActivityDate(undefined, log.courseDate)}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white pt-0.5">
                        {log.chapterOrNotion}
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-extrabold border self-start sm:self-center ${badge.bg}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Sessions & Scheduled Sessions */}
      {activeTab === 'sessions' && (
        <div className="space-y-6">
          {/* Scheduled coaching sessions */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Séances programmées ({studentScheduled.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Rendez-vous pédagogiques planifiés pour cet élève.
                </p>
              </div>
            </div>

            {studentScheduled.length === 0 ? (
              <p className="text-xs text-slate-400 py-3">
                Aucune séance programmée pour cet élève.
              </p>
            ) : (
              <div className="space-y-3">
                {studentScheduled.map((sc) => (
                  <div
                    key={sc.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                          {sc.subject}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            sc.status === 'completed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : sc.status === 'cancelled'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-sky-100 text-sky-800'
                          }`}
                        >
                          {sc.status === 'completed'
                            ? 'Effectuée'
                            : sc.status === 'cancelled'
                            ? 'Annulée'
                            : 'Programmée'}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        {sc.notion}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        {sc.keyPoints}
                      </p>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1.5 pt-0.5">
                        <Clock className="w-3 h-3" />
                        <span>
                          {sc.sessionDate} à {sc.sessionTime}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {onUpdateScheduledStatus && sc.status === 'scheduled' && (
                        <button
                          type="button"
                          onClick={() => onUpdateScheduledStatus(sc.id, 'completed')}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Marquer effectuée</span>
                        </button>
                      )}
                      {onDeleteScheduledSession && (
                        <button
                          type="button"
                          onClick={() => onDeleteScheduledSession(sc.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Supprimer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recorded sessions with ratings */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Historique des Séances & Cotations ({studentSessions.length})
              </h3>
              <button
                type="button"
                onClick={onOpenNewSession}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nouvelle séance</span>
              </button>
            </div>
            {studentSessions.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center text-xs text-slate-400">
                Aucune séance enregistrée pour cet élève.
              </div>
            ) : (
              studentSessions.map((ses) => {
                const subName =
                  SUBJECTS.find((s) => s.id === ses.subjectId)?.name || ses.subjectId;
                return (
                  <div
                    key={ses.id}
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-3"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          {ses.chapter} — {ses.notion}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
                            {subName}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" /> {ses.date} • {ses.durationMinutes} min
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block">Cotation</span>
                        <span className="text-sm font-mono font-bold text-indigo-700 dark:text-indigo-400">
                          {ses.rating.calculatedScore}/100
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      <strong>Objectif :</strong> {ses.objective}
                    </p>
                    {ses.contentWorked && (
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        <strong>Contenu travaillé :</strong> {ses.contentWorked}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2 text-[10px] text-slate-500">
                      <span className="px-2 py-0.5 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700">
                        Compréhension : {ses.rating.understanding}/5
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700">
                        Autonomie : {ses.rating.autonomy}/5
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700">
                        Méthodologie : {ses.rating.methodology}/5
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700">
                        Engagement : {ses.rating.engagement}/5
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700">
                        Progression : {ses.rating.progression}/5
                      </span>
                    </div>
                    {ses.appreciation && (
                      <p className="text-xs text-slate-500 italic">« {ses.appreciation} »</p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 4: Evaluations & Student Submissions */}
      {activeTab === 'evaluations' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-4">
            <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Devoirs, Évaluations IA & Corrections rendues ({studentEvaluations.length})
              </h2>
              <p className="text-xs text-slate-500">
                Consultez les sujets générés ou assignés, visualisez les copies/photos envoyées par l’élève et validez-les avec une appréciation.
              </p>
            </div>

            {studentEvaluations.length === 0 && studentSubmissions.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                Aucune évaluation ni devoir rendu pour cet élève pour le moment.
              </div>
            ) : (
              <div className="space-y-4">
                {studentEvaluations.map((ev) => {
                  const evSubmissions = studentSubmissions.filter((s) => s.evaluationId === ev.id);
                  const latestSub = evSubmissions[0];
                  const isExpanded = expandedEvalId === ev.id;

                  return (
                    <div
                      key={ev.id}
                      className="p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                              {ev.subject} • {ev.classLevel}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                                latestSub?.status === 'validated'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : latestSub?.status === 'needs_revision'
                                  ? 'bg-rose-100 text-rose-800'
                                  : latestSub
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {latestSub?.status === 'validated'
                                ? 'Validé'
                                : latestSub?.status === 'needs_revision'
                                ? 'Révision demandée'
                                : latestSub
                                ? 'Rendu • À corriger'
                                : 'Non rendu'}
                            </span>
                            <span className="text-[11px] font-mono text-slate-400">
                              Barème /{ev.totalScore} pts
                            </span>
                          </div>
                          <h3 className="text-sm font-black text-slate-900 dark:text-white">
                            {ev.title}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            {ev.instructions}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            Créé le {formatActivityDateTime(ev.createdAt)} • {ev.exercises.length} exercice(s)
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setExpandedEvalId(isExpanded ? null : ev.id)}
                          className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-indigo-600 hover:bg-indigo-50 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{isExpanded ? 'Masquer le sujet' : 'Voir les exercices'}</span>
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="space-y-3 pt-3 border-t border-slate-200/80 dark:border-slate-700">
                          {ev.exercises.map((ex, idx) => (
                            <div
                              key={ex.id || idx}
                              className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2"
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                                  Exercice {idx + 1} : {ex.title}
                                </span>
                                <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                                  {ex.points} pts
                                </span>
                              </div>
                              <div className="text-xs text-slate-800 dark:text-slate-200">
                                <MathContent content={ex.statement} />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Submissions attached to this evaluation */}
                      {evSubmissions.length > 0 && (
                        <div className="space-y-3 pt-3 border-t border-slate-200/80 dark:border-slate-700">
                          {evSubmissions.map((sub) => {
                            const draftVal = feedbackDrafts[sub.id] ?? sub.teacherFeedback ?? '';
                            const isImage = sub.fileDataUrl?.startsWith('data:image/');

                            return (
                              <div
                                key={sub.id}
                                className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 space-y-3"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                  <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                    <MessageSquare className="w-3.5 h-3.5 text-indigo-600" />
                                    Travail soumis par l’élève le {sub.submittedAt}
                                  </span>
                                  <span
                                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                                      sub.status === 'validated'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : sub.status === 'needs_revision'
                                        ? 'bg-rose-100 text-rose-800'
                                        : 'bg-amber-100 text-amber-800'
                                    }`}
                                  >
                                    {sub.status === 'validated'
                                      ? 'Validé'
                                      : sub.status === 'needs_revision'
                                      ? 'À corriger'
                                      : 'En attente de correction'}
                                  </span>
                                </div>

                                {sub.comment && (
                                  <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 p-3 rounded-xl">
                                    <strong>Commentaire de l’élève :</strong> {sub.comment}
                                  </p>
                                )}

                                {sub.fileName && (
                                  <div className="space-y-2">
                                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs">
                                      <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                                        {sub.fileName}{' '}
                                        {sub.fileSize
                                          ? `(${(sub.fileSize / 1024).toFixed(1)} Ko)`
                                          : ''}
                                      </span>
                                      {sub.fileDataUrl && (
                                        <a
                                          href={sub.fileDataUrl}
                                          download={sub.fileName}
                                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-bold hover:bg-indigo-700 shrink-0"
                                        >
                                          <Download className="w-3 h-3" />
                                          <span>Télécharger</span>
                                        </a>
                                      )}
                                    </div>
                                    {isImage && sub.fileDataUrl && (
                                      <img
                                        src={sub.fileDataUrl}
                                        alt={sub.fileName || 'Copie élève'}
                                        className="max-h-72 rounded-xl border border-slate-200 object-contain bg-slate-50"
                                      />
                                    )}
                                  </div>
                                )}

                                {onReviewSubmission && (
                                  <div className="pt-2 space-y-2 border-t border-slate-100 dark:border-slate-800">
                                    <label className="block text-[11px] font-bold text-slate-500 uppercase">
                                      Appréciation / Correction (visible par l’élève)
                                    </label>
                                    <textarea
                                      rows={2}
                                      value={draftVal}
                                      onChange={(e) =>
                                        setFeedbackDrafts((prev) => ({
                                          ...prev,
                                          [sub.id]: e.target.value,
                                        }))
                                      }
                                      placeholder="Ex: Très bonne démarche, attention à la conclusion de l’exercice 2..."
                                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                                    />
                                    <div className="flex flex-wrap items-center gap-2">
                                      <button
                                        type="button"
                                        disabled={reviewingSubId === sub.id}
                                        onClick={() => handleSubmissionDecision(sub, 'validated')}
                                        className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                      >
                                        <Check className="w-3.5 h-3.5" />
                                        <span>Valider le devoir</span>
                                      </button>
                                      <button
                                        type="button"
                                        disabled={reviewingSubId === sub.id}
                                        onClick={() =>
                                          handleSubmissionDecision(sub, 'needs_revision')
                                        }
                                        className="px-3.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                      >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                        <span>Demander une révision</span>
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: Notions & Assimilation */}
      {activeTab === 'notions' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Cartographie des Notions & Statuts
              </h2>
              <p className="text-xs text-slate-500">
                Cliquez sur un statut pour le modifier instantanément : Étudiée, Assimilée ou À renforcer.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddNotion(!showAddNotion)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-colors self-start sm:self-center cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Ajouter une notion</span>
            </button>
          </div>

          {showAddNotion && (
            <form
              onSubmit={handleAddNotionSubmit}
              className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-3"
            >
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                Ajouter une notion personnalisée
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-600 mb-1">Matière</label>
                  <select
                    value={customSubject}
                    onChange={(e) => setCustomSubject(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                  >
                    {SUBJECTS.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 mb-1">Chapitre</label>
                  <input
                    type="text"
                    value={customChapter}
                    onChange={(e) => setCustomChapter(e.target.value)}
                    placeholder="Ex: Analyse combinatoire"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 mb-1">
                    Intitulé de la notion *
                  </label>
                  <input
                    type="text"
                    required
                    value={customNotion}
                    onChange={(e) => setCustomNotion(e.target.value)}
                    placeholder="Ex: Permutations et arrangements"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddNotion(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 rounded-lg hover:bg-slate-200 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 cursor-pointer"
                >
                  Enregistrer la notion
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {studentNotions.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                Aucune notion enregistrée pour cet élève. Enregistrez une séance ou ajoutez des notions.
              </div>
            ) : (
              studentNotions.map((notion) => (
                <div
                  key={notion.id}
                  className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {notion.notion}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {notion.subject} • Chapitre : <strong>{notion.chapter}</strong>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onUpdateNotionStatus(notion, 'studied')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                        notion.status === 'studied'
                          ? 'bg-blue-600 text-white shadow-2xs font-bold'
                          : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      Étudiée
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateNotionStatus(notion, 'assimilated')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                        notion.status === 'assimilated'
                          ? 'bg-emerald-600 text-white shadow-2xs font-bold'
                          : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      Assimilée
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateNotionStatus(notion, 'to_reinforce')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                        notion.status === 'to_reinforce'
                          ? 'bg-amber-600 text-white shadow-2xs font-bold'
                          : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      À renforcer
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 6: Objectives */}
      {activeTab === 'objectives' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Objectifs Pédagogiques ({studentObjectives.length})
            </h3>
            <button
              type="button"
              onClick={onOpenNewObjective}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Ajouter un objectif</span>
            </button>
          </div>
          {studentObjectives.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center text-xs text-slate-400">
              Aucun objectif défini pour cet élève.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {studentObjectives.map((obj) => (
                <div
                  key={obj.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                        {obj.title}
                      </h4>
                      {obj.description && (
                        <p className="text-[11px] text-slate-500 mt-1">{obj.description}</p>
                      )}
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        obj.status === 'achieved'
                          ? 'bg-emerald-100 text-emerald-700'
                          : obj.status === 'delayed'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {obj.status === 'achieved'
                        ? 'Atteint'
                        : obj.status === 'delayed'
                        ? 'En retard'
                        : 'En cours'}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2">
                    <div
                      className="bg-indigo-600 h-2 rounded-full transition-all"
                      style={{ width: `${obj.progressPercent}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">
                      {obj.targetDate ? `Échéance : ${obj.targetDate}` : 'Sans échéance'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateObjectiveStatus(
                          obj,
                          obj.status === 'achieved' ? 'in_progress' : 'achieved'
                        )
                      }
                      className="text-indigo-600 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        {obj.status === 'achieved' ? 'Rouvrir' : 'Marquer atteint'}
                      </span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 7: Resources PDF */}
      {activeTab === 'resources' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {studentResources.length === 0 ? (
            <div className="col-span-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center text-xs text-slate-400">
              Aucune ressource PDF assignée à cet élève.
            </div>
          ) : (
            studentResources.map((res) => (
              <div
                key={res.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold text-xs">
                    PDF
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {res.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 truncate">{res.chapter}</p>
                  </div>
                </div>
                <a
                  href={res.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Consulter</span>
                </a>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 8: Evolution chart */}
      {activeTab === 'evolution' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-2xs space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Évolution de la cotation pédagogique (D3.js)
            </h3>
            <p className="text-xs text-slate-500">
              Progression calculée sur l'ensemble des séances cotées (compréhension, autonomie, méthodologie, engagement, progression).
            </p>
          </div>
          <D3ComprehensionChart sessions={studentSessions} />
        </div>
      )}
    </div>
  );
};
