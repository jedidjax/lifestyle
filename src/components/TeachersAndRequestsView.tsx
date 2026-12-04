import React, { useMemo, useState } from 'react';
import {
  Ban,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  GraduationCap,
  Mail,
  PauseCircle,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PRIMARY_ADMIN_EMAILS } from '../firebase';
import { SUBJECTS } from '../data/curriculum';
import {
  AccountRequest,
  AccountStatus,
  PedagogicalSession,
  StudentRecord,
  UserProfile,
} from '../types';

interface TeachersAndRequestsViewProps {
  students: StudentRecord[];
  sessions: PedagogicalSession[];
  inspectedTeacher: UserProfile | null;
  onInspectTeacher: (teacher: UserProfile) => void;
  onSelectStudent?: (student: StudentRecord) => void;
}

type RequestFilterTab = 'all' | 'pending' | 'approved' | 'rejected' | 'restricted';

const STATUS_BADGE: Record<AccountStatus, { label: string; classes: string }> = {
  pending: {
    label: 'En attente',
    classes: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  approved: {
    label: 'Approuvé',
    classes: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  rejected: {
    label: 'Refusé',
    classes: 'bg-rose-100 text-rose-800 border-rose-200',
  },
  suspended: {
    label: 'Suspendu',
    classes: 'bg-orange-100 text-orange-800 border-orange-200',
  },
  disabled: {
    label: 'Désactivé',
    classes: 'bg-slate-200 text-slate-700 border-slate-300',
  },
};

export const TeachersAndRequestsView: React.FC<TeachersAndRequestsViewProps> = ({
  students,
  sessions,
  inspectedTeacher,
  onInspectTeacher,
  onSelectStudent,
}) => {
  const {
    currentUser,
    teachers,
    allUsers,
    adminsList,
    accountRequests,
    approveAccountRequest,
    rejectAccountRequest,
    updateAccountStatus,
    revokeAdmin,
    createTeacherByAdmin,
    deleteUserAccount,
  } = useAuth();

  const [requestTab, setRequestTab] = useState<RequestFilterTab>('pending');
  const [roleFilter, setRoleFilter] = useState<'all' | 'student' | 'teacher'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [bannerFeedback, setBannerFeedback] = useState<string | null>(null);
  const [actionBusyUid, setActionBusyUid] = useState<string | null>(null);

  // Modals
  const [detailReq, setDetailReq] = useState<AccountRequest | null>(null);
  const [statusModalTarget, setStatusModalTarget] = useState<{
    uid: string;
    name: string;
    action: 'rejected' | 'suspended' | 'disabled';
  } | null>(null);
  const [statusReason, setStatusReason] = useState('');

  // Add Teacher Modal
  const [showAddTeacher, setShowAddTeacher] = useState(false);
  const [newFirst, setNewFirst] = useState('');
  const [newLast, setNewLast] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newSubject, setNewSubject] = useState(SUBJECTS[0]?.name || 'Mathématiques');
  const [newPassword, setNewPassword] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [addingTeacher, setAddingTeacher] = useState(false);

  const isPrimaryAdmin = Boolean(
    currentUser?.email && PRIMARY_ADMIN_EMAILS.includes(currentUser.email.toLowerCase())
  );

  const flash = (msg: string) => {
    setBannerFeedback(msg);
    setTimeout(() => setBannerFeedback(null), 4000);
  };

  // Merge accountRequests with any non-admin users that might not have an accountRequest doc
  const normalizedRequests = useMemo(() => {
    const map = new Map<string, AccountRequest>();
    accountRequests.forEach((r) => map.set(r.uid, r));
    allUsers
      .filter((u) => u.role !== 'admin')
      .forEach((u) => {
        if (!map.has(u.uid)) {
          map.set(u.uid, {
            id: u.uid,
            uid: u.uid,
            firstName: u.firstName,
            lastName: u.lastName,
            name: u.name,
            email: u.email,
            role: u.role === 'teacher' ? 'teacher' : 'student',
            status: u.status,
            classLevel: u.classLevel,
            subject: u.subject,
            phone: u.phone,
            rejectionReason: u.rejectionReason,
            requestedAt: 'Création administrative',
          });
        }
      });
    return Array.from(map.values());
  }, [accountRequests, allUsers]);

  const counts = useMemo(
    () => ({
      all: normalizedRequests.length,
      pending: normalizedRequests.filter((r) => r.status === 'pending').length,
      approved: normalizedRequests.filter((r) => r.status === 'approved').length,
      rejected: normalizedRequests.filter((r) => r.status === 'rejected').length,
      restricted: normalizedRequests.filter(
        (r) => r.status === 'suspended' || r.status === 'disabled'
      ).length,
    }),
    [normalizedRequests]
  );

  const filteredRequests = normalizedRequests.filter((req) => {
    const matchTab =
      requestTab === 'all'
        ? true
        : requestTab === 'restricted'
        ? req.status === 'suspended' || req.status === 'disabled'
        : req.status === requestTab;
    const matchRole = roleFilter === 'all' || req.role === roleFilter;
    const q = searchQuery.toLowerCase().trim();
    const matchSearch =
      !q ||
      req.name.toLowerCase().includes(q) ||
      req.email.toLowerCase().includes(q) ||
      (req.subject || '').toLowerCase().includes(q) ||
      (req.classLevel || '').toLowerCase().includes(q);
    return matchTab && matchRole && matchSearch;
  });

  const filteredTeachers = teachers.filter((t) => {
    const q = searchQuery.toLowerCase().trim();
    return (
      !q ||
      t.name.toLowerCase().includes(q) ||
      t.email.toLowerCase().includes(q) ||
      (t.subject || '').toLowerCase().includes(q)
    );
  });

  const handleApprove = async (uid: string, name: string) => {
    setActionBusyUid(uid);
    try {
      const res = await approveAccountRequest(uid);
      if (res.success) {
        flash(`Compte de ${name} validé et activé !`);
        if (detailReq?.uid === uid) setDetailReq(null);
      }
    } finally {
      setActionBusyUid(null);
    }
  };

  const handleStatusConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusModalTarget) return;
    setActionBusyUid(statusModalTarget.uid);
    try {
      const res =
        statusModalTarget.action === 'rejected'
          ? await rejectAccountRequest(statusModalTarget.uid, statusReason)
          : await updateAccountStatus(
              statusModalTarget.uid,
              statusModalTarget.action,
              statusReason
            );
      if (res.success) {
        const label =
          statusModalTarget.action === 'rejected'
            ? 'refusé'
            : statusModalTarget.action === 'suspended'
            ? 'suspendu'
            : 'désactivé';
        flash(`Le compte de ${statusModalTarget.name} a été ${label}.`);
        setStatusModalTarget(null);
        setStatusReason('');
        if (detailReq?.uid === statusModalTarget.uid) setDetailReq(null);
      }
    } finally {
      setActionBusyUid(null);
    }
  };

  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);
    if (newPassword.length < 6) {
      setAddError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    setAddingTeacher(true);
    try {
      const res = await createTeacherByAdmin({
        firstName: newFirst,
        lastName: newLast,
        email: newEmail,
        phone: newPhone,
        subject: newSubject,
        password: newPassword,
      });
      if (!res.success) {
        setAddError(res.error || 'Impossible de créer le compte enseignant.');
        return;
      }
      flash(`Enseignant ${newFirst} ${newLast} créé et validé.`);
      setShowAddTeacher(false);
      setNewFirst('');
      setNewLast('');
      setNewEmail('');
      setNewPhone('');
      setNewPassword('');
    } finally {
      setAddingTeacher(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Validation des Comptes & Équipe Enseignante
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Gérez les demandes d'inscription élèves/enseignants, les statuts d'accès et la supervision pédagogique.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {inspectedTeacher && (
            <div className="text-xs text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-xl border border-indigo-200/60 font-semibold">
              Espace inspecté : <strong>{inspectedTeacher.name}</strong>
            </div>
          )}
          <button
            type="button"
            onClick={() => setShowAddTeacher(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#159957] hover:bg-[#117E47] text-white shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter un enseignant</span>
          </button>
        </div>
      </div>

      {bannerFeedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 shadow-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{bannerFeedback}</span>
        </div>
      )}

      {/* SECTION 1: Validation & Requests History Panel */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <UserPlus className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Demandes d'inscription & Contrôle d'accès
              </h2>
              <p className="text-xs text-slate-500">
                Consultez, approuvez, refusez (avec motif), suspendez ou réactivez les comptes élèves et enseignants.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher nom, e-mail..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-50"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)}
              className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-slate-50 font-semibold"
            >
              <option value="all">Tous les profils</option>
              <option value="student">Élèves uniquement</option>
              <option value="teacher">Enseignants uniquement</option>
            </select>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'pending', label: `En attente (${counts.pending})` },
              { id: 'approved', label: `Approuvées (${counts.approved})` },
              { id: 'rejected', label: `Refusées (${counts.rejected})` },
              { id: 'restricted', label: `Suspendues / Désactivées (${counts.restricted})` },
              { id: 'all', label: `Toutes (${counts.all})` },
            ] as { id: RequestFilterTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRequestTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                requestTab === tab.id
                  ? 'bg-[#159957] text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Requests Grid */}
        {filteredRequests.length === 0 ? (
          <div className="py-10 text-center text-slate-400 space-y-1">
            <Clock className="w-7 h-7 mx-auto text-slate-300" />
            <p className="text-xs font-semibold text-slate-600">
              Aucune demande dans cette catégorie.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredRequests.map((req) => {
              const badge = STATUS_BADGE[req.status] || STATUS_BADGE.pending;
              const isBusy = actionBusyUid === req.uid;

              return (
                <div
                  key={req.uid}
                  className="bg-slate-50/70 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
                        {req.role === 'student' ? (
                          <GraduationCap className="w-5 h-5" />
                        ) : (
                          <UserCheck className="w-5 h-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {req.name}
                          </h3>
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                              req.role === 'student'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-indigo-100 text-indigo-800'
                            }`}
                          >
                            {req.role === 'student' ? 'Élève' : 'Enseignant'}
                          </span>
                        </div>
                        <div className="text-[11px] font-semibold text-indigo-600 mt-0.5">
                          {req.role === 'student'
                            ? `Classe : ${req.classLevel || 'Non spécifiée'}`
                            : `Discipline : ${req.subject || 'Non spécifiée'}`}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border shrink-0 ${badge.classes}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-1.5 truncate">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{req.email}</span>
                    </div>
                    {req.phone && (
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{req.phone}</span>
                      </div>
                    )}
                    <div className="text-[10px] text-slate-400 pt-0.5">
                      Soumis : {req.requestedAt.split('T')[0]}
                    </div>
                    {req.rejectionReason && (
                      <div className="mt-1.5 p-2 rounded-lg bg-rose-50 border border-rose-200 text-[11px] text-rose-800">
                        <strong>Motif :</strong> {req.rejectionReason}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setDetailReq(req)}
                      className="py-1.5 px-2.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Détails</span>
                    </button>

                    {(req.status === 'pending' || req.status === 'rejected') && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleApprove(req.uid, req.name)}
                        className="flex-1 py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Valider le compte</span>
                      </button>
                    )}

                    {req.status === 'pending' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setStatusModalTarget({
                            uid: req.uid,
                            name: req.name,
                            action: 'rejected',
                          });
                          setStatusReason('');
                        }}
                        className="py-1.5 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Refuser</span>
                      </button>
                    )}

                    {req.status === 'approved' && (
                      <>
                        {req.role === 'student' && onSelectStudent && (() => {
                          const linkedStudent = students.find(
                            (st) => st.uid === req.uid || st.id === req.uid
                          );
                          return linkedStudent ? (
                            <button
                              type="button"
                              onClick={() => onSelectStudent(linkedStudent)}
                              className="py-1.5 px-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <GraduationCap className="w-3.5 h-3.5" />
                              <span>Dossier & Activités</span>
                            </button>
                          ) : null;
                        })()}
                        <button
                          type="button"
                          onClick={() => {
                            setStatusModalTarget({
                              uid: req.uid,
                              name: req.name,
                              action: 'suspended',
                            });
                            setStatusReason('');
                          }}
                          className="py-1.5 px-2.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <PauseCircle className="w-3.5 h-3.5" />
                          <span>Suspendre</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setStatusModalTarget({
                              uid: req.uid,
                              name: req.name,
                              action: 'disabled',
                            });
                            setStatusReason('');
                          }}
                          className="py-1.5 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Désactiver</span>
                        </button>
                      </>
                    )}

                    {(req.status === 'suspended' || req.status === 'disabled') && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleApprove(req.uid, req.name)}
                        className="flex-1 py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Réactiver le compte</span>
                      </button>
                    )}

                    {req.status !== 'approved' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          setActionBusyUid(req.uid);
                          try {
                            const res = await deleteUserAccount(req.uid);
                            if (res.success) {
                              flash(`Demande de ${req.name} supprimée.`);
                            }
                          } finally {
                            setActionBusyUid(null);
                          }
                        }}
                        className="p-1.5 rounded-xl border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Supprimer la demande"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SECTION 2: Exclusive Platform Admin */}
      <div className="bg-indigo-50/50 dark:bg-slate-900 rounded-3xl border border-indigo-200/60 dark:border-slate-800 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Administrateur exclusif de la plateforme
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                L&apos;accès administrateur est réservé exclusivement au gestionnaire de SYNAPSE COACH. Aucun utilisateur ne peut créer ou recevoir un compte administrateur depuis l&apos;application.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {adminsList.map((adm) => (
            <div
              key={adm.uid}
              className="bg-white dark:bg-slate-800 rounded-2xl border border-indigo-100 dark:border-slate-700 p-4 flex items-center justify-between shadow-2xs"
            >
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <span>{adm.name}</span>
                  {adm.isPrimary && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-900 text-white uppercase">
                      Principal
                    </span>
                  )}
                </h3>
                <p className="text-[11px] text-slate-500">{adm.email}</p>
              </div>
              {isPrimaryAdmin && !adm.isPrimary && adm.uid !== currentUser?.uid && (
                <button
                  type="button"
                  onClick={async () => {
                    const res = await revokeAdmin(adm.uid);
                    if (res.success) {
                      flash(`Droits administrateur retirés à ${adm.name}.`);
                    }
                  }}
                  className="py-1.5 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Retirer les droits
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 3: Active Teachers Directory */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            Équipe Enseignante ({filteredTeachers.length})
          </h2>
        </div>

        {filteredTeachers.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-12 text-center shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center mb-3">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-white">
              Aucun enseignant répertorié
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Validez une demande d'inscription enseignant ou créez un nouveau compte professeur.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTeachers.map((teacher) => {
              const teacherStudents = students.filter((s) => s.teacherId === teacher.uid);
              const teacherSessions = sessions.filter((s) => s.teacherId === teacher.uid);
              const isInspected = inspectedTeacher?.uid === teacher.uid;
              const badge = STATUS_BADGE[teacher.status] || STATUS_BADGE.pending;

              return (
                <div
                  key={teacher.uid}
                  className={`bg-white dark:bg-slate-900 rounded-3xl border transition-all p-5 shadow-2xs flex flex-col justify-between space-y-4 ${
                    isInspected
                      ? 'border-indigo-500 ring-2 ring-indigo-500/20'
                      : 'border-slate-200/80 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {teacher.name}
                        </h3>
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold border border-indigo-100">
                            {teacher.subject || 'Sciences'}
                          </span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${badge.classes}`}
                          >
                            {badge.label}
                          </span>
                        </div>
                      </div>
                      <div className="w-9 h-9 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0">
                        {teacher.name.charAt(0)}
                      </div>
                    </div>

                    <div className="mt-3 space-y-1.5 text-xs text-slate-500">
                      <div className="flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{teacher.email}</span>
                      </div>
                      {teacher.phone && (
                        <div className="flex items-center gap-2">
                          <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{teacher.phone}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-3 pt-2 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                        <span>{teacherStudents.length} élève(s)</span>
                        <span>•</span>
                        <span>{teacherSessions.length} séance(s)</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onInspectTeacher(teacher)}
                      className="flex-1 py-1.5 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition-colors cursor-pointer"
                    >
                      Inspecter l'espace
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        const res = await deleteUserAccount(teacher.uid);
                        if (res.success) {
                          flash(`Fiche de ${teacher.name} supprimée.`);
                        }
                      }}
                      className="p-1.5 rounded-xl border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      title="Supprimer le dossier"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {detailReq && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Détails du dossier
              </h3>
              <button
                type="button"
                onClick={() => setDetailReq(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs bg-slate-50 dark:bg-slate-800 p-4 rounded-2xl">
              <div>
                <span className="text-slate-400">Nom complet :</span>{' '}
                <strong className="text-slate-900 dark:text-white">{detailReq.name}</strong>
              </div>
              <div>
                <span className="text-slate-400">Profil demandé :</span>{' '}
                <strong>{detailReq.role === 'student' ? 'Élève' : 'Enseignant'}</strong>
              </div>
              <div>
                <span className="text-slate-400">E-mail :</span>{' '}
                <strong>{detailReq.email}</strong>
              </div>
              {detailReq.phone && (
                <div>
                  <span className="text-slate-400">Téléphone :</span>{' '}
                  <strong>{detailReq.phone}</strong>
                </div>
              )}
              {detailReq.classLevel && (
                <div>
                  <span className="text-slate-400">Classe :</span>{' '}
                  <strong>{detailReq.classLevel}</strong>
                </div>
              )}
              {detailReq.subject && (
                <div>
                  <span className="text-slate-400">Matière :</span>{' '}
                  <strong>{detailReq.subject}</strong>
                </div>
              )}
              <div>
                <span className="text-slate-400">Statut actuel :</span>{' '}
                <strong>{STATUS_BADGE[detailReq.status]?.label || detailReq.status}</strong>
              </div>
              {detailReq.rejectionReason && (
                <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-800">
                  <strong>Motif :</strong> {detailReq.rejectionReason}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2">
              {detailReq.status === 'pending' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setStatusModalTarget({
                        uid: detailReq.uid,
                        name: detailReq.name,
                        action: 'rejected',
                      });
                      setStatusReason('');
                    }}
                    className="px-4 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer"
                  >
                    Refuser
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApprove(detailReq.uid, detailReq.name)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Valider le compte
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setDetailReq(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject / Suspend / Disable Reason Modal */}
      {statusModalTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleStatusConfirm}
            className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <XCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {statusModalTarget.action === 'rejected'
                    ? 'Refuser la demande de compte'
                    : statusModalTarget.action === 'suspended'
                    ? 'Suspendre le compte'
                    : 'Désactiver le compte'}
                </h3>
                <p className="text-xs text-slate-500">{statusModalTarget.name}</p>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Motif administratif (transmis à l'utilisateur)
              </label>
              <textarea
                rows={3}
                value={statusReason}
                onChange={(e) => setStatusReason(e.target.value)}
                placeholder="Ex: Dossier incomplet, justificatif manquant ou compte inactif..."
                className="w-full p-3 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setStatusModalTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={actionBusyUid === statusModalTarget.uid}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                Confirmer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Teacher Modal */}
      {showAddTeacher && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateTeacher}
            className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Créer un compte Enseignant
              </h3>
              <button
                type="button"
                onClick={() => setShowAddTeacher(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {addError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                {addError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Prénom *
                </label>
                <input
                  type="text"
                  required
                  value={newFirst}
                  onChange={(e) => setNewFirst(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Nom *
                </label>
                <input
                  type="text"
                  required
                  value={newLast}
                  onChange={(e) => setNewLast(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Discipline *
              </label>
              <select
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs bg-white"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                E-mail *
              </label>
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Téléphone
              </label>
              <input
                type="tel"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Mot de passe initial *
              </label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 caractères"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddTeacher(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={addingTeacher}
                className="px-4 py-2 rounded-xl bg-[#159957] hover:bg-[#117E47] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {addingTeacher ? 'Création...' : 'Créer & Activer'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
