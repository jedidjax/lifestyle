import React, { useMemo, useState } from 'react';
import { Activity, ExternalLink, Search } from 'lucide-react';
import { SUBJECTS } from '../data/curriculum';
import {
  AccountRequest,
  AssignmentSubmission,
  Evaluation,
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

interface ActivitiesJournalViewProps {
  sessions: PedagogicalSession[];
  students: StudentRecord[];
  teachers: UserProfile[];
  schoolLogs?: SchoolLog[];
  scheduledSessions?: ScheduledSession[];
  evaluations?: Evaluation[];
  submissions?: AssignmentSubmission[];
  objectives?: Objective[];
  resources?: PdfResource[];
  accountRequests?: AccountRequest[];
  onSelectStudent?: (student: StudentRecord) => void;
}

type JournalFilterType =
  | 'all'
  | 'session'
  | 'school_log'
  | 'evaluation'
  | 'scheduled'
  | 'other'
  | 'account';

export const ActivitiesJournalView: React.FC<ActivitiesJournalViewProps> = ({
  sessions,
  students,
  teachers,
  schoolLogs = [],
  scheduledSessions = [],
  evaluations = [],
  submissions = [],
  objectives = [],
  resources = [],
  accountRequests = [],
  onSelectStudent,
}) => {
  const [typeFilter, setTypeFilter] = useState<JournalFilterType>('all');
  const [studentFilter, setStudentFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  type TimelineEntry = {
    id: string;
    filterGroup: Exclude<JournalFilterType, 'all'>;
    typeLabel: string;
    title: string;
    description: string;
    author: string;
    student?: StudentRecord;
    dateLabel: string;
    sortMs: number;
    badgeColor: string;
  };

  const entries = useMemo<TimelineEntry[]>(() => {
    const list: TimelineEntry[] = [];

    sessions.forEach((ses) => {
      const st = students.find((x) => matchesStudentRecord(ses, x));
      const t = teachers.find((x) => x.uid === ses.teacherId);
      const subName = SUBJECTS.find((s) => s.id === ses.subjectId)?.name || ses.subjectId;
      list.push({
        id: `ses-${ses.id}`,
        filterGroup: 'session',
        typeLabel: 'Séance cotée',
        title: `Séance : ${ses.chapter} — ${ses.notion} (${subName})`,
        description: st
          ? `Élève : ${st.firstName} ${st.lastName} — Cotation ${ses.rating.calculatedScore}/100 (${ses.durationMinutes} min)`
          : `Cotation ${ses.rating.calculatedScore}/100 — Objectif : ${ses.objective}`,
        author: t ? t.name : 'Direction / Enseignant',
        student: st,
        dateLabel: formatActivityDateTime(ses.createdAt, ses.date),
        sortMs: toTimestampMs(ses.createdAt, ses.date),
        badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      });
    });

    schoolLogs.forEach((log) => {
      const st = students.find((x) => matchesStudentRecord(log, x));
      const level =
        log.comprehensionLevel === 'bien_compris'
          ? 'Bien compris'
          : log.comprehensionLevel === 'a_approfondir'
          ? 'À approfondir'
          : 'En difficulté';
      list.push({
        id: `log-${log.id}`,
        filterGroup: 'school_log',
        typeLabel: 'Cours école',
        title: `Cours déclaré : ${log.subject} — ${log.chapterOrNotion}`,
        description: `Cours du ${log.courseDate} • Niveau élève : ${level}`,
        author: st ? `${st.firstName} ${st.lastName}` : log.studentName,
        student: st,
        dateLabel: formatActivityDateTime(log.createdAt, log.courseDate),
        sortMs: toTimestampMs(log.createdAt, log.courseDate),
        badgeColor:
          log.comprehensionLevel === 'en_difficulte'
            ? 'bg-rose-50 text-rose-700 border-rose-200'
            : 'bg-emerald-50 text-emerald-700 border-emerald-200',
      });
    });

    scheduledSessions.forEach((sc) => {
      const st = students.find((x) => matchesStudentRecord(sc, x));
      const t = teachers.find((x) => x.uid === sc.teacherId);
      list.push({
        id: `sched-${sc.id}`,
        filterGroup: 'scheduled',
        typeLabel: 'Programmation',
        title: `Séance planifiée : ${sc.subject} — ${sc.notion}`,
        description: `Élève : ${sc.studentName} • Prévue le ${sc.sessionDate} à ${sc.sessionTime} (${
          sc.status === 'completed' ? 'Effectuée' : sc.status === 'cancelled' ? 'Annulée' : 'Programmée'
        })`,
        author: t ? t.name : 'Direction / Enseignant',
        student: st,
        dateLabel: formatActivityDateTime(sc.createdAt, sc.sessionDate),
        sortMs: toTimestampMs(sc.createdAt, sc.sessionDate),
        badgeColor: 'bg-sky-50 text-sky-700 border-sky-200',
      });
    });

    evaluations.forEach((ev) => {
      const st = students.find((x) => matchesStudentRecord(ev, x));
      list.push({
        id: `eval-${ev.id}`,
        filterGroup: 'evaluation',
        typeLabel: 'Évaluation',
        title: `Devoir / Évaluation : ${ev.title} (${ev.subject})`,
        description: `${ev.exercises.length} exercice(s) • Barème /${ev.totalScore} pts`,
        author: st ? `${st.firstName} ${st.lastName}` : ev.studentName || 'Élève',
        student: st,
        dateLabel: formatActivityDateTime(ev.createdAt),
        sortMs: toTimestampMs(ev.createdAt),
        badgeColor: 'bg-violet-50 text-violet-700 border-violet-200',
      });
    });

    submissions.forEach((sub) => {
      const st = students.find((x) => matchesStudentRecord(sub, x));
      const ev = evaluations.find((e) => e.id === sub.evaluationId);
      const statusTxt =
        sub.status === 'validated'
          ? 'Validé'
          : sub.status === 'needs_revision'
          ? 'À corriger'
          : 'En attente de validation';
      list.push({
        id: `sub-${sub.id}`,
        filterGroup: 'evaluation',
        typeLabel: 'Devoir rendu',
        title: ev ? `Travail rendu : ${ev.title}` : 'Correction / Devoir rendu',
        description: `Statut : ${statusTxt}${sub.fileName ? ` • Fichier : ${sub.fileName}` : ''}${
          sub.comment ? ` • « ${sub.comment} »` : ''
        }`,
        author: st ? `${st.firstName} ${st.lastName}` : 'Élève',
        student: st,
        dateLabel: formatActivityDateTime(sub.createdAt, sub.submittedAt),
        sortMs: toTimestampMs(sub.createdAt, sub.submittedAt),
        badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
      });
    });

    objectives.forEach((obj) => {
      const st = students.find((x) => matchesStudentRecord(obj, x));
      const t = teachers.find((x) => x.uid === obj.teacherId);
      list.push({
        id: `obj-${obj.id}`,
        filterGroup: 'other',
        typeLabel: 'Objectif',
        title: `Objectif : ${obj.title}`,
        description: `${st ? `${st.firstName} ${st.lastName} — ` : ''}Progression ${obj.progressPercent}%`,
        author: t ? t.name : 'Direction / Enseignant',
        student: st,
        dateLabel: formatActivityDateTime(obj.createdAt, obj.targetDate),
        sortMs: toTimestampMs(obj.createdAt, obj.targetDate),
        badgeColor: 'bg-teal-50 text-teal-700 border-teal-200',
      });
    });

    resources.forEach((res) => {
      const st = res.studentId
        ? students.find((x) => matchesStudentRecord(res, x))
        : undefined;
      const t = teachers.find((x) => x.uid === res.teacherId);
      list.push({
        id: `res-${res.id}`,
        filterGroup: 'other',
        typeLabel: res.isHomework ? 'Devoir PDF' : 'Ressource PDF',
        title: `Document : ${res.title} (${res.chapter})`,
        description: `${st ? `Pour ${st.firstName} ${st.lastName} • ` : ''}${res.fileName}`,
        author: t ? t.name : 'Direction / Enseignant',
        student: st,
        dateLabel: formatActivityDateTime(res.uploadedAt),
        sortMs: toTimestampMs(res.uploadedAt),
        badgeColor: 'bg-rose-50 text-rose-700 border-rose-200',
      });
    });

    students.forEach((st) => {
      const t = teachers.find((x) => x.uid === st.teacherId);
      list.push({
        id: `stu-${st.id}`,
        filterGroup: 'account',
        typeLabel: 'Dossier Élève',
        title: `Dossier Élève : ${st.firstName} ${st.lastName}`,
        description: `Classe ${st.classLevel} (${st.stream})`,
        author: t ? t.name : 'Direction',
        student: st,
        dateLabel: formatActivityDateTime(st.createdAt),
        sortMs: toTimestampMs(st.createdAt),
        badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      });
    });

    accountRequests.forEach((req) => {
      const st =
        req.role === 'student'
          ? students.find((x) => x.uid === req.uid || x.id === req.uid)
          : undefined;
      const statusTxt =
        req.status === 'approved'
          ? 'Validé'
          : req.status === 'rejected'
          ? 'Refusé'
          : req.status === 'suspended'
          ? 'Suspendu'
          : req.status === 'disabled'
          ? 'Désactivé'
          : 'En attente';
      list.push({
        id: `req-${req.uid}`,
        filterGroup: 'account',
        typeLabel: req.role === 'teacher' ? 'Compte Enseignant' : 'Demande Élève',
        title: `${req.role === 'teacher' ? 'Enseignant' : 'Élève'} : ${req.name}`,
        description: `${req.email} • Statut : ${statusTxt}${
          req.classLevel ? ` • ${req.classLevel}` : req.subject ? ` • ${req.subject}` : ''
        }`,
        author: 'Direction',
        student: st,
        dateLabel: formatActivityDateTime(req.createdAt, req.requestedAt),
        sortMs: toTimestampMs(req.createdAt, req.requestedAt),
        badgeColor: 'bg-slate-100 text-slate-700 border-slate-300',
      });
    });

    return list.sort((a, b) => b.sortMs - a.sortMs);
  }, [
    sessions,
    students,
    teachers,
    schoolLogs,
    scheduledSessions,
    evaluations,
    submissions,
    objectives,
    resources,
    accountRequests,
  ]);

  const selectedStudentObj =
    studentFilter !== 'all' ? students.find((s) => s.id === studentFilter) : undefined;

  const filtered = entries.filter((item) => {
    const matchType = typeFilter === 'all' || item.filterGroup === typeFilter;
    const matchStudent =
      !selectedStudentObj || (item.student && item.student.id === selectedStudentObj.id);
    const q = searchQuery.toLowerCase().trim();
    const matchText =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.author.toLowerCase().includes(q) ||
      item.typeLabel.toLowerCase().includes(q);
    return matchType && matchStudent && matchText;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Journal Global des Activités
            </h1>
            <p className="text-xs text-slate-500">
              Traçabilité complète des cours déclarés par les élèves, devoirs rendus, séances, programmations et comptes.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <select
            value={studentFilter}
            onChange={(e) => setStudentFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
          >
            <option value="all">Tous les élèves ({students.length})</option>
            {students.map((st) => (
              <option key={st.id} value={st.id}>
                {st.firstName} {st.lastName} ({st.classLevel})
              </option>
            ))}
          </select>

          <div className="relative w-full sm:w-60">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filtrer le journal..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
        </div>
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'all', label: `Tout (${entries.length})`, activeCls: 'bg-slate-900 text-white' },
            {
              id: 'school_log',
              label: `Cours école (${entries.filter((b) => b.filterGroup === 'school_log').length})`,
              activeCls: 'bg-emerald-600 text-white',
            },
            {
              id: 'evaluation',
              label: `Devoirs & Rendus (${entries.filter((b) => b.filterGroup === 'evaluation').length})`,
              activeCls: 'bg-violet-600 text-white',
            },
            {
              id: 'session',
              label: `Séances (${entries.filter((b) => b.filterGroup === 'session').length})`,
              activeCls: 'bg-indigo-600 text-white',
            },
            {
              id: 'scheduled',
              label: `Programmations (${entries.filter((b) => b.filterGroup === 'scheduled').length})`,
              activeCls: 'bg-sky-600 text-white',
            },
            {
              id: 'other',
              label: `Objectifs & PDF (${entries.filter((b) => b.filterGroup === 'other').length})`,
              activeCls: 'bg-rose-600 text-white',
            },
            {
              id: 'account',
              label: `Élèves & Comptes (${entries.filter((b) => b.filterGroup === 'account').length})`,
              activeCls: 'bg-amber-600 text-white',
            },
          ] as { id: JournalFilterType; label: string; activeCls: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setTypeFilter(tab.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              typeFilter === tab.id
                ? `${tab.activeCls} shadow-xs`
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 border border-slate-200 dark:border-slate-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Événement & Titre</th>
                <th className="py-3 px-4">Détails</th>
                <th className="py-3 px-4">Auteur / Élève</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Dossier</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Aucune activité enregistrée ne correspond à vos critères.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/65 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase border ${item.badgeColor}`}
                      >
                        {item.typeLabel}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                      {item.title}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300 max-w-sm">
                      {item.description}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
                      {item.author}
                    </td>
                    <td className="py-3 px-4 text-slate-400 whitespace-nowrap font-mono text-[11px]">
                      {item.dateLabel}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {item.student && onSelectStudent ? (
                        <button
                          type="button"
                          onClick={() => onSelectStudent(item.student!)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold cursor-pointer"
                        >
                          <span>Voir élève</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
