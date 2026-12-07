import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccountStatusGate } from './components/AccountStatusGate';
import { ActivitiesJournalView } from './components/ActivitiesJournalView';
import { AdminToastNotification } from './components/AdminToastNotification';
import { AnalyticsView } from './components/AnalyticsView';
import { AdminTeacherTab, AppShell } from './components/AppShell';
import { AssistantChatbot } from './components/AssistantChatbot';
import { ConfirmModal } from './components/ConfirmModal';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginView } from './components/LoginView';
import { ObjectiveModal } from './components/ObjectiveModal';
import { PdfUploadModal } from './components/PdfUploadModal';
import { ProfileView } from './components/ProfileView';
import { ResourcesView } from './components/ResourcesView';
import { SessionModal } from './components/SessionModal';
import { SessionsView } from './components/SessionsView';
import { StudentAssignmentsView } from './components/StudentAssignmentsView';
import { StudentCoursesView } from './components/StudentCoursesView';
import { StudentDashboardView } from './components/StudentDashboardView';
import { StudentDetailView } from './components/StudentDetailView';
import { StudentLayout, StudentTab } from './components/StudentLayout';
import { StudentModal } from './components/StudentModal';
import { StudentProfileView } from './components/StudentProfileView';
import { StudentSchedulingView } from './components/StudentSchedulingView';
import { StudentsView } from './components/StudentsView';
import { TeachersAndRequestsView } from './components/TeachersAndRequestsView';
import { TeacherSchedulingView } from './components/TeacherSchedulingView';
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  AppNotification,
  AssignmentSubmission,
  Evaluation,
  NotionStatus,
  Objective,
  PedagogicalSession,
  PdfResource,
  ScheduledSession,
  SchoolLog,
  SessionRating,
  StudentRecord,
  UserProfile,
} from './types';
import { httpJson } from './utils/http';

function MainApplication() {
  const {
    currentUser,
    isAdmin,
    isApproved,
    loading,
    getAuthHeaders,
    teachers,
    studentUsers,
    accountRequests,
    adminNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotification,
    clearAllNotifications,
  } = useAuth();

  // Pedagogical collections state
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [sessions, setSessions] = useState<PedagogicalSession[]>([]);
  const [objectives, setObjectives] = useState<Objective[]>([]);
  const [notionStatuses, setNotionStatuses] = useState<NotionStatus[]>([]);
  const [resources, setResources] = useState<PdfResource[]>([]);
  const [schoolLogs, setSchoolLogs] = useState<SchoolLog[]>([]);
  const [scheduledSessions, setScheduledSessions] = useState<ScheduledSession[]>([]);
  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>([]);

  // Navigation & UI state
  const [adminTab, setAdminTab] = useState<AdminTeacherTab>('dashboard');
  const [studentTab, setStudentTab] = useState<StudentTab>('dashboard');
  const [selectedStudent, setSelectedStudent] = useState<StudentRecord | null>(null);
  const [inspectedTeacher, setInspectedTeacher] = useState<UserProfile | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [toastNotif, setToastNotif] = useState<AppNotification | null>(null);
  const shownToastIdsRef = useRef<Set<string>>(new Set());

  // Modals state
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentRecord | null>(null);
  const [showSessionModal, setShowSessionModal] = useState(false);
  const [showObjectiveModal, setShowObjectiveModal] = useState(false);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState<StudentRecord | null>(null);

  const refreshWorkspace = useCallback(async () => {
    if (!currentUser || !isApproved) return;
    const headers = getAuthHeaders();
    if (!headers.Authorization) return;
    try {
      const result = await httpJson('/api/workspace', { headers });
      if (!result.ok) return;
      const data = result.data;
      setStudents(Array.isArray(data.students) ? (data.students as StudentRecord[]) : []);
      setSessions(Array.isArray(data.sessions) ? (data.sessions as PedagogicalSession[]) : []);
      setObjectives(Array.isArray(data.objectives) ? (data.objectives as Objective[]) : []);
      setNotionStatuses(
        Array.isArray(data.notionStatuses) ? (data.notionStatuses as NotionStatus[]) : []
      );
      setResources(Array.isArray(data.resources) ? (data.resources as PdfResource[]) : []);
      setSchoolLogs(Array.isArray(data.schoolLogs) ? (data.schoolLogs as SchoolLog[]) : []);
      setScheduledSessions(
        Array.isArray(data.scheduledSessions)
          ? (data.scheduledSessions as ScheduledSession[])
          : []
      );
      setEvaluations(Array.isArray(data.evaluations) ? (data.evaluations as Evaluation[]) : []);
      setSubmissions(
        Array.isArray(data.submissions) ? (data.submissions as AssignmentSubmission[]) : []
      );
    } catch (err) {
      console.error('Workspace fetch error:', err);
    }
  }, [currentUser, isApproved, getAuthHeaders]);

  // Poll pedagogical workspace strictly when authenticated AND approved
  useEffect(() => {
    if (!currentUser || !isApproved) {
      setStudents([]);
      setSessions([]);
      setObjectives([]);
      setNotionStatuses([]);
      setResources([]);
      setSchoolLogs([]);
      setScheduledSessions([]);
      setEvaluations([]);
      setSubmissions([]);
      return;
    }

    refreshWorkspace();
    const timer = window.setInterval(refreshWorkspace, 5000);
    return () => window.clearInterval(timer);
  }, [currentUser, isApproved, refreshWorkspace]);

  // Show live admin toast once per newly arriving unread notification
  useEffect(() => {
    if (!isAdmin || adminNotifications.length === 0) return;
    const newestUnread = adminNotifications.find(
      (n) => !n.read && !shownToastIdsRef.current.has(n.id)
    );
    if (newestUnread) {
      shownToastIdsRef.current.add(newestUnread.id);
      setToastNotif(newestUnread);
    }
  }, [isAdmin, adminNotifications]);

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-[#EBF9F2] flex flex-col items-center justify-center p-6">
        <div className="w-12 h-12 rounded-2xl bg-[#159957] text-white flex items-center justify-center font-extrabold text-lg shadow-lg animate-pulse mb-3">
          HPG
        </div>
        <p className="text-xs font-bold text-slate-600">Chargement de SYNAPSE COACH...</p>
      </div>
    );
  }

  // Unauthenticated
  if (!currentUser) {
    return <LoginView />;
  }

  // Authenticated but pending / rejected / suspended / disabled
  if (!isApproved) {
    return <AccountStatusGate />;
  }

  const apiMutate = async (
    url: string,
    method: 'POST' | 'PATCH' | 'DELETE',
    body?: unknown
  ) => {
    const result = await httpJson(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (!result.ok) {
      throw new Error(
        (result.data.error as string | undefined) || 'Erreur lors de la sauvegarde.'
      );
    }
    await refreshWorkspace();
    return result.data;
  };

  // Handlers for CRUD operations
  const handleSaveStudent = async (data: {
    firstName: string;
    lastName: string;
    classLevel: string;
    stream: string;
    teacherId: string;
    subjects: string[];
    parentPhone?: string;
    parentEmail?: string;
    notes?: string;
  }) => {
    if (editingStudent) {
      await apiMutate(`/api/students/${encodeURIComponent(editingStudent.id)}`, 'PATCH', data);
      if (selectedStudent?.id === editingStudent.id) {
        setSelectedStudent({ ...editingStudent, ...data });
      }
    } else {
      await apiMutate('/api/students', 'POST', data);
    }
  };

  const handleConfirmDeleteStudent = async () => {
    if (!studentToDelete) return;
    await apiMutate(`/api/students/${encodeURIComponent(studentToDelete.id)}`, 'DELETE');
    if (selectedStudent?.id === studentToDelete.id) {
      setSelectedStudent(null);
    }
    setStudentToDelete(null);
  };

  const handleSaveSession = async (
    data: {
      studentId: string;
      studentUid?: string;
      teacherId: string;
      date: string;
      durationMinutes: number;
      subjectId: string;
      chapter: string;
      notion: string;
      objective: string;
      contentWorked?: string;
      appreciation: string;
      rating: SessionRating;
    },
    notionStatusVal: NotionStatus['status']
  ) => {
    await apiMutate('/api/sessions', 'POST', { session: data, notionStatusVal });
  };

  const handleSaveObjective = async (data: {
    studentId: string;
    studentUid?: string;
    teacherId: string;
    title: string;
    description?: string;
    targetDate?: string;
    status: 'in_progress' | 'achieved' | 'delayed';
    progressPercent: number;
  }) => {
    await apiMutate('/api/objectives', 'POST', data);
  };

  const handleSavePdf = async (data: {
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
  }) => {
    await apiMutate('/api/resources', 'POST', data);
  };

  const handleUpdateNotionStatus = async (
    notion: NotionStatus,
    status: NotionStatus['status']
  ) => {
    await apiMutate(`/api/notion-statuses/${encodeURIComponent(notion.id)}`, 'PATCH', {
      status,
    });
  };

  const handleAddCustomNotion = async (
    student: StudentRecord,
    subject: string,
    chapter: string,
    notion: string
  ) => {
    await apiMutate('/api/notion-statuses', 'POST', {
      studentId: student.id,
      studentUid: student.uid,
      subject,
      chapter,
      notion,
      status: 'studied',
      sessionCount: 0,
    });
  };

  const handleUpdateObjectiveStatus = async (
    objective: Objective,
    status: Objective['status']
  ) => {
    await apiMutate(`/api/objectives/${encodeURIComponent(objective.id)}`, 'PATCH', {
      status,
      progressPercent: status === 'achieved' ? 100 : objective.progressPercent,
    });
  };

  const handleScheduleSession = async (data: {
    studentId: string;
    studentUid?: string;
    studentName: string;
    schoolLogId?: string;
    subject: string;
    notion: string;
    sessionDate: string;
    sessionTime: string;
    keyPoints: string;
  }) => {
    await apiMutate('/api/scheduled-sessions', 'POST', data);
  };

  const handleDeleteScheduledSession = async (id: string) => {
    await apiMutate(`/api/scheduled-sessions/${encodeURIComponent(id)}`, 'DELETE');
  };

  const handleUpdateScheduledStatus = async (
    id: string,
    status: ScheduledSession['status']
  ) => {
    await apiMutate(`/api/scheduled-sessions/${encodeURIComponent(id)}`, 'PATCH', {
      status,
    });
  };

  const handleReviewSubmission = async (
    submission: AssignmentSubmission,
    status: 'validated' | 'needs_revision',
    feedback: string
  ) => {
    await apiMutate(`/api/submissions/${encodeURIComponent(submission.id)}/review`, 'PATCH', {
      status,
      feedback,
    });
  };

  // =========================================================================
  // ROLE ROUTING: APPROVED STUDENT PORTAL
  // =========================================================================
  if (!isAdmin && currentUser.role === 'student') {
    const myStudentRecord =
      students.find((s) => s.uid === currentUser.uid) || students[0] || null;

    const handleAddSchoolLog = async (data: {
      subject: string;
      chapterOrNotion: string;
      courseDate: string;
      comprehensionLevel: 'bien_compris' | 'a_approfondir' | 'en_difficulte';
    }) => {
      if (!myStudentRecord) return;
      const studentName = `${myStudentRecord.firstName} ${myStudentRecord.lastName}`;
      await apiMutate('/api/school-logs', 'POST', {
        studentId: myStudentRecord.id,
        studentUid: currentUser.uid,
        studentName,
        teacherId: myStudentRecord.teacherId,
        subject: data.subject,
        chapterOrNotion: data.chapterOrNotion,
        courseDate: data.courseDate,
        comprehensionLevel: data.comprehensionLevel,
      });
    };

    const handleDeleteSchoolLog = async (id: string) => {
      await apiMutate(`/api/school-logs/${encodeURIComponent(id)}`, 'DELETE');
    };

    const handleSaveEvaluation = async (
      evalData: Omit<Evaluation, 'id' | 'createdAt'>
    ): Promise<Evaluation | null> => {
      const saved = await apiMutate('/api/evaluations', 'POST', {
        ...evalData,
        studentUid: currentUser.uid,
      });
      return saved as unknown as Evaluation;
    };

    const handleSubmitAssignment = async (data: {
      evaluationId: string;
      teacherId?: string;
      comment: string;
      fileName?: string;
      fileSize?: number;
      fileDataUrl?: string;
    }) => {
      const studentName = myStudentRecord
        ? `${myStudentRecord.firstName} ${myStudentRecord.lastName}`
        : currentUser.name;
      await apiMutate('/api/submissions', 'POST', {
        ...data,
        studentId: myStudentRecord?.id || currentUser.uid,
        studentUid: currentUser.uid,
        studentName,
      });
    };

    return (
      <>
        <StudentLayout
          activeTab={studentTab}
          onTabChange={setStudentTab}
          studentRecord={myStudentRecord}
        >
          {studentTab === 'dashboard' && (
            <StudentDashboardView
              currentUser={currentUser}
              studentRecord={myStudentRecord}
              sessions={sessions}
              notionStatuses={notionStatuses}
              resources={resources}
              evaluations={evaluations}
              scheduledSessions={scheduledSessions}
              onNavigateTab={setStudentTab}
            />
          )}
          {studentTab === 'scheduling' && (
            <StudentSchedulingView
              studentRecord={myStudentRecord}
              schoolLogs={schoolLogs}
              scheduledSessions={scheduledSessions}
              onAddSchoolLog={handleAddSchoolLog}
              onDeleteSchoolLog={handleDeleteSchoolLog}
            />
          )}
          {studentTab === 'courses' && (
            <StudentCoursesView
              studentRecord={myStudentRecord}
              sessions={sessions}
              notionStatuses={notionStatuses}
              resources={resources}
            />
          )}
          {studentTab === 'assignments' && (
            <StudentAssignmentsView
              studentRecord={myStudentRecord}
              studentUid={currentUser.uid}
              evaluations={evaluations}
              submissions={submissions}
              notionStatuses={notionStatuses}
              onSaveEvaluation={handleSaveEvaluation}
              onSubmitAssignment={handleSubmitAssignment}
            />
          )}
          {studentTab === 'profile' && <StudentProfileView />}
        </StudentLayout>
        <AssistantChatbot activeSection={`Espace Élève · ${studentTab}`} />
      </>
    );
  }

  // Fail closed: any non-admin user without explicit teacher role cannot enter teacher/admin shell
  if (!isAdmin && currentUser.role !== 'teacher') {
    return <AccountStatusGate />;
  }

  // =========================================================================
  // ROLE ROUTING: APPROVED ADMIN & TEACHER WORKSPACE
  // =========================================================================
  const scopedStudents = inspectedTeacher
    ? students.filter((s) => s.teacherId === inspectedTeacher.uid)
    : students;
  const scopedSessions = inspectedTeacher
    ? sessions.filter((s) => s.teacherId === inspectedTeacher.uid)
    : sessions;
  const scopedSchoolLogs = inspectedTeacher
    ? schoolLogs.filter((l) => l.teacherId === inspectedTeacher.uid)
    : schoolLogs;
  const scopedScheduledSessions = inspectedTeacher
    ? scheduledSessions.filter((sc) => sc.teacherId === inspectedTeacher.uid)
    : scheduledSessions;
  const scopedEvaluations = inspectedTeacher
    ? evaluations.filter((ev) => ev.teacherId === inspectedTeacher.uid)
    : evaluations;
  const scopedSubmissions = inspectedTeacher
    ? submissions.filter((sub) => sub.teacherId === inspectedTeacher.uid)
    : submissions;

  return (
    <>
      <AppShell
        activeTab={adminTab}
        onTabChange={(t) => {
          setAdminTab(t);
          setSelectedStudent(null);
        }}
        notifications={adminNotifications}
        onMarkAsRead={markNotificationAsRead}
        onMarkAllAsRead={() => markAllNotificationsAsRead('admin')}
        onDeleteNotification={deleteNotification}
        onClearAllNotifications={() => clearAllNotifications('admin')}
        onOpenProfile={() => {
          setAdminTab('profile');
          setSelectedStudent(null);
        }}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      >
        {inspectedTeacher && (
          <div className="mb-4 p-3 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-between text-xs text-indigo-900">
            <span>
              Mode inspection actif : espace de <strong>{inspectedTeacher.name}</strong> (
              {inspectedTeacher.subject})
            </span>
            <button
              type="button"
              onClick={() => setInspectedTeacher(null)}
              className="px-3 py-1 rounded-lg bg-white border border-indigo-200 font-bold hover:bg-indigo-100 cursor-pointer"
            >
              Quitter l'inspection
            </button>
          </div>
        )}

        {selectedStudent ? (
          <StudentDetailView
            student={selectedStudent}
            teacher={teachers.find((t) => t.uid === selectedStudent.teacherId)}
            studentUser={studentUsers.find(
              (u) => u.uid === selectedStudent.uid || u.uid === selectedStudent.id
            )}
            sessions={sessions}
            objectives={objectives}
            notionStatuses={notionStatuses}
            resources={resources}
            schoolLogs={schoolLogs}
            scheduledSessions={scheduledSessions}
            evaluations={evaluations}
            submissions={submissions}
            onBack={() => setSelectedStudent(null)}
            onOpenNewSession={() => setShowSessionModal(true)}
            onOpenNewObjective={() => setShowObjectiveModal(true)}
            onOpenUploadPdf={() => setShowPdfModal(true)}
            onUpdateNotionStatus={handleUpdateNotionStatus}
            onAddCustomNotion={(sub, chap, not) =>
              handleAddCustomNotion(selectedStudent, sub, chap, not)
            }
            onUpdateObjectiveStatus={handleUpdateObjectiveStatus}
            onReviewSubmission={handleReviewSubmission}
            onUpdateScheduledStatus={handleUpdateScheduledStatus}
            onDeleteScheduledSession={handleDeleteScheduledSession}
          />
        ) : (
          <>
            {adminTab === 'dashboard' && (
              <DashboardView
                students={scopedStudents}
                sessions={scopedSessions}
                objectives={objectives}
                notionStatuses={notionStatuses}
                resources={resources}
                evaluations={scopedEvaluations}
                teachers={teachers}
                schoolLogs={scopedSchoolLogs}
                scheduledSessions={scopedScheduledSessions}
                submissions={scopedSubmissions}
                onNavigateTab={setAdminTab}
                onSelectStudent={setSelectedStudent}
                onOpenNewSession={() => setShowSessionModal(true)}
                onOpenNewStudent={() => {
                  setEditingStudent(null);
                  setShowStudentModal(true);
                }}
                onOpenUploadPdf={() => setShowPdfModal(true)}
              />
            )}

            {adminTab === 'students' && (
              <StudentsView
                students={scopedStudents}
                teachers={teachers}
                studentUsers={studentUsers}
                sessions={scopedSessions}
                schoolLogs={scopedSchoolLogs}
                scheduledSessions={scopedScheduledSessions}
                evaluations={scopedEvaluations}
                submissions={scopedSubmissions}
                onSelectStudent={setSelectedStudent}
                onOpenNewStudent={() => {
                  setEditingStudent(null);
                  setShowStudentModal(true);
                }}
                onEditStudent={(st) => {
                  setEditingStudent(st);
                  setShowStudentModal(true);
                }}
                onDeleteStudent={(st) => setStudentToDelete(st)}
                onOpenRequests={() => setAdminTab('teachers')}
                isAdmin={isAdmin}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
              />
            )}

            {adminTab === 'sessions' && (
              <SessionsView
                sessions={scopedSessions}
                students={scopedStudents}
                onSelectStudent={setSelectedStudent}
                onOpenNewSession={() => setShowSessionModal(true)}
              />
            )}

            {adminTab === 'scheduling' && (
              <TeacherSchedulingView
                students={scopedStudents}
                schoolLogs={schoolLogs}
                scheduledSessions={scheduledSessions}
                onScheduleSession={handleScheduleSession}
                onDeleteScheduledSession={handleDeleteScheduledSession}
              />
            )}

            {adminTab === 'resources' && (
              <ResourcesView
                resources={resources}
                students={scopedStudents}
                onOpenUploadPdf={() => setShowPdfModal(true)}
              />
            )}

            {adminTab === 'teachers' && isAdmin && (
              <TeachersAndRequestsView
                students={students}
                sessions={sessions}
                inspectedTeacher={inspectedTeacher}
                onInspectTeacher={(t) => {
                  setInspectedTeacher(t);
                  setAdminTab('dashboard');
                }}
                onSelectStudent={(st) => setSelectedStudent(st)}
              />
            )}

            {adminTab === 'activities' && isAdmin && (
              <ActivitiesJournalView
                sessions={sessions}
                students={students}
                teachers={teachers}
                schoolLogs={schoolLogs}
                scheduledSessions={scheduledSessions}
                evaluations={evaluations}
                submissions={submissions}
                objectives={objectives}
                resources={resources}
                accountRequests={accountRequests}
                onSelectStudent={(st) => setSelectedStudent(st)}
              />
            )}

            {adminTab === 'analytics' && isAdmin && (
              <AnalyticsView
                sessions={sessions}
                teachers={teachers}
                students={students}
                schoolLogs={schoolLogs}
                evaluations={evaluations}
                submissions={submissions}
                onSelectStudent={(st) => setSelectedStudent(st)}
              />
            )}

            {adminTab === 'profile' && <ProfileView />}
          </>
        )}
      </AppShell>

      <AdminToastNotification
        notification={toastNotif}
        onClose={() => setToastNotif(null)}
      />

      <StudentModal
        isOpen={showStudentModal}
        onClose={() => {
          setShowStudentModal(false);
          setEditingStudent(null);
        }}
        onSave={handleSaveStudent}
        teachers={teachers}
        currentTeacherId={currentUser.uid}
        isAdmin={isAdmin}
        editingStudent={editingStudent}
      />

      <SessionModal
        isOpen={showSessionModal}
        onClose={() => setShowSessionModal(false)}
        onSave={handleSaveSession}
        students={scopedStudents}
        teacherId={currentUser.uid}
        defaultStudentId={selectedStudent?.id}
      />

      <ObjectiveModal
        isOpen={showObjectiveModal}
        onClose={() => setShowObjectiveModal(false)}
        onSave={handleSaveObjective}
        students={scopedStudents}
        teacherId={currentUser.uid}
        defaultStudentId={selectedStudent?.id}
      />

      <PdfUploadModal
        isOpen={showPdfModal}
        onClose={() => setShowPdfModal(false)}
        onSave={handleSavePdf}
        teacherId={currentUser.uid}
        students={scopedStudents}
      />

      <ConfirmModal
        isOpen={Boolean(studentToDelete)}
        onCancel={() => setStudentToDelete(null)}
        onConfirm={handleConfirmDeleteStudent}
        title="Supprimer la fiche élève"
        message={`Voulez-vous vraiment supprimer la fiche de ${studentToDelete?.firstName} ${studentToDelete?.lastName} ?`}
      />

      <AssistantChatbot
        activeSection={
          selectedStudent
            ? `Fiche élève : ${selectedStudent.firstName} ${selectedStudent.lastName} (${selectedStudent.classLevel})`
            : `${isAdmin ? 'Direction' : 'Enseignant'} · ${adminTab}`
        }
      />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <MainApplication />
      </AuthProvider>
    </ErrorBoundary>
  );
}
