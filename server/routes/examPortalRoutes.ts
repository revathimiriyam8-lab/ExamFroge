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

  res.json({exams: visible});
});

router.post('/attempts/start', requireRole('student'), (req: AuthedRequest, res) => {
  const schema = z.object({examId: z.string().min(1)});
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: 'Examination ID is required.'});
    return;
  }

  const user = req.user!;
  const exams = readJson<Exam[]>('exams', []);
  const exam = exams.find((e) => e.id === parsed.data.examId && e.status === 'published');
  if (!exam || !isStudentAssignedToExam(user, exam)) {
    res.status(404).json({error: 'Examination not available for your account.'});
    return;
  }

  const questions = readJson<Question[]>('questions', []);
  const qMap = new Map(questions.map((q) => [q.id, q]));
  const attempts = readJson<Attempt[]>('attempts', []);

  let existing = attempts.find((a) => a.examId === exam.id && a.studentId === user.id);
  if (existing) {
    if (existing.status === 'in_progress') {
      const checked = finalizeIfExpired(existing, exams, questions);
      if (checked !== existing) {
        const nextAll = attempts.map((a) => (a.id === checked.id ? checked : a));
        writeJson('attempts', nextAll);
        res.status(409).json({
          error: 'Your examination session has expired and was automatically submitted.',
          attempt: checked,
        });
        return;
      }
      const orderedQuestions = existing.questionOrder
        .map((id) => qMap.get(id))
        .filter((q): q is Question => Boolean(q))
        .map(stripQuestionAnswer);
      res.json({attempt: existing, exam, questions: orderedQuestions});
      return;
    }
    res.status(409).json({error: 'You have already submitted this examination.'});
    return;
  }

  const state = getExamWindowState(exam);
  if (state === 'upcoming') {
    res.status(403).json({error: 'This examination window has not opened yet.'});
    return;
  }
  if (state === 'completed') {
    res.status(403).json({error: 'This examination window has already closed.'});
    return;
  }

  const nowMs = Date.now();
  const questionOrder = exam.randomizeQuestions ? shuffleIds(exam.questionIds) : [...exam.questionIds];
  const attempt: Attempt = {
    id: makeId('att'),
    examId: exam.id,
    studentId: user.id,
    questionOrder,
    answers: {},
    startedAt: new Date(nowMs).toISOString(),
    expiresAt: computeSessionExpiry(exam, nowMs),
    status: 'in_progress',
    marksObtained: 0,
    totalMarks: exam.totalMarks,
    percentage: 0,
    passed: false,
  };

  attempts.push(attempt);
  writeJson('attempts', attempts);
  logActivity(user, 'Started examination session', exam.title);

  const orderedQuestions = questionOrder
    .map((id) => qMap.get(id))
    .filter((q): q is Question => Boolean(q))
    .map(stripQuestionAnswer);

  res.status(201).json({attempt, exam, questions: orderedQuestions});
});

router.put('/attempts/:id/answers', requireRole('student'), (req: AuthedRequest, res) => {
  const schema = z.object({
    questionId: z.string().min(1),
    response: z.string().max(10000),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: 'Invalid answer payload.'});
    return;
  }

  const user = req.user!;
  const attempts = readJson<Attempt[]>('attempts', []);
  const idx = attempts.findIndex((a) => a.id === req.params.id && a.studentId === user.id);
  if (idx === -1) {
    res.status(404).json({error: 'Examination session not found.'});
    return;
  }

  const exams = readJson<Exam[]>('exams', []);
  const questions = readJson<Question[]>('questions', []);
  const checked = finalizeIfExpired(attempts[idx], exams, questions);
  if (checked.status !== 'in_progress') {
    attempts[idx] = checked;
    writeJson('attempts', attempts);
    res.status(409).json({
      error: 'Session has already ended and been submitted.',
      autoSubmitted: checked.autoSubmitted,
    });
    return;
  }

  if (!checked.questionOrder.includes(parsed.data.questionId)) {
    res.status(400).json({error: 'Question does not belong to this examination session.'});
    return;
  }

  const now = new Date().toISOString();
  attempts[idx] = {
    ...checked,
    answers: {
      ...checked.answers,
      [parsed.data.questionId]: {
        questionId: parsed.data.questionId,
        response: parsed.data.response,
        needsReview: false,
        savedAt: now,
      },
    },
  };
  writeJson('attempts', attempts);
  res.json({savedAt: now, expiresAt: attempts[idx].expiresAt});
});

router.post('/attempts/:id/submit', requireRole('student'), (req: AuthedRequest, res) => {
  const schema = z.object({
    answers: z.record(z.string(), z.string().max(10000)).optional(),
    autoSubmitted: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body || {});
  if (!parsed.success) {
    res.status(400).json({error: 'Invalid submission data.'});
    return;
  }

  const user = req.user!;
  const attempts = readJson<Attempt[]>('attempts', []);
  const idx = attempts.findIndex((a) => a.id === req.params.id && a.studentId === user.id);
  if (idx === -1) {
    res.status(404).json({error: 'Examination session not found.'});
    return;
  }

  const current = attempts[idx];
  if (current.status !== 'in_progress') {
    res.json({attempt: current, alreadySubmitted: true});
    return;
  }

  const exams = readJson<Exam[]>('exams', []);
  const exam = exams.find((e) => e.id === current.examId);
  if (!exam) {
    res.status(404).json({error: 'Associated examination not found.'});
    return;
  }

  const questions = readJson<Question[]>('questions', []);
  const qMap = new Map(questions.map((q) => [q.id, q]));
  const mergedAnswers = {...current.answers};
  const now = new Date().toISOString();
  if (parsed.data.answers) {
    for (const [qId, response] of Object.entries(parsed.data.answers)) {
      if (current.questionOrder.includes(qId)) {
        mergedAnswers[qId] = {questionId: qId, response, needsReview: false, savedAt: now};
      }
    }
  }

  const expired = Date.now() > new Date(current.expiresAt).getTime();
  const finalized = evaluateAttemptOnSubmit(
    {...current, answers: mergedAnswers},
    exam,
    qMap,
    Boolean(parsed.data.autoSubmitted || expired),
  );
  attempts[idx] = finalized;
  writeJson('attempts', attempts);

  logActivity(
    user,
    finalized.autoSubmitted ? 'Examination auto-submitted at deadline' : 'Submitted examination',
    exam.title,
  );

  res.json({
    attempt: {
      ...finalized,
      marksObtained: exam.resultsPublished ? finalized.marksObtained : undefined,
      percentage: exam.resultsPublished ? finalized.percentage : undefined,
      passed: exam.resultsPublished ? finalized.passed : undefined,
    },
    resultsPublished: exam.resultsPublished,
  });
});

// ---- Student Results & History ----
router.get('/student/results', requireRole('student'), (req: AuthedRequest, res) => {
  const user = req.user!;
  const attempts = readJson<Attempt[]>('attempts', []).filter(
    (a) => a.studentId === user.id && (a.status === 'submitted' || a.status === 'graded'),
  );
  const exams = readJson<Exam[]>('exams', []);
  const subjects = readJson<Subject[]>('subjects', []);
  const examMap = new Map(exams.map((e) => [e.id, e]));
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  const results = attempts
    .map((a) => {
      const exam = examMap.get(a.examId);
      const published = Boolean(exam?.resultsPublished);
      return {
        id: a.id,
        examId: a.examId,
        examTitle: exam?.title || 'Examination',
        subjectName: subjectMap.get(exam?.subjectId || '')?.name || 'General',
        submittedAt: a.submittedAt,
        autoSubmitted: a.autoSubmitted,
        status: a.status,
        resultsPublished: published,
        totalMarks: a.totalMarks,
        passingMarks: exam?.passingMarks ?? 0,
        marksObtained: published && a.status === 'graded' ? a.marksObtained : undefined,
        percentage: published && a.status === 'graded' ? a.percentage : undefined,
        passed: published && a.status === 'graded' ? a.passed : undefined,
        overallFeedback: published ? a.overallFeedback : undefined,
      };
    })
    .sort((a, b) => new Date(b.submittedAt || 0).getTime() - new Date(a.submittedAt || 0).getTime());

  res.json({results});
});

// ---- Teacher & Admin Evaluation / Grading ----
router.get('/attempts', requireRole('admin', 'teacher'), (req, res) => {
  const examId = String(req.query.examId || '').trim();
  const status = String(req.query.status || '').trim();

  const attempts = readJson<Attempt[]>('attempts', []);
  const exams = readJson<Exam[]>('exams', []);
  const subjects = readJson<Subject[]>('subjects', []);
  const classes = readJson<AcademicClass[]>('classes', []);
  const users = getUsers();

  const examMap = new Map(exams.map((e) => [e.id, e]));
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const classMap = new Map(classes.map((c) => [c.id, c]));
  const userMap = new Map(users.map((u) => [u.id, u]));

  const list = attempts
    .filter((a) => !examId || a.examId === examId)
    .filter((a) => !status || a.status === status)
    .map((a) => {
      const exam = examMap.get(a.examId);
      const stu = userMap.get(a.studentId);
      return {
        ...a,
        examTitle: exam?.title || 'Deleted Exam',
        subjectName: subjectMap.get(exam?.subjectId || '')?.name || 'General',
        studentName: stu?.name || 'Student',
        studentCode: stu?.studentId || '—',
        className: classMap.get(stu?.classId || '')?.name || 'Unassigned',
        passingMarks: exam?.passingMarks ?? 0,
        resultsPublished: exam?.resultsPublished ?? false,
      };
    })
    .sort((a, b) => new Date(b.submittedAt || b.startedAt).getTime() - new Date(a.submittedAt || a.startedAt).getTime());

  res.json({attempts: list});
});

router.get('/attempts/:id/detail', requireRole('admin', 'teacher', 'student'), (req: AuthedRequest, res) => {
  const attempts = readJson<Attempt[]>('attempts', []);
  const attempt = attempts.find((a) => a.id === req.params.id);
  if (!attempt) {
    res.status(404).json({error: 'Attempt not found.'});
    return;
  }

  const exam = readJson<Exam[]>('exams', []).find((e) => e.id === attempt.examId);
  if (!exam) {
    res.status(404).json({error: 'Examination not found.'});
    return;
  }

  if (req.user?.role === 'student') {
    if (attempt.studentId !== req.user.id) {
      res.status(403).json({error: 'You can only view your own attempts.'});
      return;
    }
    if (!exam.resultsPublished || attempt.status !== 'graded') {
      res.status(403).json({error: 'Detailed results are not yet published for this examination.'});
      return;
    }
  }

  const questions = readJson<Question[]>('questions', []);
  const qMap = new Map(questions.map((q) => [q.id, q]));
  const orderedQuestions = attempt.questionOrder
    .map((id) => qMap.get(id))
    .filter((q): q is Question => Boolean(q));

  const stu = getUsers().find((u) => u.id === attempt.studentId);
  const subject = readJson<Subject[]>('subjects', []).find((s) => s.id === exam.subjectId);

  res.json({
    attempt: {
      ...attempt,
      examTitle: exam.title,
      subjectName: subject?.name || 'General',
      studentName: stu?.name || 'Student',
      studentCode: stu?.studentId || '—',
      passingMarks: exam.passingMarks,
      resultsPublished: exam.resultsPublished,
      questions: orderedQuestions,
    },
  });
});

router.post('/attempts/:id/grade', requireRole('admin', 'teacher'), (req: AuthedRequest, res) => {
  const schema = z.object({
    grades: z.record(
      z.string(),
      z.object({
        marks: z.number().min(0),
        feedback: z.string().max(1000).optional(),
      }),
    ),
    overallFeedback: z.string().max(2000).default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: 'Invalid grading values.'});
    return;
  }

  const attempts = readJson<Attempt[]>('attempts', []);
  const idx = attempts.findIndex((a) => a.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({error: 'Attempt not found.'});
    return;
  }
  const exam = readJson<Exam[]>('exams', []).find((e) => e.id === attempts[idx].examId);
  if (!exam) {
    res.status(404).json({error: 'Associated examination not found.'});
    return;
  }

  const qMap = new Map(readJson<Question[]>('questions', []).map((q) => [q.id, q]));
  const updated = applyManualGrading(
    attempts[idx],
    exam,
    qMap,
    parsed.data.grades,
    parsed.data.overallFeedback,
    req.user!.id,
  );
  attempts[idx] = updated;
  writeJson('attempts', attempts);

  if (req.user) logActivity(req.user, `Graded submission (${updated.percentage}%)`, exam.title);
  res.json({attempt: updated});
});

// ---- Reports & Analytics ----
router.get('/reports', requireRole('admin', 'teacher'), (req, res) => {
  const subjectId = String(req.query.subjectId || '').trim() || undefined;
  const classId = String(req.query.classId || '').trim() || undefined;
  res.json(buildReportData({subjectId, classId}));
});

router.get('/reports/export', requireRole('admin', 'teacher'), (req, res) => {
  const format = String(req.query.format || 'csv').toLowerCase();
  const subjectId = String(req.query.subjectId || '').trim() || undefined;
  const classId = String(req.query.classId || '').trim() || undefined;
  const report = buildReportData({subjectId, classId});

  if (format === 'json') {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="examforge-report.json"');
    res.send(JSON.stringify(report, null, 2));
    return;
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="examforge-report.csv"');
  res.send(reportToCsv(report));
});

export default router;

