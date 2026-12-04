import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  Sparkles,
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
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-emerald-500/15 via-sky-500/10 to-indigo-500/15 rounded-3xl p-6 border border-emerald-500/20 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4 backdrop-blur-md">
        <div>
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-xs uppercase tracking-wider mb-1">
            <Sparkles className="w-4 h-4" />
            <span>Gestion Pédagogique du Répétiteur</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            Programmation des Séances selon l'École
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-2xl">
            Consultez les notions déclarées par vos élèves à l'école, choisissez une notion à traiter, fixez la date et rédigez les points clés de la séance.
          </p>
        </div>

        <div className="bg-white/80 dark:bg-slate-900/80 px-4 py-3 rounded-2xl border border-emerald-500/30 text-center shadow-xs shrink-0">
          <span className="block text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
            Notions à l'école
          </span>
          <span className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {visibleLogs.length}
          </span>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs sm:text-sm font-semibold flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Pane: School Logs */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900/90 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Notions déclarées par les élèves
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Cliquez pour planifier une séance
                </p>
              </div>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {visibleLogs.length}
            </span>
          </div>

          {visibleLogs.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs font-semibold text-slate-500">
                Aucun élève n'a encore déclaré de cours d'école.
              </p>
              <p className="text-[11px] text-slate-400">
                Les déclarations apparaîtront ici dès que vos élèves saisiront leurs cours.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
              {visibleLogs.map((log) => {
                const st = students.find((s) => s.id === log.studentId);
                const selected = schoolLogId === log.id;
                const badge =
                  log.comprehensionLevel === 'bien_compris'
                    ? {
                        bg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
                        label: 'Bien compris',
                      }
                    : log.comprehensionLevel === 'a_approfondir'
                    ? {
                        bg: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
                        label: 'À approfondir',
                      }
                    : {
                        bg: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
                        label: 'En difficulté',
                      };
                return (
                  <div
                    key={log.id}
                    onClick={() => handleSelectLog(log)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-2 ${
                      selected
                        ? 'bg-emerald-500/10 border-emerald-500 shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-emerald-500/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <GraduationCap className="w-3.5 h-3.5 text-emerald-500" />
                        {st ? `${st.firstName} ${st.lastName}` : log.studentName}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${badge.bg}`}>
                        {badge.label}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-[11px] text-slate-500">
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                          {log.subject}
                        </span>
                        <span>• {log.courseDate}</span>
                      </div>
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {log.chapterOrNotion}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Pane: Schedule Form + List */}
        <div className="lg:col-span-7 space-y-6">
          <form
            onSubmit={handleSubmit}
            className="bg-white dark:bg-slate-900/90 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4"
          >
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Planifier une nouvelle séance ciblée
                </h2>
                <p className="text-xs text-slate-500">
                  La séance sera immédiatement visible dans le portail de l’élève.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Élève *
                </label>
                <select
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  required
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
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
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Matière *
                </label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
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
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Notion / Chapitre à travailler *
              </label>
              <input
                type="text"
                required
                value={notion}
                onChange={(e) => setNotion(e.target.value)}
                placeholder="Ex: Nombres complexes et géométrie"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Date *
                </label>
                <input
                  type="date"
                  required
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Heure *
                </label>
                <input
                  type="time"
                  required
                  value={sessionTime}
                  onChange={(e) => setSessionTime(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Points clés & Méthodologie de la séance *
              </label>
              <textarea
                rows={3}
                required
                value={keyPoints}
                onChange={(e) => setKeyPoints(e.target.value)}
                placeholder="Objectifs précis, exercices types à préparer..."
                className="w-full p-3 rounded-xl border border-slate-200 text-xs bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={students.length === 0}
              className="w-full h-11 rounded-xl bg-[#159957] hover:bg-[#117E47] text-white text-xs font-bold cursor-pointer transition-all disabled:opacity-50"
            >
              Programmer la séance
            </button>
          </form>

          {/* Scheduled List */}
          <div className="bg-white dark:bg-slate-900/90 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Séances programmées ({visibleScheduled.length})
            </h3>
            {visibleScheduled.length === 0 ? (
              <p className="text-xs text-slate-400">Aucune séance programmée pour le moment.</p>
            ) : (
              <div className="space-y-3">
                {visibleScheduled.map((sc) => (
                  <div
                    key={sc.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {sc.studentName}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold">
                          {sc.subject}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-emerald-700">{sc.notion}</p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        {sc.keyPoints}
                      </p>
                      <div className="text-[11px] text-slate-400 flex items-center gap-2 pt-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>
                          {sc.sessionDate} à {sc.sessionTime}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteScheduledSession(sc.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      title="Supprimer"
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
