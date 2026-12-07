import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  HelpCircle,
  Trash2,
} from 'lucide-react';
import { SUBJECTS } from '../data/curriculum';
import { ScheduledSession, SchoolLog, StudentRecord } from '../types';

interface TeacherSchedulingViewProps {
  students: StudentRecord[];
  schoolLogs: SchoolLog[];
  scheduledSessions: ScheduledSession[];
  onScheduleSession: (data: {
    studentId: string;
    studentUid?: string;
    studentName: string;
    schoolLogId?: string;
    subject: string;
    notion: string;
    sessionDate: string;
    sessionTime: string;
    keyPoints: string;
  }) => Promise<void>;
  onDeleteScheduledSession: (id: string) => Promise<void>;
}

export const TeacherSchedulingView: React.FC<TeacherSchedulingViewProps> = ({
  students,
  schoolLogs,
  scheduledSessions,
  onScheduleSession,
  onDeleteScheduledSession,
}) => {
  const [studentId, setStudentId] = useState(students[0]?.id || '');
  const [schoolLogId, setSchoolLogId] = useState('');
  const [notion, setNotion] = useState('');
  const [subject, setSubject] = useState(SUBJECTS[0]?.name || 'Mathématiques');
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().split('T')[0]);
  const [sessionTime, setSessionTime] = useState('14:00');
  const [keyPoints, setKeyPoints] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (students.length > 0 && (!studentId || !students.some((s) => s.id === studentId))) {
      setStudentId(students[0].id);
    }
  }, [students, studentId]);

  const visibleLogs = schoolLogs.filter((l) =>
    students.some((s) => s.id === l.studentId || (s.uid && (s.uid === l.studentUid || s.uid === l.studentId)))
  );
  const visibleScheduled = scheduledSessions.filter((sc) =>
    students.some((s) => s.id === sc.studentId || (s.uid && (s.uid === sc.studentUid || s.uid === sc.studentId)))
  );

  const handleSelectLog = (log: SchoolLog) => {
    setSchoolLogId(log.id);
    setStudentId(log.studentId);
    setNotion(log.chapterOrNotion);
    setSubject(log.subject);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const student = students.find((s) => s.id === studentId);
    if (!student || !notion.trim() || !keyPoints.trim()) return;

    await onScheduleSession({
      studentId: student.id,
      studentUid: student.uid,
      studentName: `${student.firstName} ${student.lastName}`,
      schoolLogId: schoolLogId || undefined,
      subject,
      notion: notion.trim(),
      sessionDate,
      sessionTime,
      keyPoints: keyPoints.trim(),
    });

    setNotion('');
    setKeyPoints('');
    setSchoolLogId('');
    setSuccessMsg('Séance programmée avec succès ! Synchronisée avec le compte de l’élève.');
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <section className="bg-white dark:bg-[#0D131C]/95 rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            Gestion pédagogique du répétiteur
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">
            Programmation des séances selon l&apos;école
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Consultez les notions déclarées par vos élèves en classe, fixez une date et rédigez les points clés de la séance.
          </p>
        </div>

        <div className="bg-slate-50 dark:bg-slate-800/70 px-4 py-3 rounded-xl border border-slate-200/80 dark:border-slate-700 text-center shrink-0">
          <span className="block text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
            Notions déclarées
          </span>
          <span className="text-xl font-extrabold text-[#159957] dark:text-emerald-400 tabular-nums">
            {visibleLogs.length}
          </span>
        </div>
      </section>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs sm:text-sm font-semibold flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-[#159957] shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Pane: School Logs */}
        <div className="lg:col-span-5 bg-white dark:bg-[#0D131C]/95 rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-[#159957] dark:text-emerald-400 flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Notions déclarées par les élèves
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Sélectionnez une notion pour pré-remplir
                </p>
              </div>
            </div>
            <span className="text-xs font-mono tabular-nums font-bold text-slate-500 dark:text-slate-400">
              {visibleLogs.length}
            </span>
          </div>

          {visibleLogs.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <BookOpen className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Aucun élève n&apos;a encore déclaré de cours d&apos;école.
              </p>
              <p className="text-[11px] text-slate-400">
                Les déclarations apparaîtront ici dès que vos élèves saisiront leurs cours.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
              {visibleLogs.map((log) => {
                const st = students.find((s) => s.id === log.studentId);
                const selected = schoolLogId === log.id;
                const levelMeta =
                  log.comprehensionLevel === 'bien_compris'
                    ? {
                        cls: 'text-emerald-700 dark:text-emerald-400',
                        icon: CheckCircle2,
                        label: 'Bien compris',
                      }
                    : log.comprehensionLevel === 'a_approfondir'
                    ? {
                        cls: 'text-amber-700 dark:text-amber-400',
                        icon: HelpCircle,
                        label: 'À approfondir',
                      }
                    : {
                        cls: 'text-rose-700 dark:text-rose-400',
                        icon: AlertCircle,
                        label: 'En difficulté',
                      };
                const LevelIcon = levelMeta.icon;
                return (
                  <button
                    key={log.id}
                    type="button"
                    onClick={() => handleSelectLog(log)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                      selected
                        ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-[#159957]'
                        : 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700 hover:border-emerald-300 dark:hover:border-emerald-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                        <GraduationCap className="w-3.5 h-3.5 text-[#159957] shrink-0" />
                        <span className="truncate">
                          {st ? `${st.firstName} ${st.lastName}` : log.studentName}
                        </span>
                      </span>
                      <span className={`inline-flex items-center gap-1 text-[11px] font-bold shrink-0 ${levelMeta.cls}`}>
                        <LevelIcon className="w-3.5 h-3.5" />
                        <span>{levelMeta.label}</span>
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        {log.subject}
                      </span>{' '}
                      · {log.courseDate}
                    </div>
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {log.chapterOrNotion}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Pane: Schedule Form + List */}
        <div className="lg:col-span-7 space-y-6">
          <form
            onSubmit={handleSubmit}
            className="bg-white dark:bg-[#0D131C]/95 rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 space-y-4"
          >
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-[#159957] dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Planifier une nouvelle séance ciblée
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  La séance sera immédiatement visible dans le portail de l’élève.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Élève *
                </label>
                <select
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  required
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {students.length === 0 ? (
                    <option value="">Aucun élève disponible</option>
                  ) : (
                    students.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.firstName} {st.lastName} ({st.classLevel})
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Matière *
                </label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {SUBJECTS.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Notion / Chapitre à travailler *
              </label>
              <input
                type="text"
                required
                value={notion}
                onChange={(e) => setNotion(e.target.value)}
                placeholder="Ex: Nombres complexes et géométrie"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Date *
                </label>
                <input
                  type="date"
                  required
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Heure *
                </label>
                <input
                  type="time"
                  required
                  value={sessionTime}
                  onChange={(e) => setSessionTime(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Points clés & méthodologie de la séance *
              </label>
              <textarea
                rows={3}
                required
                value={keyPoints}
                onChange={(e) => setKeyPoints(e.target.value)}
                placeholder="Objectifs précis, exercices types à préparer..."
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={students.length === 0}
              className="w-full h-10 rounded-xl bg-[#159957] hover:bg-[#117E47] text-white text-xs font-bold cursor-pointer transition-colors disabled:opacity-50"
            >
              Programmer la séance
            </button>
          </form>

          {/* Scheduled List */}
          <div className="bg-white dark:bg-[#0D131C]/95 rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800">
              Séances programmées ({visibleScheduled.length})
            </h3>
            {visibleScheduled.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                Aucune séance programmée pour le moment.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {visibleScheduled.map((sc) => (
                  <div
                    key={sc.id}
                    className="py-3.5 first:pt-1 last:pb-1 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {sc.studentName}{' '}
                        <span className="text-slate-400 font-normal">·</span>{' '}
                        <span className="text-[#159957] dark:text-emerald-400 font-semibold">
                          {sc.subject}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {sc.notion}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{sc.keyPoints}</p>
                      <div className="text-[11px] font-mono tabular-nums text-slate-400 flex items-center gap-1.5 pt-0.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>
                          {sc.sessionDate} · {sc.sessionTime}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteScheduledSession(sc.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0"
                      title="Supprimer"
                      aria-label="Supprimer cette séance programmée"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
