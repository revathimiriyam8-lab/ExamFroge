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

