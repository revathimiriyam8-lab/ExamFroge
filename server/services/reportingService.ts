import type {
  AcademicClass,
  ActivityLog,
  Attempt,
  DashboardSummary,
  Difficulty,
  Exam,
  Question,
  ReportData,
  Subject,
} from '../../src/types.ts';
import {getUsers} from './authService.ts';
import {readJson} from './jsonStore.ts';
import {getExamWindowState} from './schedulingService.ts';

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function buildDashboardSummary(): DashboardSummary {
  const users = getUsers();
  const students = users.filter((u) => u.role === 'student');
  const teachers = users.filter((u) => u.role === 'teacher');
  const exams = readJson<Exam[]>('exams', []);
  const questions = readJson<Question[]>('questions', []);
  const attempts = readJson<Attempt[]>('attempts', []);
  const subjects = readJson<Subject[]>('subjects', []);
  const activity = readJson<ActivityLog[]>('activity', []);

  const nowMs = Date.now();
  let upcomingExams = 0;
  let activeExams = 0;
  let completedExams = 0;

  for (const exam of exams) {
    const state = getExamWindowState(exam, nowMs);
    if (state === 'upcoming') upcomingExams += 1;
    else if (state === 'active') activeExams += 1;
    else if (state === 'completed') completedExams += 1;
  }

  const finished = attempts.filter((a) => a.status === 'submitted' || a.status === 'graded');
  const graded = attempts.filter((a) => a.status === 'graded');
  const pendingGrading = attempts.filter((a) => a.status === 'submitted').length;

  const avgPerf =
    graded.length > 0
      ? round1(graded.reduce((sum, a) => sum + a.percentage, 0) / graded.length)
      : 0;
  const passRate =
    graded.length > 0 ? round1((graded.filter((a) => a.passed).length / graded.length) * 100) : 0;

  const subjectBreakdown = subjects.map((subject) => {
    const subjectExams = exams.filter((e) => e.subjectId === subject.id);
    const examIds = new Set(subjectExams.map((e) => e.id));
    const subAttempts = finished.filter((a) => examIds.has(a.examId));
    const subGraded = subAttempts.filter((a) => a.status === 'graded');
    return {
      subjectId: subject.id,
      subjectName: subject.name,
      subjectCode: subject.code,
      examCount: subjectExams.length,
      attemptCount: subAttempts.length,
      averagePercentage:
        subGraded.length > 0
          ? round1(subGraded.reduce((sum, a) => sum + a.percentage, 0) / subGraded.length)
          : 0,
      passRate:
        subGraded.length > 0
          ? round1((subGraded.filter((a) => a.passed).length / subGraded.length) * 100)
          : 0,
    };
  });

