import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  HelpCircle,
  Trash2,
} from 'lucide-react';
import { ScheduledSession, SchoolLog, StudentRecord } from '../types';

const LOG_SUBJECTS = [
  'Mathématiques',
  'Physique',
  'Chimie',
  'SVT',
  'Informatique',
  'Français',
  'Anglais',
  'Allemand',
  'Italien',
  'Mandarin',
];

interface StudentSchedulingViewProps {
  studentRecord: StudentRecord | null;
  schoolLogs: SchoolLog[];
  scheduledSessions: ScheduledSession[];
  onAddSchoolLog: (data: {
    subject: string;
    chapterOrNotion: string;
    courseDate: string;
    comprehensionLevel: 'bien_compris' | 'a_approfondir' | 'en_difficulte';
  }) => Promise<void>;
  onDeleteSchoolLog: (id: string) => Promise<void>;
}

export const StudentSchedulingView: React.FC<StudentSchedulingViewProps> = ({
  studentRecord,
  schoolLogs,
  scheduledSessions,
  onAddSchoolLog,
  onDeleteSchoolLog,
}) => {
  const [subject, setSubject] = useState(
    studentRecord?.subjects?.[0] || LOG_SUBJECTS[0]
  );
  const [chapterOrNotion, setChapterOrNotion] = useState('');
  const [courseDate, setCourseDate] = useState(new Date().toISOString().split('T')[0]);
  const [comprehensionLevel, setComprehensionLevel] = useState<
    'bien_compris' | 'a_approfondir' | 'en_difficulte'
  >('bien_compris');
  const [successMsg, setSuccessMsg] = useState('');

  if (!studentRecord) {
    return (
      <div className="bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
        Votre dossier élève est en cours de synchronisation avec votre enseignant.
      </div>
    );
  }

  const myLogs = schoolLogs.filter((l) => l.studentId === studentRecord.id);
  const myScheduled = scheduledSessions.filter((s) => s.studentId === studentRecord.id);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chapterOrNotion.trim()) return;
    await onAddSchoolLog({
      subject,
      chapterOrNotion: chapterOrNotion.trim(),
      courseDate,
      comprehensionLevel,
    });
    setChapterOrNotion('');
    setSuccessMsg(
      'Déclaration enregistrée avec succès ! Votre répétiteur en a été notifié.'
    );
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <section className="bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            Synchronisation École · Répétiteur
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">
            Programmation des séances & journal d&apos;école
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Indiquez les notions vues en classe pour orienter votre répétiteur et consultez vos séances planifiées.
          </p>
        </div>

        <div className="bg-slate-50 dark:bg-slate-800/70 px-4 py-3 rounded-xl border border-slate-200/80 dark:border-slate-700 text-center shrink-0">
          <span className="block text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
            Séances prévues
          </span>
          <span className="text-xl font-extrabold text-[#159957] dark:text-emerald-400 tabular-nums">
            {myScheduled.length}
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
        <div className="lg:col-span-5 bg-white dark:bg-[#0D131C]/95 rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 space-y-5">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-[#159957] dark:text-emerald-400 flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Ce que j&apos;ai vu à l&apos;école
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Déclarez vos cours pour cibler vos séances
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Matière
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-medium"
              >
                {LOG_SUBJECTS.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Chapitre ou notion abordée *
              </label>
              <input
                type="text"
                placeholder="Ex: Théorème de Pythagore, équations différentielles..."
                value={chapterOrNotion}
                onChange={(e) => setChapterOrNotion(e.target.value)}
                required
                className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Date du cours en classe
              </label>
              <input
                type="date"
                value={courseDate}
                onChange={(e) => setCourseDate(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Niveau de compréhension
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'bien_compris', label: 'Bien compris', icon: CheckCircle2 },
                    { id: 'a_approfondir', label: 'À approfondir', icon: HelpCircle },
                    { id: 'en_difficulte', label: 'En difficulté', icon: AlertCircle },
                  ] as const
                ).map((lvl) => {
                  const Icon = lvl.icon;
                  const active = comprehensionLevel === lvl.id;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => setComprehensionLevel(lvl.id)}
                      className={`px-2.5 py-2 rounded-xl border text-[11px] font-bold flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                        active
                          ? 'border-[#159957] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{lvl.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-[#159957] hover:bg-[#117E47] text-white text-xs font-bold cursor-pointer transition-colors"
            >
              Déclarer cette notion
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white dark:bg-[#0D131C]/95 rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <Calendar className="w-4 h-4 text-[#159957]" />
              <span>Prochaines séances programmées ({myScheduled.length})</span>
            </h2>
            {myScheduled.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                Aucune séance programmée pour le moment.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {myScheduled.map((sc) => (
                  <div key={sc.id} className="py-3.5 first:pt-1 last:pb-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {sc.subject} · {sc.notion}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-[#159957] dark:text-emerald-400 font-semibold flex items-center gap-1 shrink-0">
                        <Clock className="w-3.5 h-3.5" />
                        {sc.sessionDate} · {sc.sessionTime}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{sc.keyPoints}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-[#0D131C]/95 rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800">
              Mes déclarations récentes ({myLogs.length})
            </h2>
            {myLogs.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                Aucune déclaration enregistrée.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {myLogs.map((l) => (
                  <div
                    key={l.id}
                    className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-white truncate">
                        {l.subject} <span className="text-slate-400 font-normal">·</span>{' '}
                        {l.chapterOrNotion}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-2 tabular-nums">
                        <span>{l.courseDate}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            l.comprehensionLevel === 'bien_compris'
                              ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                              : l.comprehensionLevel === 'a_approfondir'
                              ? 'text-amber-700 dark:text-amber-400 font-semibold'
                              : 'text-rose-700 dark:text-rose-400 font-semibold'
                          }
                        >
                          {l.comprehensionLevel === 'bien_compris'
                            ? 'Bien compris'
                            : l.comprehensionLevel === 'a_approfondir'
                            ? 'À approfondir'
                            : 'En difficulté'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteSchoolLog(l.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0"
                      aria-label="Supprimer cette déclaration"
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
