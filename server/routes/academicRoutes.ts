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
