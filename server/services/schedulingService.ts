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
  if (student.classId && exam.assignedClassIds.includes(student.classId)) return true;
  return false;
}

export function computeSessionExpiry(exam: Exam, startedAtMs: number): string {
  const durationEnd = startedAtMs + exam.durationMinutes * 60 * 1000;
  const examEnd = new Date(exam.endDate).getTime();
  const effectiveEnd = Number.isNaN(examEnd) ? durationEnd : Math.min(durationEnd, examEnd);
  return new Date(Math.max(startedAtMs + 60_000, effectiveEnd)).toISOString();
}

export function shuffleIds(ids: string[]): string[] {
  const copy = [...ids];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

