import React, { useEffect, useRef, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { AccountStatusGate } from './components/AccountStatusGate';
import { ActivitiesJournalView } from './components/ActivitiesJournalView';
import { AdminToastNotification } from './components/AdminToastNotification';
import { AnalyticsView } from './components/AnalyticsView';
import { AdminTeacherTab, AppShell } from './components/AppShell';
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
import { STREAM_MAP, SUBJECTS } from './data/curriculum';
import { db, handleFirestoreError, OperationType } from './firebase';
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

function MainApplication() {
  const {
    firebaseUser,
    currentUser,
    needsProfileCompletion,
    isAdmin,
    isApproved,
    loading,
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
  const [studentsLoaded, setStudentsLoaded] = useState(false);
  const shownToastIdsRef = useRef<Set<string>>(new Set());
  const syncedStudentUidsRef = useRef<Set<string>>(new Set());

  // Modals state
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentRecord | null>(null);
  const [showSessionModal, setShowSessionModal] = useState(false);
  const [showObjectiveModal, setShowObjectiveModal] = useState(false);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState<StudentRecord | null>(null);

  // Subscribe to pedagogical collections strictly when authenticated AND approved
  useEffect(() => {
    if (!firebaseUser || !currentUser || !isApproved) {
      setStudents([]);
      setSessions([]);
      setObjectives([]);
      setNotionStatuses([]);
      setResources([]);
      setSchoolLogs([]);
      setScheduledSessions([]);
      setEvaluations([]);
      setSubmissions([]);
      setStudentsLoaded(false);
      return;
    }

    const uid = firebaseUser.uid;
    const role = currentUser.role;

    const makeQuery = (colName: string, studentField: 'uid' | 'studentUid' = 'studentUid') => {
      if (isAdmin) {
        return collection(db, colName);
      }
      if (role === 'teacher') {
        return query(collection(db, colName), where('teacherId', '==', uid));
      }
      return query(collection(db, colName), where(studentField, '==', uid));
    };

    const unsubs = [
      onSnapshot(
        makeQuery('students', 'uid'),
        (snap) => {
          setStudents(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudentRecord, 'id'>) }))
          );
          setStudentsLoaded(true);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'students')
      ),
      onSnapshot(
        makeQuery('sessions'),
        (snap) => {
          setSessions(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<PedagogicalSession, 'id'>),
            }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'sessions')
      ),
      onSnapshot(
        makeQuery('objectives'),
        (snap) => {
          setObjectives(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Objective, 'id'>) }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'objectives')
      ),
      onSnapshot(
        makeQuery('notionStatuses'),
        (snap) => {
          setNotionStatuses(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotionStatus, 'id'>) }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'notionStatuses')
      ),
      onSnapshot(
        makeQuery('resources'),
        (snap) => {
          setResources(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PdfResource, 'id'>) }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'resources')
      ),
      onSnapshot(
        makeQuery('schoolLogs'),
        (snap) => {
          setSchoolLogs(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SchoolLog, 'id'>) }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'schoolLogs')
      ),
      onSnapshot(
        makeQuery('scheduledSessions'),
        (snap) => {
          setScheduledSessions(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<ScheduledSession, 'id'>),
            }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'scheduledSessions')
      ),
      onSnapshot(
        makeQuery('evaluations'),
        (snap) => {
          setEvaluations(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Evaluation, 'id'>) }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'evaluations')
      ),
      onSnapshot(
        makeQuery('submissions'),
        (snap) => {
          setSubmissions(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<AssignmentSubmission, 'id'>),
            }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'submissions')
      ),
    ];

    return () => unsubs.forEach((u) => u());
  }, [firebaseUser, currentUser, isApproved, isAdmin]);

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

  // Ensure every approved student account has a corresponding /students dossier visible to admin
  useEffect(() => {
    if (!isAdmin || !isApproved || !firebaseUser || !studentsLoaded) return;
    const approvedStudents = studentUsers.filter((u) => u.status === 'approved');
    approvedStudents.forEach(async (u) => {
      if (syncedStudentUidsRef.current.has(u.uid)) return;
      const hasDossier = students.some((s) => s.uid === u.uid || s.id === u.uid);
      if (hasDossier) {
        syncedStudentUidsRef.current.add(u.uid);
        return;
      }
      syncedStudentUidsRef.current.add(u.uid);
      try {
        const studentRef = doc(db, 'students', u.uid);
        const snap = await getDoc(studentRef);
        if (!snap.exists()) {
          const level = u.classLevel || 'Terminale C';
          await setDoc(studentRef, {
            uid: u.uid,
            teacherId: firebaseUser.uid,
            firstName: u.firstName || 'Élève',
            lastName: u.lastName || 'HPG',
            classLevel: level,
            stream: u.stream || STREAM_MAP[level] || 'Général',
            subjects: ['Mathématiques'],
            notes: 'Dossier élève synchronisé automatiquement.',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        console.error('Auto-sync student dossier failed:', err);
      }
    });
  }, [isAdmin, isApproved, firebaseUser, studentsLoaded, studentUsers, students]);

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
  if (!firebaseUser) {
    return <LoginView />;
  }

  // Authenticated but pending / rejected / suspended / disabled / missing profile
  if (needsProfileCompletion || (currentUser && !isApproved) || !currentUser) {
    return <AccountStatusGate />;
  }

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
    try {
      const cleanPayload: Record<string, unknown> = {
        teacherId: data.teacherId,
        firstName: data.firstName,
        lastName: data.lastName,
        classLevel: data.classLevel,
        stream: data.stream,
        subjects: data.subjects,
        updatedAt: serverTimestamp(),
      };
      if (data.parentPhone) cleanPayload.parentPhone = data.parentPhone;
      if (data.parentEmail) cleanPayload.parentEmail = data.parentEmail;
      if (data.notes) cleanPayload.notes = data.notes;

      if (editingStudent) {
        await updateDoc(doc(db, 'students', editingStudent.id), cleanPayload);
        if (selectedStudent?.id === editingStudent.id) {
          setSelectedStudent({ ...editingStudent, ...data });
        }
      } else {
        await addDoc(collection(db, 'students'), {
          ...cleanPayload,
          createdAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'students');
    }
  };

  const handleConfirmDeleteStudent = async () => {
    if (!studentToDelete) return;
    try {
      await deleteDoc(doc(db, 'students', studentToDelete.id));
      if (selectedStudent?.id === studentToDelete.id) {
        setSelectedStudent(null);
      }
      setStudentToDelete(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `students/${studentToDelete.id}`);
    }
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
    try {
      const sesPayload: Record<string, unknown> = {
        studentId: data.studentId,
        teacherId: data.teacherId,
        date: data.date,
        durationMinutes: data.durationMinutes,
        subjectId: data.subjectId,
        chapter: data.chapter,
        notion: data.notion,
        objective: data.objective,
        rating: data.rating,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (data.studentUid) sesPayload.studentUid = data.studentUid;
      if (data.contentWorked) sesPayload.contentWorked = data.contentWorked;
      if (data.appreciation) sesPayload.appreciation = data.appreciation;

      await addDoc(collection(db, 'sessions'), sesPayload);

      const subjectName = SUBJECTS.find((s) => s.id === data.subjectId)?.name || 'Mathématiques';
      const existingNotion = notionStatuses.find(
        (n) =>
          n.studentId === data.studentId &&
          n.notion.toLowerCase() === data.notion.toLowerCase()
      );
      if (existingNotion) {
        await updateDoc(doc(db, 'notionStatuses', existingNotion.id), {
          status: notionStatusVal,
          sessionCount: existingNotion.sessionCount + 1,
          updatedAt: serverTimestamp(),
        });
      } else {
        const nsPayload: Record<string, unknown> = {
          studentId: data.studentId,
          teacherId: data.teacherId,
          subject: subjectName,
          chapter: data.chapter,
          notion: data.notion,
          status: notionStatusVal,
          sessionCount: 1,
          updatedAt: serverTimestamp(),
        };
        if (data.studentUid) nsPayload.studentUid = data.studentUid;
        await addDoc(collection(db, 'notionStatuses'), nsPayload);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'sessions');
    }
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
    try {
      const payload: Record<string, unknown> = {
        studentId: data.studentId,
        teacherId: data.teacherId,
        title: data.title,
        status: data.status,
        progressPercent: data.progressPercent,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (data.studentUid) payload.studentUid = data.studentUid;
      if (data.description) payload.description = data.description;
      if (data.targetDate) payload.targetDate = data.targetDate;
      await addDoc(collection(db, 'objectives'), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'objectives');
    }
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
    try {
      const payload: Record<string, unknown> = {
        teacherId: data.teacherId,
        title: data.title,
        chapter: data.chapter,
        subjectId: data.subjectId,
        fileUrl: data.fileUrl,
        fileName: data.fileName,
        fileSize: data.fileSize,
        uploadedAt: serverTimestamp(),
      };
      if (data.studentId) payload.studentId = data.studentId;
      if (data.studentUid) payload.studentUid = data.studentUid;
      if (data.classLevel) payload.classLevel = data.classLevel;
      if (data.stream) payload.stream = data.stream;
      if (data.description) payload.description = data.description;
      if (data.isHomework) payload.isHomework = true;
      if (data.deadlineDays) payload.deadlineDays = data.deadlineDays;

      await addDoc(collection(db, 'resources'), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'resources');
    }
  };

  const handleUpdateNotionStatus = async (
    notion: NotionStatus,
    status: NotionStatus['status']
  ) => {
    try {
      await updateDoc(doc(db, 'notionStatuses', notion.id), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `notionStatuses/${notion.id}`);
    }
  };

  const handleAddCustomNotion = async (
    student: StudentRecord,
    subject: string,
    chapter: string,
    notion: string
  ) => {
    try {
      const payload: Record<string, unknown> = {
        studentId: student.id,
        teacherId: currentUser.uid,
        subject,
        chapter,
        notion,
        status: 'studied',
        sessionCount: 0,
        updatedAt: serverTimestamp(),
      };
      if (student.uid) payload.studentUid = student.uid;
      await addDoc(collection(db, 'notionStatuses'), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'notionStatuses');
    }
  };

  const handleUpdateObjectiveStatus = async (
    objective: Objective,
    status: Objective['status']
  ) => {
    try {
      await updateDoc(doc(db, 'objectives', objective.id), {
        status,
        progressPercent: status === 'achieved' ? 100 : objective.progressPercent,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `objectives/${objective.id}`);
    }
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
    try {
      const payload: Record<string, unknown> = {
        studentId: data.studentId,
        studentName: data.studentName,
        teacherId: currentUser.uid,
        subject: data.subject,
        notion: data.notion,
        sessionDate: data.sessionDate,
        sessionTime: data.sessionTime,
        keyPoints: data.keyPoints,
        status: 'scheduled',
        createdAt: serverTimestamp(),
      };
      if (data.studentUid) payload.studentUid = data.studentUid;
      if (data.schoolLogId) payload.schoolLogId = data.schoolLogId;
      await addDoc(collection(db, 'scheduledSessions'), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'scheduledSessions');
    }
  };

  const handleDeleteScheduledSession = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'scheduledSessions', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `scheduledSessions/${id}`);
    }
  };

  const handleUpdateScheduledStatus = async (
    id: string,
    status: ScheduledSession['status']
  ) => {
    try {
      await updateDoc(doc(db, 'scheduledSessions', id), { status });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `scheduledSessions/${id}`);
    }
  };

  const handleReviewSubmission = async (
    submission: AssignmentSubmission,
    status: 'validated' | 'needs_revision',
    feedback: string
  ) => {
    try {
      const updatePayload: Record<string, unknown> = { status };
      if (feedback) {
        updatePayload.teacherFeedback = feedback.slice(0, 1000);
      }
      await updateDoc(doc(db, 'submissions', submission.id), updatePayload);

      if (isAdmin && submission.studentUid) {
        const now = new Date();
        await addDoc(collection(db, 'notifications'), {
          recipientUid: submission.studentUid,
          recipientRole: 'student',
          type: 'general',
          title:
            status === 'validated'
              ? 'Devoir validé'
              : 'Révision demandée sur votre devoir',
          message: feedback
            ? `${
                status === 'validated'
                  ? 'Votre devoir a été validé.'
                  : 'Une correction est demandée.'
              } Appréciation : ${feedback}`.slice(0, 600)
            : status === 'validated'
            ? 'Votre devoir rendu a été validé par la Direction / votre enseignant.'
            : 'Votre enseignant / la Direction demande une révision sur votre devoir.',
          read: false,
          date: now.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }),
          time: now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
          createdAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `submissions/${submission.id}`);
    }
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
      try {
        const studentName = `${myStudentRecord.firstName} ${myStudentRecord.lastName}`;
        await addDoc(collection(db, 'schoolLogs'), {
          studentId: myStudentRecord.id,
          studentUid: currentUser.uid,
          studentName,
          teacherId: myStudentRecord.teacherId,
          subject: data.subject,
          chapterOrNotion: data.chapterOrNotion,
          courseDate: data.courseDate,
          comprehensionLevel: data.comprehensionLevel,
          createdAt: serverTimestamp(),
        });
        const now = new Date();
        await addDoc(collection(db, 'notifications'), {
          recipientUid: 'admin',
          recipientRole: 'admin',
          type: 'session_alert',
          title: `Notion déclarée (${data.subject})`,
          message: `${studentName} a déclaré la notion « ${data.chapterOrNotion} » (${
            data.comprehensionLevel === 'en_difficulte'
              ? 'En difficulté'
              : data.comprehensionLevel === 'a_approfondir'
              ? 'À approfondir'
              : 'Bien compris'
          }).`,
          studentName,
          read: false,
          date: now.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }),
          time: now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'schoolLogs');
      }
    };

    const handleDeleteSchoolLog = async (id: string) => {
      try {
        await deleteDoc(doc(db, 'schoolLogs', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `schoolLogs/${id}`);
      }
    };

    const handleSaveEvaluation = async (
      evalData: Omit<Evaluation, 'id' | 'createdAt'>
    ): Promise<Evaluation | null> => {
      try {
        const payload: Record<string, unknown> = {
          studentId: evalData.studentId,
          studentUid: currentUser.uid,
          teacherId: evalData.teacherId || currentUser.uid,
          classLevel: evalData.classLevel,
          subject: evalData.subject,
          title: evalData.title,
          totalScore: evalData.totalScore,
          instructions: evalData.instructions,
          exercises: evalData.exercises,
          createdAt: serverTimestamp(),
        };
        if (evalData.studentName) payload.studentName = evalData.studentName;
        if (evalData.stream) payload.stream = evalData.stream;
        if (evalData.notionsEvaluated) payload.notionsEvaluated = evalData.notionsEvaluated;
        if (evalData.deadline) payload.deadline = evalData.deadline;

        const ref = await addDoc(collection(db, 'evaluations'), payload);
        return { ...evalData, id: ref.id };
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'evaluations');
      }
    };

    const handleSubmitAssignment = async (data: {
      evaluationId: string;
      teacherId?: string;
      comment: string;
      fileName?: string;
      fileSize?: number;
      fileDataUrl?: string;
    }) => {
      try {
        const payload: Record<string, unknown> = {
          evaluationId: data.evaluationId,
          studentId: myStudentRecord?.id || currentUser.uid,
          studentUid: currentUser.uid,
          status: 'submitted',
          submittedAt: new Date().toLocaleString('fr-FR'),
          createdAt: serverTimestamp(),
        };
        if (data.teacherId) payload.teacherId = data.teacherId;
        if (data.comment) payload.comment = data.comment;
        if (data.fileName) payload.fileName = data.fileName;
        if (data.fileSize !== undefined) payload.fileSize = data.fileSize;
        if (data.fileDataUrl) payload.fileDataUrl = data.fileDataUrl;

        await addDoc(collection(db, 'submissions'), payload);
        const now = new Date();
        const studentName = myStudentRecord
          ? `${myStudentRecord.firstName} ${myStudentRecord.lastName}`
          : currentUser.name;
        await addDoc(collection(db, 'notifications'), {
          recipientUid: 'admin',
          recipientRole: 'admin',
          type: 'session_alert',
          title: 'Nouveau devoir rendu',
          message: `${studentName} a soumis un travail${data.fileName ? ` (${data.fileName})` : ''}.`,
          studentName,
          read: false,
          date: now.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }),
          time: now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'submissions');
      }
    };

    return (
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
