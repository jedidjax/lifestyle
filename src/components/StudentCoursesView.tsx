import React, { useState } from 'react';
import { BookOpen, Eye, FileText, Search } from 'lucide-react';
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

  const sid = studentRecord?.id;
  const mySessions = sessions.filter((s) => !sid || s.studentId === sid);
  const myNotions = notionStatuses.filter((n) => !sid || n.studentId === sid);
  const myResources = resources.filter(
    (r) =>
      (!studentRecord || !r.classLevel || r.classLevel === studentRecord.classLevel) &&
      (subjectFilter === 'all' || r.subjectId === subjectFilter) &&
      (r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.chapter.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Mes Cours & Notions
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Retrouvez vos fiches PDF, chapitres étudiés et bilans de séances.
          </p>
        </div>

        <div className="flex gap-2">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher un cours..."
              className="pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            />
          </div>
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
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

      {/* Notions Grid */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-4">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-indigo-600" />
          <span>Suivi de mes Notions ({myNotions.length})</span>
        </h2>
        {myNotions.length === 0 ? (
          <p className="text-xs text-slate-400">
            Aucune notion enregistrée pour le moment.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {myNotions.map((n) => (
              <div
                key={n.id}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700 flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    {n.notion}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {n.subject} • {n.chapter}
                  </div>
                </div>
                <span
                  className={`text-[10px] px-2.5 py-1 rounded-full font-bold shrink-0 ${
                    n.status === 'assimilated'
                      ? 'bg-emerald-100 text-emerald-800'
                      : n.status === 'to_reinforce'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-blue-100 text-blue-800'
                  }`}
                >
                  {n.status === 'assimilated'
                    ? 'Assimilée'
                    : n.status === 'to_reinforce'
                    ? 'À renforcer'
                    : 'Étudiée'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Resources */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <FileText className="w-4 h-4 text-rose-500" />
          <span>Fiches & Supports de Cours PDF ({myResources.length})</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {myResources.length === 0 ? (
            <div className="col-span-full bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-xs text-slate-400">
              Aucun document PDF disponible pour le moment.
            </div>
          ) : (
            myResources.map((r) => (
              <div
                key={r.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold text-xs">
                    PDF
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {r.title}
                    </h3>
                    <p className="text-[11px] text-slate-500 truncate">{r.chapter}</p>
                  </div>
                </div>
                {r.description && (
                  <p className="text-xs text-slate-600 italic">{r.description}</p>
                )}
                <a
                  href={r.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  download={r.fileName}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Ouvrir le PDF</span>
                </a>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Sessions */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs space-y-3">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">
          Comptes-rendus de Séances ({mySessions.length})
        </h2>
        {mySessions.length === 0 ? (
          <p className="text-xs text-slate-400">Aucune séance effectuée pour le moment.</p>
        ) : (
          <div className="space-y-3">
            {mySessions.map((ses) => (
              <div
                key={ses.id}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700 space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between font-bold">
                  <span>
                    {ses.chapter} — {ses.notion}
                  </span>
                  <span className="font-mono text-emerald-600">
                    {ses.rating.calculatedScore}/100
                  </span>
                </div>
                <p className="text-slate-600 dark:text-slate-300">{ses.objective}</p>
                {ses.appreciation && (
                  <p className="text-slate-500 italic">« {ses.appreciation} »</p>
                )}
                <p className="text-[11px] text-slate-400">Date : {ses.date}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
