import React, { useEffect, useState } from 'react';
import { Calendar, X } from 'lucide-react';
import {
  MATH_CURRICULUM,
  SUBJECTS,
  SUBJECT_CURRICULUM,
} from '../data/curriculum';
import { NotionStatus, SessionRating, StudentRecord } from '../types';

interface SessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (
    data: {
      studentId: string;
      studentUid?: string;
      teacherId: string;
      date: string;
      durationMinutes: number;
      subjectId: string;
      chapter: string;
      notion: string;
      objective: string;
      contentWorked?: string;
      appreciation: string;
      rating: SessionRating;
    },
    notionStatus: NotionStatus['status']
  ) => Promise<void>;
  students: StudentRecord[];
  teacherId: string;
  defaultStudentId?: string;
}

export const SessionModal: React.FC<SessionModalProps> = ({
  isOpen,
  onClose,
  onSave,
  students,
  teacherId,
  defaultStudentId,
}) => {
  const [studentId, setStudentId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [subjectId, setSubjectId] = useState('maths');
  const [chapter, setChapter] = useState('');
  const [notion, setNotion] = useState('');
  const [objective, setObjective] = useState('');
  const [contentWorked, setContentWorked] = useState('');
  const [appreciation, setAppreciation] = useState('');
  const [notionStatus, setNotionStatus] = useState<NotionStatus['status']>('assimilated');

  const [understanding, setUnderstanding] = useState(16);
  const [autonomy, setAutonomy] = useState(15);
  const [methodology, setMethodology] = useState(16);
  const [engagement, setEngagement] = useState(17);
  const [progression, setProgression] = useState(16);

  const totalScore = understanding + autonomy + methodology + engagement + progression;

  useEffect(() => {
    if (!isOpen) return;
    setStudentId(defaultStudentId || students[0]?.id || '');
    setDate(new Date().toISOString().split('T')[0]);
    setDurationMinutes(90);
    setSubjectId('maths');
    setChapter('');
    setNotion('');
    setObjective('');
    setContentWorked('');
    setAppreciation('');
    setNotionStatus('assimilated');
    setUnderstanding(16);
    setAutonomy(15);
    setMethodology(16);
    setEngagement(17);
    setProgression(16);
  }, [isOpen, defaultStudentId, students]);

  if (!isOpen) return null;

  const subjectName = SUBJECTS.find((s) => s.id === subjectId)?.name || 'Mathématiques';
  const selectedStudent = students.find((s) => s.id === studentId);
  const classLevel = selectedStudent?.classLevel || 'Terminale C';
  const suggestions =
    subjectName === 'Mathématiques' && MATH_CURRICULUM[classLevel]
      ? MATH_CURRICULUM[classLevel]
      : SUBJECT_CURRICULUM[subjectName] || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId || !chapter.trim() || !notion.trim() || !objective.trim()) return;
    await onSave(
      {
        studentId,
        studentUid: selectedStudent?.uid,
        teacherId,
        date,
        durationMinutes,
        subjectId,
        chapter: chapter.trim(),
        notion: notion.trim(),
        objective: objective.trim(),
        contentWorked: contentWorked.trim(),
        appreciation: appreciation.trim(),
        rating: {
          understanding,
          autonomy,
          methodology,
          engagement,
          progression,
          calculatedScore: totalScore,
        },
      },
      notionStatus
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-xs">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Enregistrer une nouvelle séance
              </h2>
              <p className="text-[11px] text-slate-500">
                Cotation continue sur 5 critères (score /100) et suivi des notions
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Élève concerné *
              </label>
              <select
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                {students.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.firstName} {st.lastName} ({st.classLevel})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Date de la séance *
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Durée (minutes) *
              </label>
              <select
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value={45}>45 min</option>
                <option value={60}>1h (60 min)</option>
                <option value={90}>1h30 (90 min)</option>
                <option value={120}>2h (120 min)</option>
                <option value={180}>3h (180 min)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Matière *</label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                {SUBJECTS.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Chapitre du cours *
              </label>
              <input
                type="text"
                value={chapter}
                onChange={(e) => setChapter(e.target.value)}
                placeholder="Ex: Suites numériques"
                required
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Notion étudiée *
              </label>
              <input
                type="text"
                value={notion}
                onChange={(e) => setNotion(e.target.value)}
                placeholder="Ex: Convergence"
                required
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              />
            </div>
          </div>

          {suggestions.length > 0 && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
              <span className="text-[11px] font-bold text-slate-600 block">
                Suggestions programme ({classLevel}) :
              </span>
              <div className="flex flex-wrap gap-1.5">
                {suggestions.slice(0, 5).map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setChapter(item.chapter);
                      setNotion(item.notions[0] || item.chapter);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] text-slate-700 hover:border-indigo-400 cursor-pointer"
                  >
                    {item.chapter}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Objectif pédagogique *
            </label>
            <input
              type="text"
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              placeholder="Ex: Maîtriser le calcul des dérivées composées"
              required
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Statut d'assimilation de la notion
            </label>
            <select
              value={notionStatus}
              onChange={(e) => setNotionStatus(e.target.value as NotionStatus['status'])}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              <option value="studied">Étudiée</option>
              <option value="assimilated">Assimilée</option>
              <option value="to_reinforce">À renforcer</option>
            </select>
          </div>

          {/* 5 Criteria Rating /20 each => /100 */}
          <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-950">
                Cotation Pédagogique Continue
              </span>
              <span className="text-sm font-black font-mono text-indigo-700">
                Score : {totalScore} / 100
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {[
                { label: 'Compréhension (/20)', value: understanding, set: setUnderstanding },
                { label: 'Autonomie (/20)', value: autonomy, set: setAutonomy },
                { label: 'Méthodologie (/20)', value: methodology, set: setMethodology },
                { label: 'Engagement (/20)', value: engagement, set: setEngagement },
                { label: 'Progression (/20)', value: progression, set: setProgression },
              ].map((crit) => (
                <div key={crit.label} className="space-y-1">
                  <div className="flex justify-between">
                    <span className="font-semibold text-slate-700">{crit.label}</span>
                    <span className="font-mono font-bold text-indigo-700">{crit.value}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={20}
                    value={crit.value}
                    onChange={(e) => crit.set(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Appréciation et recommandations
            </label>
            <textarea
              rows={2}
              value={appreciation}
              onChange={(e) => setAppreciation(e.target.value)}
              placeholder="Points forts et axes de progression..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white resize-none"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
            >
              Enregistrer la séance
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
