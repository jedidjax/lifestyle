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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Séances Pédagogiques
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {filteredSessions.length} séance(s) enregistrée(s)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'calendar'
                  ? 'bg-white text-indigo-700 shadow-2xs'
                  : 'text-slate-600'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Calendrier</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white text-indigo-700 shadow-2xs'
                  : 'text-slate-600'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Liste</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenNewSession}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nouvelle séance</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-2xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              Élève
            </label>
            <select
              value={studentFilter}
              onChange={(e) => setStudentFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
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
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              Discipline
            </label>
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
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

        <div className="flex flex-wrap items-center gap-1.5 mt-3 pt-2 border-t border-slate-100">
          <span className="text-[11px] font-semibold text-slate-500 mr-1 flex items-center gap-1">
            <Filter className="w-3 h-3" /> Filtrage rapide :
          </span>
          <button
            type="button"
            onClick={() => setSubjectFilter('all')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              subjectFilter === 'all'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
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
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
                  subjectFilter === sub.id
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <span>{sub.name}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                    subjectFilter === sub.id
                      ? 'bg-indigo-500 text-white'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {viewMode === 'calendar' ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-2xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white capitalize flex items-center gap-2">
                <span>
                  {MONTHS_FR[month]} {year}
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                  {monthSessionCount} séances ce mois
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Visualisez d'un coup d'œil les séances passées et les rendez-vous planifiés à venir.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentDate(new Date())}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
              >
                Aujourd'hui
              </button>
              <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-slate-50 shadow-2xs">
                <button
                  type="button"
                  onClick={prevMonth}
                  className="p-2 hover:bg-slate-200/60 text-slate-700 transition-colors cursor-pointer"
                  aria-label="Mois précédent"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="w-px bg-slate-200 h-4" />
                <button
                  type="button"
                  onClick={nextMonth}
                  className="p-2 hover:bg-slate-200/60 text-slate-700 transition-colors cursor-pointer"
                  aria-label="Mois suivant"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-slate-500 uppercase tracking-wider pb-2">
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
                className="min-h-[110px] bg-slate-50/40 rounded-2xl border border-slate-100/60 opacity-40"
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
                  className={`min-h-[120px] rounded-2xl border p-2 flex flex-col justify-between transition-all ${
                    isToday
                      ? 'border-indigo-500 bg-indigo-50/20 ring-2 ring-indigo-500/10 shadow-xs'
                      : daySessions.length > 0
                      ? 'border-indigo-200 bg-white shadow-2xs hover:border-indigo-300'
                      : 'border-slate-200/70 bg-white/70 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                        isToday ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-700'
                      }`}
                    >
                      {day}
                    </span>
                    {daySessions.length > 0 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full font-bold bg-indigo-100 text-indigo-800">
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
                          className={`text-[10px] p-1.5 rounded-xl border truncate cursor-pointer transition-colors ${
                            isFuture
                              ? 'bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100 font-semibold'
                              : 'bg-indigo-50/60 border-indigo-200/80 text-indigo-950 hover:bg-indigo-100'
                          }`}
                          title={`${ses.chapter} - ${
                            st ? `${st.firstName} ${st.lastName}` : ''
                          } (${ses.rating.calculatedScore}/100)`}
                        >
                          <div className="font-bold truncate">
                            {st ? `${st.firstName}: ` : ''}
                            {ses.chapter}
                          </div>
                          <div className="text-[9px] text-slate-500 flex items-center justify-between mt-0.5">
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

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-4 text-xs text-slate-500">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-indigo-600 inline-block shadow-2xs" />
              <span>Aujourd'hui</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-md bg-amber-50 border border-amber-200 inline-block" />
              <span>Séance prévue / à venir</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-md bg-indigo-50 border border-indigo-200 inline-block" />
              <span>Séance passée & cotée</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredSessions.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-400 space-y-2 shadow-2xs">
              <Calendar className="w-8 h-8 mx-auto text-slate-300" />
              <p className="text-xs font-semibold text-slate-600">Aucune séance trouvée</p>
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
                <div
                  key={ses.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs hover:shadow-xs transition-all space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {ses.chapter} — {ses.notion}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                          {subName}
                        </span>
                        {isFuture && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-bold">
                            Prévue
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-2">
                        <span>Élève :</span>
                        {st ? (
                          <button
                            type="button"
                            onClick={() => onSelectStudent(st)}
                            className="font-bold text-indigo-600 hover:text-indigo-800 underline underline-offset-2 cursor-pointer"
                          >
                            {st.firstName} {st.lastName} ({st.classLevel})
                          </button>
                        ) : (
                          <span className="text-slate-400">Élève non renseigné</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 self-start sm:self-center">
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block font-semibold">
                          Cotation
                        </span>
                        <span className="text-sm font-mono font-bold text-indigo-700">
                          {ses.rating.calculatedScore}/100
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block font-semibold">
                          Date
                        </span>
                        <span className="text-xs font-semibold text-slate-700">
                          {ses.date} ({ses.durationMinutes} min)
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600">{ses.objective}</p>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
