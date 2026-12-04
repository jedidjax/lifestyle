import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  ChevronRight,
  Clock,
  GraduationCap,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SUBJECTS } from '../data/curriculum';
import {
  AssignmentSubmission,
  Evaluation,
  PedagogicalSession,
  SchoolLog,
  StudentRecord,
  UserProfile,
} from '../types';
import { matchesStudentRecord } from '../utils/activityHelpers';

interface AnalyticsViewProps {
  sessions: PedagogicalSession[];
  teachers: UserProfile[];
  students: StudentRecord[];
  schoolLogs?: SchoolLog[];
  evaluations?: Evaluation[];
  submissions?: AssignmentSubmission[];
  onSelectStudent?: (student: StudentRecord) => void;
}

const COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#14b8a6', '#f43f5e'];

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  sessions,
  teachers,
  students,
  schoolLogs = [],
  evaluations = [],
  submissions = [],
  onSelectStudent,
}) => {
  const [period, setPeriod] = useState<'30days' | '90days' | 'all'>('30days');

  const now = new Date();
  const cutoff = new Date();
  if (period === '30days') cutoff.setDate(now.getDate() - 30);
  else if (period === '90days') cutoff.setDate(now.getDate() - 90);
  else cutoff.setFullYear(2000);

  const filteredSessions = sessions.filter((s) => new Date(s.date) >= cutoff);

  const bySubjectMap: Record<string, number> = {};
  filteredSessions.forEach((s) => {
    const label = SUBJECTS.find((sub) => sub.id === s.subjectId)?.name || s.subjectId || 'Mathématiques';
    bySubjectMap[label] = (bySubjectMap[label] || 0) + 1;
  });

  const subjectData = Object.keys(bySubjectMap)
    .map((name) => ({ name, count: bySubjectMap[name] }))
    .sort((a, b) => b.count - a.count);

  const byTeacherMap: Record<string, { name: string; count: number; subject: string; hours: number }> = {};
  teachers.forEach((t) => {
    byTeacherMap[t.uid] = {
      name: t.name,
      count: 0,
      subject: t.subject || 'Général',
      hours: 0,
    };
  });

  filteredSessions.forEach((s) => {
    if (byTeacherMap[s.teacherId]) {
      byTeacherMap[s.teacherId].count += 1;
      byTeacherMap[s.teacherId].hours += (s.durationMinutes || 60) / 60;
    } else {
      byTeacherMap[s.teacherId] = {
        name: `Enseignant (${s.teacherId.slice(0, 6)})`,
        count: 1,
        subject: 'Divers',
        hours: (s.durationMinutes || 60) / 60,
      };
    }
  });

  const teacherData = Object.values(byTeacherMap).sort((a, b) => b.count - a.count);
  const totalSessions = filteredSessions.length;
  const totalHours = Math.round(
    filteredSessions.reduce((acc, s) => acc + (s.durationMinutes || 60), 0) / 60
  );
  const activeTeachers = Object.values(byTeacherMap).filter((t) => t.count > 0).length;
  const topSubject = subjectData.length > 0 ? subjectData[0].name : 'N/A';

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Analyses et Volume d'Activité
            </h1>
            <p className="text-xs text-slate-500">
              Suivi quantitatif des séances pédagogiques par matière, enseignant et élève.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl self-stretch sm:self-auto justify-center">
          <button
            type="button"
            onClick={() => setPeriod('30days')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              period === '30days' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
            }`}
          >
            Dernier mois (30j)
          </button>
          <button
            type="button"
            onClick={() => setPeriod('90days')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              period === '90days' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
            }`}
          >
            3 Mois
          </button>
          <button
            type="button"
            onClick={() => setPeriod('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              period === 'all' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
            }`}
          >
            Tout l'historique
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Séances (Période)
            </p>
            <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {totalSessions}
            </p>
            <div className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> Enregistrées et validées
            </div>
          </div>
          <div className="p-3.5 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100">
            <Calendar className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Volume Horaire
            </p>
            <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {totalHours}h
            </p>
            <div className="text-[11px] text-slate-500">Enseignement dispensé</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-blue-50 text-blue-600 border border-blue-100">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Professeurs Actifs
            </p>
            <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {activeTeachers} / {teachers.length}
            </p>
            <div className="text-[11px] text-slate-500">Ayant dispensé des cours</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-2xs flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Matière Phare
            </p>
            <p className="text-lg font-extrabold text-slate-900 dark:text-white truncate max-w-[140px]">
              {topSubject}
            </p>
            <div className="text-[11px] text-indigo-600 font-semibold">
              Forte demande pédagogique
            </div>
          </div>
          <div className="p-3.5 rounded-2xl bg-amber-50 text-amber-600 border border-amber-100">
            <Award className="w-6 h-6" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-indigo-600" />
                <span>Volume de Séances par Matière</span>
              </h2>
              <p className="text-xs text-slate-500">
                Répartition des cours dispensés par discipline sur la période sélectionnée.
              </p>
            </div>
          </div>

          <div className="h-64 w-full">
            {subjectData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Aucune séance sur cette période.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={subjectData}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label
                  >
                    {subjectData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-2xs space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-600" />
              <span>Séances par Enseignant</span>
            </h2>
            <p className="text-xs text-slate-500">
              Volume des séances encadrées par chaque professeur validé.
            </p>
          </div>

          <div className="h-64 w-full">
            {teacherData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Aucun enseignant actif sur cette période.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={teacherData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.5} />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#159957" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Student-by-student activity summary */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-hidden">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-[#20B58E]" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Activité détaillée par Élève ({students.length})
              </h2>
              <p className="text-xs text-slate-500">
                Synthèse des séances suivies, cotations moyennes, cours déclarés et devoirs rendus.
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Élève</th>
                <th className="py-3 px-4">Classe</th>
                <th className="py-3 px-4">Séances</th>
                <th className="py-3 px-4">Moy. Cotation</th>
                <th className="py-3 px-4">Cours à l’école</th>
                <th className="py-3 px-4">Devoirs / Rendus</th>
                <th className="py-3 px-4 text-right">Dossier</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    Aucun élève répertorié.
                  </td>
                </tr>
              ) : (
                students.map((st) => {
                  const stSessions = filteredSessions.filter((s) => matchesStudentRecord(s, st));
                  const stLogs = schoolLogs.filter((l) => matchesStudentRecord(l, st));
                  const stEvals = evaluations.filter((ev) => matchesStudentRecord(ev, st));
                  const stSubs = submissions.filter((sub) => matchesStudentRecord(sub, st));
                  const avg =
                    stSessions.length > 0
                      ? Math.round(
                          stSessions.reduce((acc, s) => acc + s.rating.calculatedScore, 0) /
                            stSessions.length
                        )
                      : null;

                  return (
                    <tr
                      key={st.id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                        {st.firstName} {st.lastName}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {st.classLevel}
                      </td>
                      <td className="py-3 px-4 font-semibold text-indigo-700 dark:text-indigo-400">
                        {stSessions.length}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold">
                        {avg !== null ? `${avg}/100` : '—'}
                      </td>
                      <td className="py-3 px-4 font-semibold text-emerald-700 dark:text-emerald-400">
                        {stLogs.length}
                      </td>
                      <td className="py-3 px-4 font-semibold text-violet-700 dark:text-violet-400">
                        {stEvals.length} / {stSubs.length}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {onSelectStudent && (
                          <button
                            type="button"
                            onClick={() => onSelectStudent(st)}
                            className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
                          >
                            <span>Ouvrir</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
