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
