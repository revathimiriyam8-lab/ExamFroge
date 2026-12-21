export type UserRole = 'admin' | 'teacher' | 'student';

export type QuestionType = 'mcq' | 'true_false' | 'short_answer' | 'long_answer' | 'fill_blank';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type ExamStatus = 'draft' | 'published' | 'archived';

export type AttemptStatus = 'in_progress' | 'submitted' | 'graded';

export interface UserPublic {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  createdAt: string;
  studentId?: string;
  classId?: string;
  course?: string;
  enrollmentYear?: string;
  phone?: string;
  teacherCode?: string;
  department?: string;
  subjectIds?: string[];
  classIds?: string[];
  canCreateExams?: boolean;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  description: string;
}

export interface AcademicClass {
  id: string;
  name: string;
  course: string;
  year: string;
  capacity: number;
}

export interface Question {
  id: string;
  subjectId: string;
  topic: string;
  type: QuestionType;
  difficulty: Difficulty;
  marks: number;
  text: string;
  options?: string[];
  correctAnswer: string;
  explanation?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudentQuestion {
  id: string;
  subjectId: string;
  topic: string;
  type: QuestionType;
  difficulty: Difficulty;
  marks: number;
  text: string;
  options?: string[];
}

export interface Exam {
  id: string;
  title: string;
  subjectId: string;
  description: string;
  instructions: string;
  durationMinutes: number;
  totalMarks: number;
  passingMarks: number;
  startDate: string;
  endDate: string;
  questionIds: string[];
  assignedClassIds: string[];
  assignedStudentIds: string[];
  randomizeQuestions: boolean;
  status: ExamStatus;
  resultsPublished: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AnswerEntry {
  questionId: string;
  response: string;
  autoMarks?: number;
  manualMarks?: number;
  awardedMarks?: number;
  feedback?: string;
  needsReview: boolean;
  savedAt: string;
}

export interface Attempt {
  id: string;
  examId: string;
  studentId: string;
  questionOrder: string[];
  answers: Record<string, AnswerEntry>;
  startedAt: string;
  expiresAt: string;
  submittedAt?: string;
  autoSubmitted?: boolean;
  status: AttemptStatus;
  marksObtained: number;
  totalMarks: number;
  percentage: number;
  passed: boolean;
  gradedBy?: string;
  gradedAt?: string;
  overallFeedback?: string;
}

export interface AttemptView extends Attempt {
  examTitle?: string;
  subjectName?: string;
  studentName?: string;
  studentCode?: string;
  className?: string;
  passingMarks?: number;
  resultsPublished?: boolean;
  questions?: Array<Question | StudentQuestion>;
}

export interface ActivityLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole | 'system';
  action: string;
  target: string;
  timestamp: string;
}

export interface InstitutionSettings {
  institutionName: string;
  tagline: string;
  academicYear: string;
  contactEmail: string;
  address: string;
  examRules: string;
  defaultPassingPercent: number;
  allowSelfRegistration: boolean;
  lateSubmissionGraceSeconds: number;
}

export interface DashboardSummary {
  totalStudents: number;
  totalTeachers: number;
  totalExams: number;
  upcomingExams: number;
  activeExams: number;
  completedExams: number;
  totalQuestions: number;
  pendingGrading: number;
  averagePerformance: number;
  passRate: number;
  recentActivity: ActivityLog[];
  subjectBreakdown: Array<{
    subjectId: string;
    subjectName: string;
    subjectCode: string;
    examCount: number;
    attemptCount: number;
    averagePercentage: number;
    passRate: number;
  }>;
  upcomingList: Exam[];
}

export interface ReportData {
  generatedAt: string;
  summary: {
    totalAttempts: number;
    averagePercentage: number;
    passRate: number;
    highestScore: number;
    lowestScore: number;
  };
  subjectPerformance: Array<{
    subjectId: string;
    subjectName: string;
    code: string;
    attempts: number;
    averageMarks: number;
    averagePercentage: number;
    passPercentage: number;
  }>;
  classPerformance: Array<{
    classId: string;
    className: string;
    course: string;
    students: number;
    attempts: number;
    averagePercentage: number;
    passPercentage: number;
  }>;
  studentRankings: Array<{
    rank: number;
    studentId: string;
    studentCode: string;
    name: string;
    className: string;
    examsTaken: number;
    totalMarksObtained: number;
    totalMarksPossible: number;
    averagePercentage: number;
    passedCount: number;
  }>;
  difficultyAnalysis: Array<{
    difficulty: Difficulty;
    questionCount: number;
    responsesEvaluated: number;
    averageAccuracy: number;
  }>;
  examSummaries: Array<{
    examId: string;
    title: string;
    subjectName: string;
    attempts: number;
    averagePercentage: number;
    passPercentage: number;
    highest: number;
    lowest: number;
  }>;
}

export interface AuthResponse {
  token: string;
  user: UserPublic;
}

