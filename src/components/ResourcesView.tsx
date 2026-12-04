import React, { useState } from 'react';
import { Eye, FileText, Plus, Search } from 'lucide-react';
import { SUBJECTS } from '../data/curriculum';
import { PdfResource, StudentRecord } from '../types';

interface ResourcesViewProps {
  resources: PdfResource[];
  students: StudentRecord[];
  onOpenUploadPdf: () => void;
}

export const ResourcesView: React.FC<ResourcesViewProps> = ({
  resources,
  students,
  onOpenUploadPdf,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');

  const filtered = resources.filter((r) => {
    const matchText =
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.chapter.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.description && r.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchSubject = subjectFilter === 'all' || r.subjectId === subjectFilter;
    return matchText && matchSubject;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Bibliothèque de Ressources PDF
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {filtered.length} support(s) pédagogique(s) disponible(s)
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenUploadPdf}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Ajouter un PDF</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher par titre ou chapitre..."
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white text-slate-700"
        >
          <option value="all">Toutes les disciplines</option>
          {SUBJECTS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-400 space-y-2 shadow-2xs">
            <FileText className="w-8 h-8 mx-auto text-slate-300" />
            <p className="text-xs font-semibold text-slate-600">Aucune ressource disponible</p>
            <p className="text-[11px] text-slate-400">
              Téléversez un document PDF pour débuter la bibliothèque de cours.
            </p>
          </div>
        ) : (
          filtered.map((res) => {
            const st = students.find((x) => x.id === res.studentId);
            const subjectName =
              SUBJECTS.find((s) => s.id === res.subjectId)?.name || 'Sciences';
            return (
              <div
                key={res.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold text-xs shrink-0 ring-1 ring-rose-200/60">
                        PDF
                      </div>
                      <div>
                        <span className="text-[10px] px-2 py-0.5 rounded-md font-bold bg-slate-100 text-slate-700">
                          {subjectName}
                        </span>
                        <h3 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1 mt-1">
                          {res.title}
                        </h3>
                      </div>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-500 space-y-1">
                    <p>
                      <strong>Chapitre :</strong> {res.chapter}
                    </p>
                    <p>
                      <strong>Niveau :</strong> {res.classLevel || 'Tous niveaux'} (
                      {res.stream || 'Général'})
                    </p>
                    {st && (
                      <p className="text-indigo-600 font-medium">
                        Assigné à : {st.firstName} {st.lastName}
                      </p>
                    )}
                    {res.isHomework && (
                      <div className="pt-1">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                          Travail à faire (À rendre en {res.deadlineDays || 7}j)
                        </span>
                      </div>
                    )}
                    {res.description && (
                      <p className="text-slate-600 italic line-clamp-2 pt-1">
                        « {res.description} »
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">
                    {(res.fileSize / 1024).toFixed(0)} Ko •{' '}
                    {typeof res.uploadedAt === 'string'
                      ? res.uploadedAt.split('T')[0]
                      : (res.uploadedAt as unknown as { toDate?: () => Date })?.toDate
                      ? (res.uploadedAt as unknown as { toDate: () => Date })
                          .toDate()
                          .toISOString()
                          .split('T')[0]
                      : ''}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <a
                      href={res.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      download={res.fileName}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1 transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Consulter</span>
                    </a>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
