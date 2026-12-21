import {Router} from 'express';
import {z} from 'zod';
import type {AcademicClass, Attempt, Exam, Question, Subject} from '../../src/types.ts';
import {logActivity} from '../services/activityService.ts';
import {type AuthedRequest, getUsers, requireAuth, requireRole} from '../services/authService.ts';
import {
  applyManualGrading,
  evaluateAttemptOnSubmit,
  stripQuestionAnswer,
} from '../services/evaluationService.ts';
import {makeId, readJson, writeJson} from '../services/jsonStore.ts';
import {buildReportData, reportToCsv} from '../services/reportingService.ts';
import {
  computeSessionExpiry,
  getExamWindowState,
  isStudentAssignedToExam,
  shuffleIds,
} from '../services/schedulingService.ts';

const router = Router();
router.use(requireAuth);

function finalizeIfExpired(attempt: Attempt, exams: Exam[], questions: Question[]): Attempt {
  if (attempt.status !== 'in_progress') return attempt;
  const nowMs = Date.now();
  const expiresMs = new Date(attempt.expiresAt).getTime();
  if (nowMs <= expiresMs) return attempt;

  const exam = exams.find((e) => e.id === attempt.examId);
  if (!exam) return attempt;
  const qMap = new Map(questions.map((q) => [q.id, q]));
  return evaluateAttemptOnSubmit(attempt, exam, qMap, true);
}

// ---- Student Examination Portal ----
router.get('/student/exams', requireRole('student'), (req: AuthedRequest, res) => {
  const user = req.user!;
  const exams = readJson<Exam[]>('exams', []);
  const subjects = readJson<Subject[]>('subjects', []);
  const attempts = readJson<Attempt[]>('attempts', []);
  const questions = readJson<Question[]>('questions', []);
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  let dirty = false;
  const updatedAttempts = attempts.map((a) => {
    if (a.studentId === user.id && a.status === 'in_progress') {
      const next = finalizeIfExpired(a, exams, questions);
      if (next !== a) dirty = true;
      return next;
    }
    return a;
  });
  if (dirty) writeJson('attempts', updatedAttempts);

  const visible = exams
    .filter((e) => e.status === 'published' && isStudentAssignedToExam(user, e))
    .map((e) => {
      const attempt = updatedAttempts.find((a) => a.examId === e.id && a.studentId === user.id);
      return {
        ...e,
        subjectName: subjectMap.get(e.subjectId)?.name || 'General',
        windowState: getExamWindowState(e),
        questionCount: e.questionIds.length,
        attempt: attempt
          ? {
              id: attempt.id,
              status: attempt.status,
              startedAt: attempt.startedAt,
              expiresAt: attempt.expiresAt,
              submittedAt: attempt.submittedAt,
              autoSubmitted: attempt.autoSubmitted,
              marksObtained: e.resultsPublished ? attempt.marksObtained : undefined,
              totalMarks: attempt.totalMarks,
              percentage: e.resultsPublished ? attempt.percentage : undefined,
              passed: e.resultsPublished ? attempt.passed : undefined,
            }
          : null,
      };
    })
    .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());

