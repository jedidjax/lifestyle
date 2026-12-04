import React, { useState } from 'react';
import { BookOpen, Calendar, CheckCircle2, Clock, Sparkles, Trash2 } from 'lucide-react';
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
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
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
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-sky-500/15 via-emerald-500/10 to-indigo-500/15 rounded-3xl p-6 border border-sky-500/20 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4 backdrop-blur-md">
        <div>
          <div className="flex items-center gap-2 text-sky-600 dark:text-sky-400 font-bold text-xs uppercase tracking-wider mb-1">
            <Sparkles className="w-4 h-4" />
            <span>Synchronisation École & Répétiteur</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            Programmation des Séances & Journal d'École
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-2xl">
            Saisissez ce que vous avez vu à l'école pour que votre répétiteur puisse planifier des séances de soutien sur mesure, ou consultez vos prochaines séances programmées.
          </p>
        </div>

        <div className="bg-white/80 dark:bg-slate-900/80 px-4 py-3 rounded-2xl border border-sky-500/30 text-center shadow-xs shrink-0">
          <span className="block text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
            Séances prévues
          </span>
          <span className="text-xl font-extrabold text-sky-600 dark:text-sky-400">
            {myScheduled.length}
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
        <div className="lg:col-span-5 bg-white dark:bg-slate-900/90 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Ce que j'ai vu à l'école
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Déclarez vos cours pour orienter votre répétiteur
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
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-medium"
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
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-medium"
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
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Niveau de compréhension
              </label>
              <select
                value={comprehensionLevel}
                onChange={(e) =>
                  setComprehensionLevel(
                    e.target.value as 'bien_compris' | 'a_approfondir' | 'en_difficulte'
                  )
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-medium"
              >
                <option value="bien_compris">Bien compris</option>
                <option value="a_approfondir">À approfondir</option>
                <option value="en_difficulte">En difficulté</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#159957] hover:bg-[#117E47] text-white text-xs font-bold cursor-pointer"
            >
              Déclarer cette notion
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white dark:bg-slate-900/90 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-sky-600" />
              <span>Prochaines Séances Programmées ({myScheduled.length})</span>
            </h2>
            {myScheduled.length === 0 ? (
              <p className="text-xs text-slate-400">
                Aucune séance programmée pour le moment.
              </p>
            ) : (
              <div className="space-y-3">
                {myScheduled.map((sc) => (
                  <div
                    key={sc.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                        {sc.subject} — {sc.notion}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {sc.sessionDate} à {sc.sessionTime}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {sc.keyPoints}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900/90 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Mes Déclarations Récentes ({myLogs.length})
            </h2>
            {myLogs.length === 0 ? (
              <p className="text-xs text-slate-400">Aucune déclaration enregistrée.</p>
            ) : (
              <div className="space-y-2.5">
                {myLogs.map((l) => (
                  <div
                    key={l.id}
                    className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {l.subject}
                      </span>{' '}
                      • <span>{l.chapterOrNotion}</span>
                      <div className="text-[10px] text-slate-400 mt-0.5">{l.courseDate}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteSchoolLog(l.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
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
