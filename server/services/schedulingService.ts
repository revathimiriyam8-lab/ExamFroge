import type {Exam, UserPublic} from '../../src/types.ts';

export type ScheduleWindowState = 'draft' | 'archived' | 'upcoming' | 'active' | 'completed';

export function getExamWindowState(exam: Exam, nowMs: number = Date.now()): ScheduleWindowState {
  if (exam.status === 'draft') return 'draft';
  if (exam.status === 'archived') return 'archived';

  const startMs = new Date(exam.startDate).getTime();
  const endMs = new Date(exam.endDate).getTime();

  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return 'upcoming';
  if (nowMs < startMs) return 'upcoming';
  if (nowMs > endMs) return 'completed';
  return 'active';
}

export function isStudentAssignedToExam(student: UserPublic, exam: Exam): boolean {
  if (student.role !== 'student') return false;
  if (exam.assignedStudentIds.includes(student.id)) return true;
