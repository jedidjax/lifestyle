import React, { useEffect, useState } from 'react';
import { Check, GraduationCap, X } from 'lucide-react';
import { CLASS_LEVELS, STREAM_MAP, SUBJECTS } from '../data/curriculum';
import { StudentRecord, UserProfile } from '../types';

interface StudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: {
    firstName: string;
    lastName: string;
    classLevel: string;
    stream: string;
    teacherId: string;
    subjects: string[];
    parentPhone?: string;
    parentEmail?: string;
    notes?: string;
  }) => Promise<void>;
  teachers: UserProfile[];
  currentTeacherId: string;
  isAdmin?: boolean;
  editingStudent?: StudentRecord | null;
}

export const StudentModal: React.FC<StudentModalProps> = ({
  isOpen,
  onClose,
  onSave,
  teachers,
  currentTeacherId,
  isAdmin = false,
  editingStudent = null,
}) => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [classLevel, setClassLevel] = useState('Terminale C');
  const [stream, setStream] = useState('C');
  const [teacherId, setTeacherId] = useState(currentTeacherId);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(['Mathématiques']);
  const [parentPhone, setParentPhone] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingStudent) {
      setFirstName(editingStudent.firstName);
      setLastName(editingStudent.lastName);
      setClassLevel(editingStudent.classLevel);
      setStream(editingStudent.stream || STREAM_MAP[editingStudent.classLevel] || 'Général');
      setTeacherId(editingStudent.teacherId || currentTeacherId);
      setSelectedSubjects(editingStudent.subjects || ['Mathématiques']);
      setParentPhone(editingStudent.parentPhone || '');
      setParentEmail(editingStudent.parentEmail || '');
      setNotes(editingStudent.notes || '');
    } else {
      setFirstName('');
      setLastName('');
      setClassLevel('Terminale C');
      setStream('C');
      setTeacherId(currentTeacherId);
      setSelectedSubjects(['Mathématiques']);
      setParentPhone('');
      setParentEmail('');
      setNotes('');
    }
  }, [isOpen, editingStudent, currentTeacherId]);

  if (!isOpen) return null;

  const toggleSubject = (subName: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(subName) ? prev.filter((x) => x !== subName) : [...prev, subName]
    );
  };

  const handleClassChange = (val: string) => {
    setClassLevel(val);
    setStream(STREAM_MAP[val] || 'Général');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) return;
    await onSave({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      classLevel,
      stream: stream.trim() || 'Général',
      teacherId: teacherId || currentTeacherId,
      subjects: selectedSubjects.length > 0 ? selectedSubjects : ['Mathématiques'],
      parentPhone: parentPhone.trim() || undefined,
      parentEmail: parentEmail.trim() || undefined,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-xs">
              <GraduationCap className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {editingStudent ? "Modifier la fiche élève" : 'Nouvelle fiche élève'}
              </h2>
              <p className="text-[11px] text-slate-500">
                Renseignez le profil scolaire et les matières suivies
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
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Prénom *</label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nom *</label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Classe scolaire *
              </label>
              <select
                value={classLevel}
                onChange={(e) => handleClassChange(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                {CLASS_LEVELS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Filière</label>
              <input
                type="text"
                value={stream}
                onChange={(e) => setStream(e.target.value)}
                placeholder="Ex: C, D, S, LE..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50"
              />
            </div>
          </div>

          {isAdmin && teachers.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Enseignant assigné
              </label>
              <select
                value={teacherId}
                onChange={(e) => setTeacherId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value={currentTeacherId}>Direction / Admin</option>
                {teachers.map((t) => (
                  <option key={t.uid} value={t.uid}>
                    {t.name} ({t.subject || 'Général'})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Matières suivies *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {SUBJECTS.map((sub) => {
                const selected = selectedSubjects.includes(sub.name);
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => toggleSubject(sub.name)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold text-left flex items-center justify-between border transition-all cursor-pointer ${
                      selected
                        ? 'bg-indigo-50 border-indigo-300 text-indigo-900'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span>{sub.name}</span>
                    {selected && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Téléphone Parents
              </label>
              <input
                type="tel"
                value={parentPhone}
                onChange={(e) => setParentPhone(e.target.value)}
                placeholder="+33 6 00 00 00 00"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email Parents
              </label>
              <input
                type="email"
                value={parentEmail}
                onChange={(e) => setParentEmail(e.target.value)}
                placeholder="parent@email.com"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Notes pédagogiques / Profil
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Objectifs d'orientation, points d'attention..."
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
              {editingStudent ? 'Enregistrer les modifications' : 'Créer la fiche élève'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
