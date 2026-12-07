import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Clock,
  Printer,
  Send,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SUBJECTS } from '../data/curriculum';
import {
  AssignmentSubmission,
  Evaluation,
  NotionStatus,
  StudentRecord,
} from '../types';
import { MathContent } from './MathContent';
import { httpJson } from '../utils/http';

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
  const { getAuthHeaders } = useAuth();
  const [selectedEval, setSelectedEval] = useState<Evaluation | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'todo' | 'submitted' | 'validated' | 'needs_revision'>('all');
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

  const filteredEvaluations = myEvaluations.filter((ev) => {
    const sub = getSubmission(ev.id);
    if (statusFilter === 'all') return true;
    if (statusFilter === 'todo') return !sub;
    return sub?.status === statusFilter;
  });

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

      const result = await httpJson('/api/generate-evaluation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({
          studentName: studentRecord
            ? `${studentRecord.firstName} ${studentRecord.lastName}`
            : 'Élève',
          classLevel: studentRecord?.classLevel || 'Terminale C',
          stream: studentRecord?.stream || 'C',
          subject: aiSubject,
          notionsToEvaluate: fallbackNotions.length > 0 ? fallbackNotions : ['Programme officiel'],
        }),
      });

      const data = result.data;
      if (!result.ok) {
        throw new Error(
          (data.error as string | undefined) || 'Erreur lors de la génération IA.'
        );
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
        title:
          typeof data.title === 'string' && data.title
            ? data.title
            : `Devoir d'entraînement - ${aiSubject}`,
        totalScore: Number(data.totalScore) || 20,
        deadline:
          typeof data.deadline === 'string' && data.deadline
            ? data.deadline
            : 'À rendre sous 48h',
        instructions:
          typeof data.instructions === 'string' && data.instructions
            ? data.instructions
            : 'Rédigez vos réponses de manière structurée et claire.',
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
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-[#159957] cursor-pointer print:hidden"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retour à mes devoirs</span>
        </button>

        <div className="bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="space-y-1">
              <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                {selectedEval.subject} · {selectedEval.classLevel}
              </div>
              <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                {selectedEval.title}
              </h1>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <span className="text-[11px] text-slate-400 block">Barème total</span>
              <span className="text-xl font-extrabold font-mono tabular-nums text-[#159957] dark:text-emerald-400">
                /{selectedEval.totalScore} pts
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/60 text-xs text-amber-900 dark:text-amber-200">
            <div className="flex items-center gap-2 font-semibold">
              <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Échéance de remise</span>
            </div>
            <span className="font-mono tabular-nums font-bold">
              {selectedEval.deadline || 'À rendre sous 48h'}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 text-xs space-y-1.5">
            <span className="font-bold text-slate-900 dark:text-white block">Consignes</span>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              {selectedEval.instructions}
            </p>
          </div>

          <div className="space-y-4">
            {selectedEval.exercises.map((ex, idx) => (
              <div
                key={ex.id || idx}
                className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3 bg-slate-50/40 dark:bg-slate-800/25"
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-xs font-bold text-[#159957] dark:text-emerald-400">
                    Exercice {idx + 1} · {ex.title}
                  </h3>
                  <span className="text-xs font-mono tabular-nums font-bold text-slate-700 dark:text-slate-300">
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
          <div className="p-5 rounded-2xl bg-[#EBF9F2]/60 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/50 space-y-4 print:hidden">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              Rendre ma correction (PDF ou photo de copie)
            </h3>

            {sub ? (
              <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <span className="font-bold text-slate-900 dark:text-white">
                    Statut de votre rendu
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 font-bold ${
                      sub.status === 'validated'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : sub.status === 'needs_revision'
                        ? 'text-rose-700 dark:text-rose-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {sub.status === 'validated' ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : sub.status === 'needs_revision' ? (
                      <AlertCircle className="w-4 h-4" />
                    ) : (
                      <Clock className="w-4 h-4" />
                    )}
                    <span>
                      {sub.status === 'validated'
                        ? 'Validé par le professeur'
                        : sub.status === 'needs_revision'
                        ? 'Révision demandée'
                        : 'Rendu · En attente de correction'}
                    </span>
                  </span>
                </div>

                <p className="text-slate-600 dark:text-slate-400 tabular-nums">
                  <strong>Date de soumission :</strong> {sub.submittedAt}
                </p>
                {sub.comment && (
                  <p className="text-slate-700 dark:text-slate-300">
                    <strong>Votre commentaire :</strong> {sub.comment}
                  </p>
                )}
                {sub.fileName && (
                  <div className="space-y-2">
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 flex items-center justify-between">
                      <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                        {sub.fileName}
                      </span>
                      {sub.fileSize && (
                        <span className="text-[11px] text-slate-400 font-mono tabular-nums">
                          {(sub.fileSize / 1024).toFixed(1)} Ko
                        </span>
                      )}
                    </div>
                    {sub.fileDataUrl?.startsWith('data:image/') && (
                      <img
                        src={sub.fileDataUrl}
                        alt={sub.fileName}
                        className="max-h-56 rounded-xl border border-slate-200 dark:border-slate-700 object-contain"
                      />
                    )}
                  </div>
                )}
                {sub.teacherFeedback && (
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-950 dark:text-emerald-200">
                    <strong>Appréciation du professeur :</strong> {sub.teacherFeedback}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {fileError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs">
                    {fileError}
                  </div>
                )}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Commentaire ou explications pour l&apos;enseignant
                  </label>
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Expliquez votre démarche ou posez une question..."
                    rows={3}
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#159957]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer inline-flex items-center gap-2">
                    <Upload className="w-4 h-4 text-[#159957]" />
                    <span>Téléverser un fichier (PDF, Image)</span>
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={handleFilePick}
                      className="hidden"
                    />
                  </label>
                  <label className="px-4 py-2.5 rounded-xl bg-[#159957] hover:bg-[#117E47] text-white text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-2">
                    <Camera className="w-4 h-4" />
                    <span>Prendre en photo</span>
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
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs flex items-center justify-between gap-2">
                    <span className="truncate">
                      Fichier prêt : <strong>{selectedFile.name}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedFile(null)}
                      className="text-rose-600 dark:text-rose-400 font-bold hover:underline cursor-pointer shrink-0"
                    >
                      Retirer
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  disabled={submittingWork || (!comment.trim() && !selectedFile)}
                  onClick={() => handleSendSubmission(selectedEval)}
                  className="w-full py-3 bg-[#159957] hover:bg-[#117E47] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors mt-2 cursor-pointer disabled:opacity-50"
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
              className="px-4 py-2 bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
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
      <div className="bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Mes devoirs & évaluations
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Générez des sujets d&apos;entraînement personnalisés et transmettez vos copies corrigées.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl self-start">
          {(
            [
              { id: 'all', label: 'Tous' },
              { id: 'todo', label: 'À rendre' },
              { id: 'submitted', label: 'Rendus' },
              { id: 'validated', label: 'Validés' },
              { id: 'needs_revision', label: 'À corriger' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-white dark:bg-slate-900 text-[#159957] dark:text-emerald-400 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* AI Evaluation Generator */}
      <form
        onSubmit={handleGenerateAiEvaluation}
        className="bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#159957] text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Générer un sujet d&apos;entraînement personnalisé
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Créez un devoir adapté à votre classe avec formules mathématiques et barème détaillé.
            </p>
          </div>
        </div>

        {aiError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200">
            {aiError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Matière
            </label>
            <select
              value={aiSubject}
              onChange={(e) => setAiSubject(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold"
            >
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Notions à évaluer (séparées par virgules)
            </label>
            <input
              type="text"
              value={aiNotionsInput}
              onChange={(e) => setAiNotionsInput(e.target.value)}
              placeholder="Ex: Suites numériques, Dérivation, Intégrales..."
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
            />
          </div>
          <div className="md:col-span-3 flex items-end">
            <button
              type="submit"
              disabled={aiGenerating}
              className="w-full h-10 rounded-xl bg-[#159957] hover:bg-[#117E47] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              <span>{aiGenerating ? 'Génération...' : 'Générer le sujet'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Evaluations List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredEvaluations.length === 0 ? (
          <div className="col-span-full p-8 bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-center text-slate-400 text-xs">
            Aucun devoir pour ce filtre. Utilisez le générateur ci-dessus pour vous entraîner à tout moment.
          </div>
        ) : (
          filteredEvaluations.map((ev) => {
            const sub = getSubmission(ev.id);
            return (
              <div
                key={ev.id}
                onClick={() => setSelectedEval(ev)}
                className="bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors cursor-pointer flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-emerald-700 dark:text-emerald-400">
                      {ev.subject} · {ev.classLevel}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${
                        sub?.status === 'validated'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : sub?.status === 'needs_revision'
                          ? 'text-rose-700 dark:text-rose-400'
                          : sub
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {sub?.status === 'validated' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : sub?.status === 'needs_revision' ? (
                        <AlertCircle className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {sub?.status === 'validated'
                          ? 'Validé'
                          : sub?.status === 'needs_revision'
                          ? 'À corriger'
                          : sub
                          ? 'Rendu'
                          : 'À rendre'}
                      </span>
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {ev.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {ev.instructions}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-mono tabular-nums">
                    {ev.deadline || 'À rendre sous 48h'}
                  </span>
                  <span className="font-bold text-[#159957] dark:text-emerald-400 tabular-nums">
                    Ouvrir ({ev.exercises.length} ex.) →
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
