import {Router} from 'express';
import {z} from 'zod';
import type {Exam, Question, Subject} from '../../src/types.ts';
import {logActivity} from '../services/activityService.ts';
import {type AuthedRequest, requireAuth, requireRole} from '../services/authService.ts';
import {makeId, readJson, writeJson} from '../services/jsonStore.ts';
import {getExamWindowState} from '../services/schedulingService.ts';

const router = Router();
router.use(requireAuth);

const questionSchema = z.object({
  subjectId: z.string().min(1),
  topic: z.string().trim().min(1).max(120),
  type: z.enum(['mcq', 'true_false', 'short_answer', 'long_answer', 'fill_blank']),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  marks: z.number().min(0.5).max(100),
  text: z.string().trim().min(4).max(2000),
  options: z.array(z.string().trim()).optional(),
  correctAnswer: z.string().trim().min(1).max(2000),
  explanation: z.string().trim().max(1000).optional(),
});

router.get('/questions', requireRole('admin', 'teacher'), (req, res) => {
  const search = String(req.query.search || '').trim().toLowerCase();
  const subjectId = String(req.query.subjectId || '').trim();
  const topic = String(req.query.topic || '').trim().toLowerCase();
  const type = String(req.query.type || '').trim();
  const difficulty = String(req.query.difficulty || '').trim();

  const questions = readJson<Question[]>('questions', [])
    .filter((q) => !subjectId || q.subjectId === subjectId)
    .filter((q) => !type || q.type === type)
    .filter((q) => !difficulty || q.difficulty === difficulty)
    .filter((q) => !topic || q.topic.toLowerCase().includes(topic))
    .filter(
      (q) =>
        !search ||
        q.text.toLowerCase().includes(search) ||
        q.topic.toLowerCase().includes(search),
    )
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  res.json({questions});
});

router.post('/questions', requireRole('admin', 'teacher'), (req: AuthedRequest, res) => {
  const parsed = questionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: 'Please complete all required question fields.'});
    return;
  }
  const data = parsed.data;
  let options = data.options?.filter(Boolean);
  if (data.type === 'true_false') {
    options = ['True', 'False'];
  } else if (data.type === 'mcq' && (!options || options.length < 2)) {
    res.status(400).json({error: 'Multiple-choice questions require at least 2 options.'});
    return;
  }

  const now = new Date().toISOString();
  const question: Question = {
    id: makeId('q'),
    subjectId: data.subjectId,
    topic: data.topic,
    type: data.type,
    difficulty: data.difficulty,
    marks: data.marks,
    text: data.text,
    options,
    correctAnswer: data.correctAnswer,
    explanation: data.explanation || '',
    createdBy: req.user!.id,
    createdAt: now,
    updatedAt: now,
  };
  const questions = readJson<Question[]>('questions', []);
  questions.unshift(question);
  writeJson('questions', questions);
  if (req.user) logActivity(req.user, 'Added question to bank', `${question.topic} (${question.type})`);
  res.status(201).json({question});
});

router.put('/questions/:id', requireRole('admin', 'teacher'), (req: AuthedRequest, res) => {
  const parsed = questionSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: 'Invalid question fields.'});
    return;
  }
  const questions = readJson<Question[]>('questions', []);
  const idx = questions.findIndex((q) => q.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({error: 'Question not found.'});
    return;
  }
  const existing = questions[idx];
  const nextType = parsed.data.type ?? existing.type;
  let nextOptions = parsed.data.options !== undefined ? parsed.data.options.filter(Boolean) : existing.options;
  if (nextType === 'true_false') nextOptions = ['True', 'False'];

  questions[idx] = {
    ...existing,
    ...parsed.data,
    type: nextType,
    options: nextOptions,
    updatedAt: new Date().toISOString(),
  };
  writeJson('questions', questions);
  if (req.user) logActivity(req.user, 'Updated question', questions[idx].topic);
  res.json({question: questions[idx]});
});

router.delete('/questions/:id', requireRole('admin', 'teacher'), (req: AuthedRequest, res) => {
  const questions = readJson<Question[]>('questions', []);
  const target = questions.find((q) => q.id === req.params.id);
  if (!target) {
    res.status(404).json({error: 'Question not found.'});
    return;
  }
  writeJson('questions', questions.filter((q) => q.id !== target.id));
  if (req.user) logActivity(req.user, 'Deleted question', target.topic);
  res.json({ok: true});
});

const examSchema = z.object({
  title: z.string().trim().min(3).max(160),
  subjectId: z.string().min(1),
  description: z.string().trim().max(500).default(''),
  instructions: z.string().trim().max(2000).default(''),
  durationMinutes: z.number().int().min(5).max(360),
  passingMarks: z.number().min(0),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  questionIds: z.array(z.string()).min(1),
  assignedClassIds: z.array(z.string()).default([]),
  assignedStudentIds: z.array(z.string()).default([]),
  randomizeQuestions: z.boolean().default(false),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  resultsPublished: z.boolean().default(false),
});

router.get('/exams', requireRole('admin', 'teacher'), (_req, res) => {
  const exams = readJson<Exam[]>('exams', []);
  const subjects = readJson<Subject[]>('subjects', []);
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const enriched = exams
    .map((e) => ({
      ...e,
      subjectName: subjectMap.get(e.subjectId)?.name || 'General',
      windowState: getExamWindowState(e),
    }))
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  res.json({exams: enriched});
});

router.get('/exams/:id/preview', requireRole('admin', 'teacher'), (req, res) => {
  const exam = readJson<Exam[]>('exams', []).find((e) => e.id === req.params.id);
  if (!exam) {
    res.status(404).json({error: 'Examination not found.'});
    return;
  }
  const qMap = new Map(readJson<Question[]>('questions', []).map((q) => [q.id, q]));
  const questions = exam.questionIds.map((id) => qMap.get(id)).filter((q): q is Question => Boolean(q));
  res.json({exam, questions});
});

router.post('/exams', requireRole('admin', 'teacher'), (req: AuthedRequest, res) => {
  if (req.user?.role === 'teacher' && req.user.canCreateExams === false) {
    res.status(403).json({error: 'Your account does not currently have exam creation permission.'});
    return;
  }
  const parsed = examSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: 'Please check exam title, schedule, duration, and selected questions.'});
    return;
  }
  const data = parsed.data;
  if (new Date(data.endDate).getTime() <= new Date(data.startDate).getTime()) {
    res.status(400).json({error: 'End date must be after start date.'});
    return;
  }
  const qMap = new Map(readJson<Question[]>('questions', []).map((q) => [q.id, q]));
  const validQuestionIds = data.questionIds.filter((id) => qMap.has(id));
  if (validQuestionIds.length === 0) {
    res.status(400).json({error: 'Select at least one valid question from the question bank.'});
    return;
  }
  const totalMarks = Math.round(
    validQuestionIds.reduce((sum, id) => sum + (qMap.get(id)?.marks || 0), 0) * 100,
  ) / 100;

  if (data.passingMarks > totalMarks) {
    res.status(400).json({error: 'Passing marks cannot exceed total marks.'});
    return;
  }

  const now = new Date().toISOString();
  const exam: Exam = {
    id: makeId('exm'),
    ...data,
    questionIds: validQuestionIds,
    totalMarks,
    createdBy: req.user!.id,
    createdAt: now,
    updatedAt: now,
  };
  const exams = readJson<Exam[]>('exams', []);
  exams.unshift(exam);
  writeJson('exams', exams);
  if (req.user) logActivity(req.user, `Created ${exam.status} examination`, exam.title);
  res.status(201).json({exam});
});

router.put('/exams/:id', requireRole('admin', 'teacher'), (req: AuthedRequest, res) => {
  const parsed = examSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: 'Invalid exam update fields.'});
    return;
  }
  const exams = readJson<Exam[]>('exams', []);
  const idx = exams.findIndex((e) => e.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({error: 'Examination not found.'});
    return;
  }
  const existing = exams[idx];
  const nextStart = parsed.data.startDate ?? existing.startDate;
  const nextEnd = parsed.data.endDate ?? existing.endDate;
  if (new Date(nextEnd).getTime() <= new Date(nextStart).getTime()) {
    res.status(400).json({error: 'End date must be after start date.'});
    return;
  }

  const qMap = new Map(readJson<Question[]>('questions', []).map((q) => [q.id, q]));
  const nextQIds = (parsed.data.questionIds ?? existing.questionIds).filter((id) => qMap.has(id));
  const totalMarks = Math.round(
    nextQIds.reduce((sum, id) => sum + (qMap.get(id)?.marks || 0), 0) * 100,
  ) / 100;

  const nextPassing = parsed.data.passingMarks ?? existing.passingMarks;
  exams[idx] = {
    ...existing,
    ...parsed.data,
    questionIds: nextQIds.length > 0 ? nextQIds : existing.questionIds,
    totalMarks: nextQIds.length > 0 ? totalMarks : existing.totalMarks,
    passingMarks: Math.min(nextPassing, nextQIds.length > 0 ? totalMarks : existing.totalMarks),
    updatedAt: new Date().toISOString(),
  };
  writeJson('exams', exams);
  if (req.user) logActivity(req.user, 'Updated examination', exams[idx].title);
  res.json({exam: exams[idx]});
});

router.delete('/exams/:id', requireRole('admin', 'teacher'), (req: AuthedRequest, res) => {
  const exams = readJson<Exam[]>('exams', []);
  const target = exams.find((e) => e.id === req.params.id);
  if (!target) {
    res.status(404).json({error: 'Examination not found.'});
    return;
  }
  writeJson('exams', exams.filter((e) => e.id !== target.id));
  if (req.user) logActivity(req.user, 'Deleted examination', target.title);
  res.json({ok: true});
});

export default router;

