export type UserRole = 'student' | 'teacher' | 'admin';

export type AccountStatus = 'pending' | 'approved' | 'rejected' | 'suspended' | 'disabled';

export interface UserProfile {
  uid: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  status: AccountStatus;
  classLevel?: string;
  stream?: string;
  subject?: string;
  studentId?: string;
  rejectionReason?: string;
  approvedBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  approvedAt?: unknown;
}

export interface AccountRequest {
  id: string;
  uid: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  role: 'student' | 'teacher';
  status: AccountStatus;
  classLevel?: string;
  subject?: string;
  phone?: string;
  rejectionReason?: string;
  reviewedBy?: string;
  requestedAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  reviewedAt?: unknown;
}

export type NotificationType =
  | 'account_registration'
  | 'account_approved'
  | 'account_rejected'
  | 'account_suspended'
  | 'account_reactivated'
  | 'account_disabled'
  | 'session_alert'
  | 'general';

export interface AppNotification {
  id: string;
  recipientUid: string;
  recipientRole: 'admin' | 'student' | 'teacher';
  type: NotificationType;
  title: string;
  message: string;
  rejectionReason?: string;
  accountRequestId?: string;
  relatedRole?: string;
  relatedName?: string;
  relatedEmail?: string;
  relatedSubject?: string;
  relatedClassLevel?: string;
  studentName?: string;
  read: boolean;
  date: string;
  time: string;
  createdAt?: unknown;
}

export interface StudentRecord {
  id: string;
  uid?: string;
  teacherId: string;
  firstName: string;
  lastName: string;
  classLevel: string;
  stream: string;
  subjects?: string[];
  parentPhone?: string;
  parentEmail?: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SessionRating {
  understanding: number;
  autonomy: number;
  methodology: number;
  engagement: number;
  progression: number;
  calculatedScore: number;
  comprehensionScore?: number;
}

export interface PedagogicalSession {
  id: string;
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
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Objective {
  id: string;
  studentId: string;
  studentUid?: string;
  teacherId: string;
  title: string;
  description?: string;
  targetDate?: string;
  status: 'in_progress' | 'achieved' | 'delayed';
  progressPercent: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotionStatus {
  id: string;
  studentId: string;
  studentUid?: string;
  teacherId: string;
  subject: string;
  chapter: string;
  notion: string;
  status: 'studied' | 'assimilated' | 'to_reinforce';
  sessionCount: number;
  updatedAt?: unknown;
}

export interface PdfResource {
  id: string;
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
  uploadedAt: string;
  isHomework?: boolean;
  deadlineDays?: number;
}

export interface SchoolLog {
  id: string;
  studentId: string;
  studentUid: string;
  studentName: string;
  teacherId: string;
  subject: string;
  chapterOrNotion: string;
  courseDate: string;
  comprehensionLevel: 'bien_compris' | 'a_approfondir' | 'en_difficulte';
  createdAt?: unknown;
}

export interface ScheduledSession {
  id: string;
  studentId: string;
  studentUid?: string;
  studentName: string;
  teacherId: string;
  schoolLogId?: string;
  subject: string;
  notion: string;
  sessionDate: string;
  sessionTime: string;
  keyPoints: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  createdAt?: unknown;
}

export interface EvaluationExercise {
  id?: string;
  title: string;
  points: number;
  statement: string;
  solution?: string;
}

export interface Evaluation {
  id: string;
  studentId: string;
  studentUid?: string;
  studentName?: string;
  teacherId: string;
  classLevel: string;
  stream?: string;
  subject: string;
  notionsEvaluated?: string[];
  title: string;
  totalScore: number;
  deadline?: string;
  instructions: string;
  exercises: EvaluationExercise[];
  createdAt?: unknown;
}

export interface AssignmentSubmission {
  id: string;
  evaluationId: string;
  studentId: string;
  studentUid: string;
  teacherId?: string;
  comment?: string;
  fileName?: string;
  fileSize?: number;
  fileDataUrl?: string;
  status: 'submitted' | 'validated' | 'needs_revision';
  teacherFeedback?: string;
  submittedAt: string;
  createdAt?: unknown;
}
