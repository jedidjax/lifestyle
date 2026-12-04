import React, { useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Clock,
  Printer,
  Send,
  Sparkles,
  Upload,
} from 'lucide-react';
import { SUBJECTS } from '../data/curriculum';
import {
  AssignmentSubmission,
  Evaluation,
  NotionStatus,
  StudentRecord,
} from '../types';
import { MathContent } from './MathContent';

interface StudentAssignmentsViewProps {
  studentRecord: StudentRecord | null;
  studentUid: string;
  evaluations: Evaluation[];
  submissions: AssignmentSubmission[];
  notionStatuses: NotionStatus[];
  onSaveEvaluation: (evalData: Omit<Evaluation, 'id' | 'createdAt'>) => Promise<Evaluation | null>;
  onSubmitAssignment: (data: {
    evaluationId: string;
    teacherId?: string;
    comment: string;
    fileName?: string;
    fileSize?: number;
    fileDataUrl?: string;
  }) => Promise<void>;
}

export const StudentAssignmentsView: React.FC<StudentAssignmentsViewProps> = ({
  studentRecord,
  studentUid,
  evaluations,
  submissions,
  notionStatuses,
  onSaveEvaluation,
  onSubmitAssignment,
}) => {
  const [selectedEval, setSelectedEval] = useState<Evaluation | null>(null);
  const [aiSubject, setAiSubject] = useState(SUBJECTS[0]?.name || 'Mathématiques');
  const [aiNotionsInput, setAiNotionsInput] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [comment, setComment] = useState('');
  const [selectedFile, setSelectedFile] = useState<{
    name: string;
    size: number;
    dataUrl: string;
  } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submittingWork, setSubmittingWork] = useState(false);

  const sid = studentRecord?.id || studentUid;
  const myEvaluations = evaluations.filter(
    (e) => e.studentId === sid || e.studentUid === studentUid
  );
  const myNotions = notionStatuses.filter(
    (n) => n.studentId === sid || n.studentUid === studentUid
  );

  const getSubmission = (evalId: string) =>
    submissions.find(
      (s) => s.evaluationId === evalId && s.studentUid === studentUid
    );

  const handleGenerateAiEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiError(null);
    setAiGenerating(true);
    try {
      const notionsList = aiNotionsInput
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);
      const fallbackNotions =
        notionsList.length > 0
          ? notionsList
          : myNotions.slice(0, 4).map((n) => n.notion);

      const response = await fetch('/api/generate-evaluation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName: studentRecord
            ? `${studentRecord.firstName} ${studentRecord.lastName}`
            : 'Élève',
          classLevel: studentRecord?.classLevel || 'Terminale C',
          stream: studentRecord?.stream || 'C',
          subject: aiSubject,
          notions: fallbackNotions.length > 0 ? fallbackNotions : ['Programme officiel'],
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Erreur lors de la génération IA.');
      }

      const saved = await onSaveEvaluation({
        studentId: sid,
        studentUid,
        studentName: studentRecord
          ? `${studentRecord.firstName} ${studentRecord.lastName}`
          : undefined,
        teacherId: studentRecord?.teacherId || studentUid,
        classLevel: studentRecord?.classLevel || 'Terminale C',
        stream: studentRecord?.stream || 'Général',
        subject: aiSubject,
        notionsEvaluated: fallbackNotions,
        title: data.title || `Devoir d'entraînement - ${aiSubject}`,
        totalScore: Number(data.totalScore) || 20,
        deadline: data.deadline || 'À rendre sous 48h',
        instructions:
          data.instructions ||
          'Rédigez vos réponses de manière structurée et claire.',
        exercises: Array.isArray(data.exercises) ? data.exercises : [],
      });

      if (saved) {
        setSelectedEval(saved);
        setAiNotionsInput('');
      }
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Impossible de générer le devoir pour le moment.'
      );
    } finally {
      setAiGenerating(false);
    }
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 520 * 1024) {
      setFileError(
        'Le fichier dépasse 500 Ko. Veuillez compresser l’image ou le PDF avant de le joindre.'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSelectedFile({
          name: file.name,
          size: file.size,
          dataUrl: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSendSubmission = async (evalItem: Evaluation) => {
    setSubmittingWork(true);
    try {
      await onSubmitAssignment({
        evaluationId: evalItem.id,
        teacherId: evalItem.teacherId,
        comment: comment.trim(),
        fileName: selectedFile?.name,
        fileSize: selectedFile?.size,
        fileDataUrl: selectedFile?.dataUrl,
      });
      setComment('');
      setSelectedFile(null);
    } finally {
      setSubmittingWork(false);
    }
  };

  if (selectedEval) {
    const sub = getSubmission(selectedEval.id);
    return (
      <div className="space-y-6 animate-in fade-in duration-200">
        <button
          type="button"
          onClick={() => setSelectedEval(null)}
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer print:hidden"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retour à mes devoirs</span>
        </button>

        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                {selectedEval.subject} • {selectedEval.classLevel}
              </span>
              <h1 className="text-xl font-black text-slate-900 dark:text-white mt-2">
                {selectedEval.title}
              </h1>
            </div>
            <div className="text-right">
              <span className="text-[11px] text-slate-400 block">Barème total</span>
              <span className="text-xl font-black font-mono text-indigo-700">
                /{selectedEval.totalScore} pts
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>
                <strong>Temps limite :</strong> Échéance de remise
              </span>
            </div>
            <span className="font-mono bg-white dark:bg-slate-900 px-2 py-0.5 rounded border border-amber-200">
              {selectedEval.deadline || 'À rendre sous 48h'}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs space-y-2">
            <span className="font-bold text-slate-900 dark:text-white block">Consignes :</span>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              {selectedEval.instructions}
            </p>
          </div>

          <div className="space-y-6">
            {selectedEval.exercises.map((ex, idx) => (
              <div
                key={ex.id || idx}
                className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3 bg-slate-50/40 dark:bg-slate-800/20"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                    Exercice {idx + 1} : {ex.title}
                  </h3>
                  <span className="text-xs font-mono font-bold bg-indigo-50 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-200 px-2 py-0.5 rounded">
                    {ex.points} pts
                  </span>
                </div>
                <div className="text-xs text-slate-800 dark:text-slate-200">
                  <MathContent content={ex.statement} />
                </div>
              </div>
            ))}
          </div>

          {/* Submission Box */}
          <div className="p-5 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900 space-y-4 print:hidden">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-900 dark:text-indigo-300">
              Rendre ma correction (Téléverser un document ou filmer une photo)
            </h3>

            {sub ? (
              <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 dark:text-white">
                    Statut de votre correction :
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-full font-bold text-[10px] ${
                      sub.status === 'validated'
                        ? 'bg-emerald-100 text-emerald-800'
                        : sub.status === 'needs_revision'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {sub.status === 'validated'
                      ? 'Validé par le professeur'
                      : sub.status === 'needs_revision'
                      ? 'À corriger (Révision demandée)'
                      : 'Rendu - En attente de validation'}
                  </span>
                </div>
                <p className="text-slate-600 dark:text-slate-400">
                  <strong>Date de soumission :</strong> {sub.submittedAt}
                </p>
                {sub.comment && (
                  <p className="text-slate-700 dark:text-slate-300">
                    <strong>Votre commentaire :</strong> {sub.comment}
                  </p>
                )}
                {sub.fileName && (
                  <div className="p-2 rounded bg-slate-100 dark:bg-slate-800 flex items-center justify-between">
                    <span className="truncate font-medium">{sub.fileName}</span>
                    {sub.fileSize && (
                      <span className="text-[10px] text-slate-400">
                        ({(sub.fileSize / 1024).toFixed(1)} Ko)
                      </span>
                    )}
                  </div>
                )}
                {sub.teacherFeedback && (
                  <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900">
                    <strong>Appréciation du professeur :</strong> {sub.teacherFeedback}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {fileError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                    {fileError}
                  </div>
                )}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Commentaire ou explications pour l'enseignant :
                  </label>
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Expliquez votre démarche ou posez une question..."
                    rows={3}
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition-colors cursor-pointer inline-flex items-center gap-2 shadow-xs">
                    <Upload className="w-4 h-4 text-indigo-600" />
                    <span>Téléverser un fichier (PDF, Image)</span>
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={handleFilePick}
                      className="hidden"
                    />
                  </label>
                  <label className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-2 shadow-xs">
                    <Camera className="w-4 h-4" />
                    <span>Filmer / Prendre en photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleFilePick}
                      className="hidden"
                    />
                  </label>
                </div>

                {selectedFile && (
                  <div className="p-3 rounded-xl bg-white border border-emerald-200 text-emerald-900 text-xs flex items-center justify-between">
                    <span>
                      Fichier prêt à être rendu : <strong>{selectedFile.name}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedFile(null)}
                      className="text-rose-600 font-bold hover:underline cursor-pointer"
                    >
                      Retirer
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  disabled={submittingWork || (!comment.trim() && !selectedFile)}
                  onClick={() => handleSendSubmission(selectedEval)}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition-colors mt-2 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {submittingWork
                      ? 'Envoi en cours...'
                      : "Transmettre ma correction à l'enseignant"}
                  </span>
                </button>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimer le devoir</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Mes Devoirs & Évaluations IA
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Générez des devoirs sur-mesure sur vos notions et remettez vos corrections.
        </p>
      </div>

      {/* AI Evaluation Generator */}
      <form
        onSubmit={handleGenerateAiEvaluation}
        className="bg-gradient-to-br from-indigo-50 via-emerald-50/50 to-white dark:from-slate-900 dark:to-slate-900 rounded-3xl border border-indigo-200/70 dark:border-slate-800 p-6 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Générateur d'Évaluation Interactive (IA Gemini)
            </h2>
            <p className="text-xs text-slate-500">
              Créez un sujet complet adapté à votre classe avec formules mathématiques et barème.
            </p>
          </div>
        </div>

        {aiError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
            {aiError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4">
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
              Matière
            </label>
            <select
              value={aiSubject}
              onChange={(e) => setAiSubject(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
            >
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-5">
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
              Notions à évaluer (séparées par virgules)
            </label>
            <input
              type="text"
              value={aiNotionsInput}
              onChange={(e) => setAiNotionsInput(e.target.value)}
              placeholder="Ex: Suites numériques, Dérivation, Intégrales..."
              className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs"
            />
          </div>
          <div className="md:col-span-3 flex items-end">
            <button
              type="submit"
              disabled={aiGenerating}
              className="w-full h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>{aiGenerating ? 'Génération...' : 'Générer le sujet'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Evaluations List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {myEvaluations.length === 0 ? (
          <div className="col-span-2 p-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-center text-slate-400 text-xs">
            Aucun devoir ou exercice assigné pour le moment. Utilisez le générateur IA ci-dessus pour vous entraîner à tout moment !
          </div>
        ) : (
          myEvaluations.map((ev) => {
            const sub = getSubmission(ev.id);
            return (
              <div
                key={ev.id}
                onClick={() => setSelectedEval(ev)}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs hover:border-indigo-300 transition-all cursor-pointer flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                      {ev.subject} • {ev.classLevel}
                    </span>
                    <span
                      className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold ${
                        sub?.status === 'validated'
                          ? 'bg-emerald-100 text-emerald-800'
                          : sub?.status === 'needs_revision'
                          ? 'bg-rose-100 text-rose-800'
                          : sub
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {sub?.status === 'validated'
                        ? 'Validé'
                        : sub?.status === 'needs_revision'
                        ? 'À corriger'
                        : sub
                        ? 'Rendu'
                        : 'Non rendu'}
                    </span>
                  </div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    {ev.title}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-2">{ev.instructions}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                    <Clock className="w-3 h-3 text-amber-500" />{' '}
                    {ev.deadline || 'À rendre sous 48h'}
                  </span>
                  <span className="font-bold text-indigo-600 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Ouvrir ({ev.exercises.length} ex.)
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
