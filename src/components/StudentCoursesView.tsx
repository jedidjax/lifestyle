import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Eye,
  FileText,
  Search,
} from 'lucide-react';
import { SUBJECTS } from '../data/curriculum';
import { NotionStatus, PedagogicalSession, PdfResource, StudentRecord } from '../types';

interface StudentCoursesViewProps {
  studentRecord: StudentRecord | null;
  sessions: PedagogicalSession[];
  notionStatuses: NotionStatus[];
  resources: PdfResource[];
}

export const StudentCoursesView: React.FC<StudentCoursesViewProps> = ({
  studentRecord,
  sessions,
  notionStatuses,
  resources,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [notionFilter, setNotionFilter] = useState<'all' | 'assimilated' | 'to_reinforce' | 'studied'>('all');

  const sid = studentRecord?.id;
  const mySessions = sessions.filter((s) => !sid || s.studentId === sid);
  const myNotions = notionStatuses.filter((n) => !sid || n.studentId === sid);
  const filteredNotions = myNotions.filter(
    (n) => notionFilter === 'all' || n.status === notionFilter
  );

  const myResources = resources.filter(
    (r) =>
      (!studentRecord || !r.classLevel || r.classLevel === studentRecord.classLevel) &&
      (subjectFilter === 'all' || r.subjectId === subjectFilter) &&
      (r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.chapter.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Mes cours & notions
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Retrouvez vos supports PDF, le niveau de maîtrise des notions et vos bilans de séances.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher un support..."
              className="h-10 pl-9 pr-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-[#159957]"
            />
          </div>
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="h-10 px-3 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-[#159957]"
          >
            <option value="all">Toutes matières</option>
            {SUBJECTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Notions Tracking */}
      <section className="bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#159957]" />
            <span>Suivi de mes notions ({myNotions.length})</span>
          </h2>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl self-start">
            {(
              [
                { id: 'all', label: 'Toutes' },
                { id: 'assimilated', label: 'Assimilées' },
                { id: 'to_reinforce', label: 'À renforcer' },
                { id: 'studied', label: 'Étudiées' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setNotionFilter(tab.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  notionFilter === tab.id
                    ? 'bg-white dark:bg-slate-900 text-[#159957] dark:text-emerald-400 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredNotions.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">
            Aucune notion enregistrée pour ce filtre.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredNotions.map((n) => (
              <div
                key={n.id}
                className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {n.notion}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {n.subject} <span aria-hidden="true">·</span> {n.chapter}
                  </div>
                </div>

                <div className="shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold">
                  {n.status === 'assimilated' ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span className="text-emerald-700 dark:text-emerald-400">Assimilée</span>
                    </>
                  ) : n.status === 'to_reinforce' ? (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <span className="text-amber-700 dark:text-amber-400">À renforcer</span>
                    </>
                  ) : (
                    <>
                      <BookOpen className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      <span className="text-sky-700 dark:text-sky-400">Étudiée</span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Resources */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#159957]" />
            <span>Fiches & supports de cours PDF ({myResources.length})</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {myResources.length === 0 ? (
            <div className="col-span-full bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-8 text-center text-xs text-slate-400">
              Aucun document PDF disponible pour le moment.
            </div>
          ) : (
            myResources.map((r) => {
              const subjectName = SUBJECTS.find((s) => s.id === r.subjectId)?.name || 'Cours';
              return (
                <div
                  key={r.id}
                  className="bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between gap-4 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold text-xs shrink-0">
                        PDF
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                          {subjectName} · {(r.fileSize / 1024).toFixed(0)} Ko
                        </div>
                        <h3 className="text-xs font-bold text-slate-900 dark:text-white truncate mt-0.5">
                          {r.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {r.chapter}
                        </p>
                      </div>
                    </div>
                    {r.description && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                        {r.description}
                      </p>
                    )}
                  </div>

                  <a
                    href={r.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    download={r.fileName}
                    className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-[#159957] hover:text-white text-slate-800 dark:text-slate-200 text-xs font-bold transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Ouvrir le PDF</span>
                  </a>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Sessions */}
      <section className="bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800">
          Comptes-rendus de séances ({mySessions.length})
        </h2>
        {mySessions.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">
            Aucune séance effectuée pour le moment.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {mySessions.map((ses) => (
              <div key={ses.id} className="py-4 first:pt-1 last:pb-1 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {ses.chapter} <span className="text-slate-400 font-normal">·</span> {ses.notion}
                  </span>
                  <span className="font-mono tabular-nums font-bold text-[#159957] dark:text-emerald-400 shrink-0">
                    {ses.rating.calculatedScore}/100
                  </span>
                </div>
                <p className="text-slate-600 dark:text-slate-300">{ses.objective}</p>
                {ses.appreciation && (
                  <p className="text-slate-500 dark:text-slate-400 italic">« {ses.appreciation} »</p>
                )}
                <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                  {ses.date} · {ses.durationMinutes} min
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
