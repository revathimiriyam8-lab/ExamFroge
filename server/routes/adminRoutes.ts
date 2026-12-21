import {Router} from 'express';
import {z} from 'zod';
import type {
  AcademicClass,
  ActivityLog,
  Attempt,
  Exam,
  InstitutionSettings,
  Question,
  Subject,
} from '../../src/types.ts';
import {logActivity} from '../services/activityService.ts';
import {
  type AuthedRequest,
  getUsers,
  hashPassword,
  requireAuth,
  requireRole,
  revokeSessionsForUser,
  saveUsers,
  type StoredUser,
  toPublicUser,
} from '../services/authService.ts';
import {makeId, readJson, writeJson} from '../services/jsonStore.ts';
import {buildDashboardSummary} from '../services/reportingService.ts';

const router = Router();

router.get('/public/institution', (_req, res) => {
  const settings = readJson<InstitutionSettings>('settings', {
    institutionName: 'ExamForge',
    tagline: 'Structured academic evaluation for schools, colleges, and faculty teams.',
    academicYear: '2026–2027',
    contactEmail: 'registrar@alderbridge.edu',
    address: '',
    examRules: '',
    defaultPassingPercent: 40,
    allowSelfRegistration: true,
    lateSubmissionGraceSeconds: 15,
  });
  const classes = readJson<AcademicClass[]>('classes', []);
  res.json({settings, classes});
});

router.use(requireAuth);

router.get('/meta', (_req, res) => {
  const subjects = readJson<Subject[]>('subjects', []);
  const classes = readJson<AcademicClass[]>('classes', []);
  const settings = readJson<InstitutionSettings>('settings', {
    institutionName: 'ExamForge',
    tagline: '',
    academicYear: '2026–2027',
    contactEmail: '',
    address: '',
    examRules: '',
    defaultPassingPercent: 40,
    allowSelfRegistration: true,
    lateSubmissionGraceSeconds: 15,
  });
  res.json({subjects, classes, settings});
});

router.get('/dashboard', requireRole('admin', 'teacher'), (_req, res) => {
  res.json(buildDashboardSummary());
});

const studentSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(120),
  password: z.string().min(6).max(128).optional(),
  studentId: z.string().trim().max(40).optional(),
  classId: z.string().trim().max(80).optional(),
  course: z.string().trim().max(100).optional(),
  enrollmentYear: z.string().trim().max(20).optional(),
  phone: z.string().trim().max(40).optional(),
  active: z.boolean().optional(),
});

router.get('/students', requireRole('admin', 'teacher'), (req, res) => {
  const search = String(req.query.search || '').trim().toLowerCase();
  const classId = String(req.query.classId || '').trim();
  const attempts = readJson<Attempt[]>('attempts', []);
  const students = getUsers()
    .filter((u) => u.role === 'student')
    .filter((u) => !classId || u.classId === classId)
    .filter(
      (u) =>
        !search ||
        u.name.toLowerCase().includes(search) ||
        u.email.toLowerCase().includes(search) ||
        (u.studentId || '').toLowerCase().includes(search),
    )
    .map((u) => {
      const stuAttempts = attempts.filter((a) => a.studentId === u.id && (a.status === 'graded' || a.status === 'submitted'));
      const graded = stuAttempts.filter((a) => a.status === 'graded');
      const avg = graded.length > 0 ? Math.round((graded.reduce((s, a) => s + a.percentage, 0) / graded.length) * 10) / 10 : 0;
      return {
        ...toPublicUser(u),
        examsTaken: stuAttempts.length,
        averagePercentage: avg,
      };
    });
  res.json({students});
});

router.post('/students', requireRole('admin'), (req: AuthedRequest, res) => {
  const parsed = studentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: 'Invalid student profile details.'});
    return;
  }
  const users = getUsers();
  const email = parsed.data.email.toLowerCase();
  if (users.some((u) => u.email.toLowerCase() === email)) {
    res.status(409).json({error: 'A user with this email already exists.'});
    return;
  }
  const count = users.filter((u) => u.role === 'student').length + 1;
  const student: StoredUser = {
    id: makeId('usr'),
    name: parsed.data.name,
    email,
    passwordHash: hashPassword(parsed.data.password || 'Student@123'),
    role: 'student',
    active: parsed.data.active ?? true,
    createdAt: new Date().toISOString(),
    studentId: parsed.data.studentId || `EF-2026-${String(count).padStart(3, '0')}`,
    classId: parsed.data.classId || 'cls_se_a',
    course: parsed.data.course || 'B.Sc Computer Science',
    enrollmentYear: parsed.data.enrollmentYear || '2026',
    phone: parsed.data.phone || '',
  };
  users.push(student);
  saveUsers(users);
  if (req.user) logActivity(req.user, 'Added student record', `${student.name} (${student.studentId})`);
  res.status(201).json({student: toPublicUser(student)});
});

router.put('/students/:id', requireRole('admin'), (req: AuthedRequest, res) => {
  const parsed = studentSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: 'Invalid student update data.'});
    return;
  }
  const users = getUsers();
  const idx = users.findIndex((u) => u.id === req.params.id && u.role === 'student');
  if (idx === -1) {
    res.status(404).json({error: 'Student not found.'});
    return;
  }
  const target = users[idx];
  if (parsed.data.email && parsed.data.email.toLowerCase() !== target.email.toLowerCase()) {
    if (users.some((u) => u.email.toLowerCase() === parsed.data.email!.toLowerCase())) {
      res.status(409).json({error: 'Email is already in use.'});
      return;
    }
  }
  users[idx] = {
    ...target,
    name: parsed.data.name ?? target.name,
    email: parsed.data.email?.toLowerCase() ?? target.email,
    studentId: parsed.data.studentId ?? target.studentId,
    classId: parsed.data.classId ?? target.classId,
    course: parsed.data.course ?? target.course,
    enrollmentYear: parsed.data.enrollmentYear ?? target.enrollmentYear,
