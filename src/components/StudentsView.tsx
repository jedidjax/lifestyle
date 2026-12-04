import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Edit2,
  Mail,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { CLASS_LEVELS } from '../data/curriculum';
import {
  AssignmentSubmission,
  Evaluation,
  PedagogicalSession,
  ScheduledSession,
  SchoolLog,
  StudentRecord,
  UserProfile,
} from '../types';
import { matchesStudentRecord } from '../utils/activityHelpers';

interface StudentsViewProps {
  students: StudentRecord[];
  teachers: UserProfile[];
  studentUsers?: UserProfile[];
  sessions?: PedagogicalSession[];
  schoolLogs?: SchoolLog[];
  scheduledSessions?: ScheduledSession[];
  evaluations?: Evaluation[];
  submissions?: AssignmentSubmission[];
  onSelectStudent: (student: StudentRecord) => void;
  onOpenNewStudent: () => void;
  onEditStudent: (student: StudentRecord) => void;
  onDeleteStudent: (student: StudentRecord) => void;
  onOpenRequests?: () => void;
  isAdmin?: boolean;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
}

const ACCOUNT_BADGE: Record<string, { label: string; classes: string }> = {
  approved: {
    label: 'Compte actif',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  pending: {
    label: 'En attente',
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
    classes: 'bg-slate-100 text-slate-600 border-slate-300',
  },
};

export const StudentsView: React.FC<StudentsViewProps> = ({
  students,
  teachers,
  studentUsers = [],
  sessions = [],
  schoolLogs = [],
  scheduledSessions = [],
  evaluations = [],
  submissions = [],
  onSelectStudent,
  onOpenNewStudent,
  onEditStudent,
  onDeleteStudent,
  onOpenRequests,
  isAdmin = false,
  searchQuery,
  onSearchChange,
}) => {
  const [localSearch, setLocalSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [teacherFilter, setTeacherFilter] = useState('all');

  useEffect(() => {
    if (searchQuery !== undefined) {
      setLocalSearch(searchQuery);
    }
  }, [searchQuery]);

  const queryValue = searchQuery !== undefined ? searchQuery : localSearch;
  const setQueryValue = onSearchChange || setLocalSearch;

  const pendingStudentAccounts = studentUsers.filter((u) => u.status === 'pending');

  const filtered = students.filter((s) => {
    const linkedUser = studentUsers.find((u) => u.uid === s.uid || u.uid === s.id);
    const matchText =
      `${s.firstName} ${s.lastName}`.toLowerCase().includes(queryValue.toLowerCase()) ||
      (linkedUser?.email || '').toLowerCase().includes(queryValue.toLowerCase()) ||
      (s.notes && s.notes.toLowerCase().includes(queryValue.toLowerCase()));
    const matchClass = classFilter === 'all' || s.classLevel === classFilter;
    const matchTeacher = teacherFilter === 'all' || s.teacherId === teacherFilter;
    return matchText && matchClass && matchTeacher;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {isAdmin ? 'Tous les Élèves & Activités' : 'Mes Élèves'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {filtered.length} élève(s) répertorié(s) — Cliquez sur un élève pour consulter toutes ses activités.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNewStudent}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Ajouter un élève</span>
        </button>
      </div>

      {isAdmin && pendingStudentAccounts.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-amber-950 dark:text-amber-100">
                {pendingStudentAccounts.length} inscription{pendingStudentAccounts.length > 1 ? 's' : ''} élève{pendingStudentAccounts.length > 1 ? 's' : ''} en attente de validation
              </p>
              <p className="text-[11px] text-amber-800 dark:text-amber-300">
                {pendingStudentAccounts.map((u) => u.name).join(', ')}
              </p>
            </div>
          </div>
          {onOpenRequests && (
            <button
              type="button"
              onClick={onOpenRequests}
              className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0 cursor-pointer"
            >
              Valider les demandes →
            </button>
          )}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={queryValue}
            onChange={(e) => setQueryValue(e.target.value)}
            placeholder="Rechercher par nom, prénom, e-mail ou note..."
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
        >
          <option value="all">Toutes les classes</option>
          {CLASS_LEVELS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        {isAdmin && (
          <select
            value={teacherFilter}
            onChange={(e) => setTeacherFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
          >
            <option value="all">Tous les enseignants ({teachers.length})</option>
            {teachers.map((t) => (
              <option key={t.uid} value={t.uid}>
                {t.name} ({t.subject || 'Général'})
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <div className="col-span-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-12 text-center text-slate-400">
            <Users className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            <p className="text-sm">Aucun élève trouvé.</p>
          </div>
        ) : (
          filtered.map((student) => {
            const teacher = teachers.find((t) => t.uid === student.teacherId);
            const linkedUser = studentUsers.find(
              (u) => u.uid === student.uid || u.uid === student.id
            );
            const accountBadge = linkedUser ? ACCOUNT_BADGE[linkedUser.status] : null;

            const studentSessionCount = sessions.filter((s) =>
              matchesStudentRecord(s, student)
            ).length;
            const studentLogCount = schoolLogs.filter((l) =>
              matchesStudentRecord(l, student)
            ).length;
            const studentScheduledCount = scheduledSessions.filter((sc) =>
              matchesStudentRecord(sc, student)
            ).length;
            const studentEvalCount = evaluations.filter((ev) =>
              matchesStudentRecord(ev, student)
            ).length;
            const studentSubs = submissions.filter((sub) =>
              matchesStudentRecord(sub, student)
            );
            const pendingSubCount = studentSubs.filter((sub) => sub.status === 'submitted').length;

            return (
              <div
                key={student.id}
                onClick={() => onSelectStudent(student)}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs hover:shadow-xs hover:border-indigo-300 transition-all flex flex-col justify-between space-y-4 cursor-pointer"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {student.firstName} {student.lastName}
                      </h3>
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold border border-indigo-100">
                          {student.classLevel}
                        </span>
                        {student.stream !== 'Général' && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-bold">
                            Filière {student.stream}
                          </span>
                        )}
                        {accountBadge && (
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${accountBadge.classes}`}
                          >
                            {accountBadge.label}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditStudent(student);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 transition-colors cursor-pointer"
                        title="Modifier l'élève"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteStudent(student);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Supprimer l'élève"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {linkedUser?.email && (
                    <div className="mt-2.5 text-[11px] text-slate-500 flex items-center gap-1.5 truncate">
                      <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="truncate">{linkedUser.email}</span>
                    </div>
                  )}

                  {/* Activity summary grid */}
                  <div className="mt-3 grid grid-cols-3 gap-1.5 bg-slate-50 dark:bg-slate-800/70 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                    <div className="text-center">
                      <div className="text-xs font-black text-indigo-700 dark:text-indigo-400 flex items-center justify-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <span>{studentSessionCount + studentScheduledCount}</span>
                      </div>
                      <span className="text-[10px] text-slate-500 block">Séances</span>
                    </div>
                    <div className="text-center border-x border-slate-200/70 dark:border-slate-700">
                      <div className="text-xs font-black text-emerald-700 dark:text-emerald-400 flex items-center justify-center gap-1">
                        <BookOpen className="w-3 h-3" />
                        <span>{studentLogCount}</span>
                      </div>
                      <span className="text-[10px] text-slate-500 block">Cours école</span>
                    </div>
                    <div className="text-center">
                      <div className="text-xs font-black text-violet-700 dark:text-violet-400 flex items-center justify-center gap-1">
                        <ClipboardCheck className="w-3 h-3" />
                        <span>
                          {studentEvalCount}/{studentSubs.length}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-500 block">Devoirs/Rendus</span>
                    </div>
                  </div>

                  {pendingSubCount > 0 && (
                    <div className="mt-2 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-[10.5px] font-bold text-amber-800">
                      {pendingSubCount} devoir{pendingSubCount > 1 ? 's' : ''} rendu{pendingSubCount > 1 ? 's' : ''} à corriger
                    </div>
                  )}

                  {student.subjects && student.subjects.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1">
                      {student.subjects.map((sub, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                        >
                          {sub}
                        </span>
                      ))}
                    </div>
                  )}

                  {isAdmin && teacher && (
                    <div className="mt-3 text-[11px] text-slate-500 font-medium">
                      Référent :{' '}
                      <strong className="text-slate-800 dark:text-slate-200">{teacher.name}</strong>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    {linkedUser?.phone || student.parentPhone || 'Tél non renseigné'}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectStudent(student);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                  >
                    <span>Dossier & Activités</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
