import React, { useRef, useState } from 'react';
import { FileText, Upload, X } from 'lucide-react';
import { CLASS_LEVELS, STREAM_MAP, SUBJECTS } from '../data/curriculum';
import { StudentRecord } from '../types';

interface PdfUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: {
    teacherId: string;
    studentId?: string;
    studentUid?: string;
    title: string;
    chapter: string;
    subjectId: string;
    classLevel?: string;
    stream?: string;
    fileUrl: string;
    fileName: string;
    fileSize: number;
    description?: string;
    isHomework?: boolean;
    deadlineDays?: number;
  }) => Promise<void>;
  teacherId: string;
  students: StudentRecord[];
}

export const PdfUploadModal: React.FC<PdfUploadModalProps> = ({
  isOpen,
  onClose,
  onSave,
  teacherId,
  students,
}) => {
  const [title, setTitle] = useState('');
  const [chapter, setChapter] = useState('');
  const [subjectId, setSubjectId] = useState('maths');
  const [classLevel, setClassLevel] = useState('Terminale C');
  const [studentId, setStudentId] = useState('');
  const [description, setDescription] = useState('');
  const [isHomework, setIsHomework] = useState(false);
  const [deadlineDays, setDeadlineDays] = useState(3);
  const [selectedFile, setSelectedFile] = useState<{
    name: string;
    size: number;
    dataUrl: string;
  } | null>(null);
  const [externalUrl, setExternalUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const processFile = (file: File) => {
    setError(null);
    if (file.size > 520 * 1024) {
      setError(
        'Le fichier PDF dépasse 500 Ko pour le stockage direct. Veuillez fournir un lien PDF ou un fichier inférieur à 500 Ko.'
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
        if (!title) {
          setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/_/g, ' '));
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim() || !chapter.trim()) return;
    const finalUrl = selectedFile?.dataUrl || externalUrl.trim();
    if (!finalUrl) {
      setError('Veuillez choisir un fichier PDF (<= 500 Ko) ou saisir une URL de document.');
      return;
    }

    const targetStudent = students.find((s) => s.id === studentId);
    await onSave({
      teacherId,
      studentId: studentId || undefined,
      studentUid: targetStudent?.uid,
      title: title.trim(),
      chapter: chapter.trim(),
      subjectId,
      classLevel,
      stream: STREAM_MAP[classLevel] || 'Général',
      fileName: selectedFile?.name || `${title.replace(/\s+/g, '_')}.pdf`,
      fileSize: selectedFile?.size || 1024,
      fileUrl: finalUrl,
      description: description.trim() || undefined,
      isHomework: isHomework || undefined,
      deadlineDays: isHomework ? deadlineDays : undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-xs">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Téléverser une ressource PDF
              </h2>
              <p className="text-[11px] text-slate-500">Fiches d'exercices, cours et devoirs</p>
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
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {error}
            </div>
          )}

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setIsDragging(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const f = e.dataTransfer.files?.[0];
              if (f) processFile(f);
            }}
            onClick={() => fileRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
              isDragging
                ? 'border-emerald-500 bg-emerald-50/50'
                : selectedFile
                ? 'border-emerald-300 bg-emerald-50/20'
                : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
            }`}
          >
            <input
              type="file"
              ref={fileRef}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) processFile(f);
              }}
              accept=".pdf,application/pdf"
              className="hidden"
            />
            {selectedFile ? (
              <div className="flex items-center justify-center gap-3 text-emerald-800">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
                  <FileText className="w-5 h-5 text-emerald-700" />
                </div>
                <div className="text-left">
                  <p className="text-xs font-bold truncate max-w-xs">{selectedFile.name}</p>
                  <p className="text-[11px] text-emerald-600">
                    {(selectedFile.size / 1024).toFixed(0)} Ko • Fichier prêt
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800">
                    Cliquez pour choisir un PDF (max 500 Ko)
                  </span>
                  <span className="text-xs text-slate-500 block">
                    ou glissez-déposez le fichier ici
                  </span>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Ou lien URL du document PDF
            </label>
            <input
              type="url"
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Titre du document *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Fiche méthode — Dérivation et extremums"
              required
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Matière *
              </label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Classe ciblée *
              </label>
              <select
                value={classLevel}
                onChange={(e) => setClassLevel(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                {CLASS_LEVELS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Chapitre *
              </label>
              <input
                type="text"
                value={chapter}
                onChange={(e) => setChapter(e.target.value)}
                placeholder="Ex: Électromagnétisme"
                required
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Associer à un élève (Optionnel)
              </label>
              <select
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="">Ressource générale (Tous les élèves)</option>
                {students.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.firstName} {st.lastName} ({st.classLevel})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description ou consignes d'utilisation
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Indications pédagogiques pour l'élève..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white resize-none"
            />
          </div>

          <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200/80 space-y-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isHomework}
                onChange={(e) => setIsHomework(e.target.checked)}
                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-xs font-bold text-slate-900">
                Marquer comme « Travail à faire » (Devoir à rendre)
              </span>
            </label>

            {isHomework && (
              <div className="space-y-1.5 pl-6">
                <label className="block text-[11px] font-semibold text-slate-700">
                  Durée pour rendre le devoir (Maximum 1 semaine / 7 jours) *
                </label>
                <select
                  value={deadlineDays}
                  onChange={(e) => setDeadlineDays(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs rounded-xl border border-amber-300 bg-white text-slate-900"
                >
                  {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                    <option key={d} value={d}>
                      {d} jour{d > 1 ? 's' : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}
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
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer"
            >
              Enregistrer le document
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
