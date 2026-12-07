import React, { useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Filter,
  List,
  Plus,
} from 'lucide-react';
import { SUBJECTS } from '../data/curriculum';
import { PedagogicalSession, StudentRecord } from '../types';

interface SessionsViewProps {
  sessions: PedagogicalSession[];
  students: StudentRecord[];
  onSelectStudent: (student: StudentRecord) => void;
  onOpenNewSession: () => void;
}

const MONTHS_FR = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
];

export const SessionsView: React.FC<SessionsViewProps> = ({
  sessions,
  students,
  onSelectStudent,
  onOpenNewSession,
}) => {
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [studentFilter, setStudentFilter] = useState('all');
  const [currentDate, setCurrentDate] = useState(() => new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const leadingEmpty = (firstDayOfMonth + 6) % 7;

  const todayIso = new Date().toISOString().split('T')[0];

  const filteredSessions = sessions.filter((s) => {
    const matchSubject = subjectFilter === 'all' || s.subjectId === subjectFilter;
    const matchStudent = studentFilter === 'all' || s.studentId === studentFilter;
    return matchSubject && matchStudent;
  });

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const monthSessionCount = filteredSessions.filter((s) => {
    const [y, m] = s.date.split('-').map(Number);
    return y === year && m === month + 1;
  }).length;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Séances pédagogiques
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {filteredSessions.length} séance(s) enregistrée(s)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                viewMode === 'calendar'
                  ? 'bg-white dark:bg-slate-900 text-[#159957] dark:text-emerald-400 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Calendrier</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-slate-900 text-[#159957] dark:text-emerald-400 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Liste</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenNewSession}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#159957] hover:bg-[#117E47] text-white shadow-xs transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Nouvelle séance</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
              Élève
            </label>
            <select
              value={studentFilter}
              onChange={(e) => setStudentFilter(e.target.value)}
              className="w-full h-10 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="all">Tous les élèves</option>
              {students.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.firstName} {st.lastName} ({st.classLevel})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
              Discipline
            </label>
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="w-full h-10 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="all">Toutes les matières</option>
              {SUBJECTS.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1 flex items-center gap-1">
            <Filter className="w-3 h-3" /> Matières :
          </span>
          <button
            type="button"
            onClick={() => setSubjectFilter('all')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              subjectFilter === 'all'
                ? 'bg-[#159957] text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            Toutes ({sessions.length})
          </button>
          {SUBJECTS.map((sub) => {
            const count = sessions.filter((s) => s.subjectId === sub.id).length;
            if (count === 0 && subjectFilter !== sub.id) return null;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSubjectFilter(sub.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer tabular-nums ${
                  subjectFilter === sub.id
                    ? 'bg-[#159957] text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <span>{sub.name}</span>
                <span className="opacity-75">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {viewMode === 'calendar' ? (
        <div className="bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white capitalize flex items-center gap-2">
                <span>
                  {MONTHS_FR[month]} {year}
                </span>
                <span className="text-xs font-semibold text-[#159957] dark:text-emerald-400 tabular-nums normal-case">
                  · {monthSessionCount} séance(s) ce mois
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Vue mensuelle des séances passées et planifiées.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentDate(new Date())}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Aujourd&apos;hui
              </button>
              <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={prevMonth}
                  className="p-2 hover:bg-slate-200/60 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  aria-label="Mois précédent"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="w-px bg-slate-200 dark:bg-slate-700 h-4" />
                <button
                  type="button"
                  onClick={nextMonth}
                  className="p-2 hover:bg-slate-200/60 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  aria-label="Mois suivant"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-slate-500 dark:text-slate-400 pb-1">
            <div>Lun</div>
            <div>Mar</div>
            <div>Mer</div>
            <div>Jeu</div>
            <div>Ven</div>
            <div>Sam</div>
            <div>Dim</div>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: leadingEmpty }).map((_, idx) => (
              <div
                key={`empty-${idx}`}
                className="min-h-[108px] bg-slate-50/40 dark:bg-slate-900/30 rounded-xl border border-slate-100/60 dark:border-slate-800/40 opacity-40"
              />
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(
                2,
                '0'
              )}`;
              const daySessions = filteredSessions.filter((s) => s.date === iso);
              const isToday = iso === todayIso;

              return (
                <div
                  key={iso}
                  className={`min-h-[116px] rounded-xl border p-2 flex flex-col justify-between transition-colors ${
                    isToday
                      ? 'border-[#159957] bg-emerald-50/40 dark:bg-emerald-950/20'
                      : daySessions.length > 0
                      ? 'border-emerald-200 dark:border-emerald-900/60 bg-white dark:bg-slate-900/80'
                      : 'border-slate-200/70 dark:border-slate-800 bg-white/70 dark:bg-slate-900/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-bold tabular-nums w-6 h-6 rounded-full flex items-center justify-center ${
                        isToday ? 'bg-[#159957] text-white' : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {day}
                    </span>
                    {daySessions.length > 0 && (
                      <span className="text-[10px] font-bold font-mono tabular-nums text-[#159957] dark:text-emerald-400">
                        {daySessions.length}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5 mt-1.5 overflow-y-auto max-h-[85px] pr-0.5">
                    {daySessions.map((ses) => {
                      const st = students.find((x) => x.id === ses.studentId);
                      const isFuture = ses.date >= todayIso;
                      return (
                        <div
                          key={ses.id}
                          onClick={() => st && onSelectStudent(st)}
                          className={`text-[10px] p-1.5 rounded-lg border truncate cursor-pointer transition-colors ${
                            isFuture
                              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 font-semibold'
                              : 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200/80 dark:border-emerald-900 text-emerald-950 dark:text-emerald-200'
                          }`}
                          title={`${ses.chapter} - ${
                            st ? `${st.firstName} ${st.lastName}` : ''
                          } (${ses.rating.calculatedScore}/100)`}
                        >
                          <div className="font-bold truncate">
                            {st ? `${st.firstName}: ` : ''}
                            {ses.chapter}
                          </div>
                          <div className="text-[9px] text-slate-500 dark:text-slate-400 flex items-center justify-between mt-0.5 tabular-nums">
                            <span className="font-medium">
                              {isFuture ? 'Prévue' : `${ses.rating.calculatedScore}/100`}
                            </span>
                            <span>{ses.durationMinutes}m</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#159957] inline-block" />
              <span>Aujourd&apos;hui</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 inline-block" />
              <span>Séance prévue</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 inline-block" />
              <span>Séance cotée</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#0D131C]/95 rounded-2xl border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          {filteredSessions.length === 0 ? (
            <div className="p-12 text-center text-slate-400 space-y-2">
              <Calendar className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Aucune séance trouvée
              </p>
              <p className="text-[11px] text-slate-400">
                Modifiez vos filtres ou enregistrez une nouvelle séance.
              </p>
            </div>
          ) : (
            filteredSessions.map((ses) => {
              const st = students.find((x) => x.id === ses.studentId);
              const subName =
                SUBJECTS.find((s) => s.id === ses.subjectId)?.name || ses.subjectId;
              const isFuture = ses.date >= todayIso;
              return (
                <div key={ses.id} className="p-5 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap text-xs">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {ses.chapter} · {ses.notion}
                        </span>
                        <span className="text-slate-400" aria-hidden="true">·</span>
                        <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                          {subName}
                        </span>
                        {isFuture && (
                          <span className="text-amber-700 dark:text-amber-400 font-bold">
                            · Prévue
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <span>Élève :</span>
                        {st ? (
                          <button
                            type="button"
                            onClick={() => onSelectStudent(st)}
                            className="font-bold text-[#159957] dark:text-emerald-400 hover:underline cursor-pointer"
                          >
                            {st.firstName} {st.lastName} ({st.classLevel})
                          </button>
                        ) : (
                          <span className="text-slate-400">Élève non renseigné</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 tabular-nums">
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block font-semibold">
                          Cotation
                        </span>
                        <span className="text-sm font-mono font-bold text-[#159957] dark:text-emerald-400">
                          {ses.rating.calculatedScore}/100
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block font-semibold">
                          Date
                        </span>
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          {ses.date} ({ses.durationMinutes} min)
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300">{ses.objective}</p>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
