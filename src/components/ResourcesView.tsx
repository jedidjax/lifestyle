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
      <div className="bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Bibliothèque de ressources PDF
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {filtered.length} support(s) pédagogique(s) disponible(s)
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenUploadPdf}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#159957] hover:bg-[#117E47] text-white shadow-xs transition-colors cursor-pointer whitespace-nowrap"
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
            className="w-full h-10 pl-10 pr-4 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131C]/95 text-slate-900 dark:text-white focus:outline-none focus:border-[#159957]"
          />
        </div>

        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="h-10 px-3 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131C]/95 text-slate-700 dark:text-slate-200"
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
          <div className="col-span-full bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-12 text-center text-slate-400 space-y-2">
            <FileText className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Aucune ressource disponible
            </p>
            <p className="text-[11px] text-slate-400">
              Téléversez un document PDF pour débuter la bibliothèque de cours.
            </p>
          </div>
        ) : (
          filtered.map((res) => {
            const st = students.find((x) => x.id === res.studentId);
            const subjectName =
              SUBJECTS.find((s) => s.id === res.subjectId)?.name || 'Sciences';
            const dateStr =
              typeof res.uploadedAt === 'string'
                ? res.uploadedAt.split('T')[0]
                : (res.uploadedAt as unknown as { toDate?: () => Date })?.toDate
                ? (res.uploadedAt as unknown as { toDate: () => Date })
                    .toDate()
                    .toISOString()
                    .split('T')[0]
                : '';
            return (
              <div
                key={res.id}
                className="bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold text-xs shrink-0">
                      PDF
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                        {subjectName} · {res.classLevel || 'Tous niveaux'}
                      </div>
                      <h3 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1 mt-0.5">
                        {res.title}
                      </h3>
                    </div>
                  </div>

                  <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
                    <p>
                      <strong className="text-slate-700 dark:text-slate-300">Chapitre :</strong>{' '}
                      {res.chapter}
                    </p>
                    {st && (
                      <p className="text-[#159957] dark:text-emerald-400 font-medium">
                        Assigné à : {st.firstName} {st.lastName}
                      </p>
                    )}
                    {res.isHomework && (
                      <p className="text-amber-700 dark:text-amber-400 font-semibold">
                        Travail à faire · À rendre sous {res.deadlineDays || 7} j
                      </p>
                    )}
                    {res.description && (
                      <p className="text-slate-600 dark:text-slate-300 italic line-clamp-2 pt-0.5">
                        « {res.description} »
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-mono tabular-nums text-[11px]">
                    {(res.fileSize / 1024).toFixed(0)} Ko{dateStr ? ` · ${dateStr}` : ''}
                  </span>
                  <a
                    href={res.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    download={res.fileName}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-[#159957] hover:text-white text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Consulter</span>
                  </a>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
