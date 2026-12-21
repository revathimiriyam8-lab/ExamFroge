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
    phone: parsed.data.phone ?? target.phone,
    active: parsed.data.active ?? target.active,
    passwordHash: parsed.data.password ? hashPassword(parsed.data.password) : target.passwordHash,
  };
  if (parsed.data.active === false) revokeSessionsForUser(target.id);
  saveUsers(users);
  if (req.user) logActivity(req.user, 'Updated student record', users[idx].name);
  res.json({student: toPublicUser(users[idx])});
});

router.delete('/students/:id', requireRole('admin'), (req: AuthedRequest, res) => {
  const users = getUsers();
  const target = users.find((u) => u.id === req.params.id && u.role === 'student');
  if (!target) {
    res.status(404).json({error: 'Student not found.'});
    return;
  }
  saveUsers(users.filter((u) => u.id !== target.id));
  revokeSessionsForUser(target.id);
  if (req.user) logActivity(req.user, 'Removed student record', target.name);
  res.json({ok: true});
});

router.get('/students/:id/history', requireRole('admin', 'teacher'), (req, res) => {
  const attempts = readJson<Attempt[]>('attempts', []).filter((a) => a.studentId === req.params.id);
  const exams = readJson<Exam[]>('exams', []);
  const subjects = readJson<Subject[]>('subjects', []);
  const examMap = new Map(exams.map((e) => [e.id, e]));
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  const history = attempts
    .map((a) => {
      const exam = examMap.get(a.examId);
      return {
        ...a,
        examTitle: exam?.title || 'Deleted Exam',
        subjectName: subjectMap.get(exam?.subjectId || '')?.name || 'General',
        passingMarks: exam?.passingMarks ?? 0,
      };
    })
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());

  res.json({history});
});

const teacherSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(120),
  password: z.string().min(6).max(128).optional(),
  teacherCode: z.string().trim().max(40).optional(),
  department: z.string().trim().max(100).optional(),
  subjectIds: z.array(z.string()).optional(),
  classIds: z.array(z.string()).optional(),
  canCreateExams: z.boolean().optional(),
  active: z.boolean().optional(),
});

router.get('/teachers', requireRole('admin', 'teacher'), (_req, res) => {
  const exams = readJson<Exam[]>('exams', []);
  const questions = readJson<Question[]>('questions', []);
  const teachers = getUsers()
    .filter((u) => u.role === 'teacher')
    .map((u) => ({
      ...toPublicUser(u),
      examsCreated: exams.filter((e) => e.createdBy === u.id).length,
      questionsCreated: questions.filter((q) => q.createdBy === u.id).length,
    }));
  res.json({teachers});
});

router.post('/teachers', requireRole('admin'), (req: AuthedRequest, res) => {
  const parsed = teacherSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: 'Invalid teacher profile details.'});
    return;
  }
  const users = getUsers();
  const email = parsed.data.email.toLowerCase();
  if (users.some((u) => u.email.toLowerCase() === email)) {
    res.status(409).json({error: 'A user with this email already exists.'});
    return;
  }
  const count = users.filter((u) => u.role === 'teacher').length + 1;
  const teacher: StoredUser = {
    id: makeId('usr'),
    name: parsed.data.name,
    email,
    passwordHash: hashPassword(parsed.data.password || 'Teacher@123'),
    role: 'teacher',
    active: parsed.data.active ?? true,
    createdAt: new Date().toISOString(),
    teacherCode: parsed.data.teacherCode || `FAC-${120 + count}`,
    department: parsed.data.department || 'Academic Faculty',
    subjectIds: parsed.data.subjectIds || [],
    classIds: parsed.data.classIds || [],
    canCreateExams: parsed.data.canCreateExams ?? true,
  };
  users.push(teacher);
  saveUsers(users);
  if (req.user) logActivity(req.user, 'Added teacher profile', `${teacher.name} (${teacher.teacherCode})`);
  res.status(201).json({teacher: toPublicUser(teacher)});
});

router.put('/teachers/:id', requireRole('admin'), (req: AuthedRequest, res) => {
  const parsed = teacherSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: 'Invalid teacher update details.'});
    return;
  }
  const users = getUsers();
  const idx = users.findIndex((u) => u.id === req.params.id && u.role === 'teacher');
  if (idx === -1) {
    res.status(404).json({error: 'Teacher not found.'});
    return;
  }
  const target = users[idx];
  users[idx] = {
    ...target,
    name: parsed.data.name ?? target.name,
    email: parsed.data.email?.toLowerCase() ?? target.email,
    teacherCode: parsed.data.teacherCode ?? target.teacherCode,
    department: parsed.data.department ?? target.department,
    subjectIds: parsed.data.subjectIds ?? target.subjectIds,
    classIds: parsed.data.classIds ?? target.classIds,
    canCreateExams: parsed.data.canCreateExams ?? target.canCreateExams,
    active: parsed.data.active ?? target.active,
    passwordHash: parsed.data.password ? hashPassword(parsed.data.password) : target.passwordHash,
  };
  if (parsed.data.active === false) revokeSessionsForUser(target.id);
  saveUsers(users);
  if (req.user) logActivity(req.user, 'Updated teacher permissions', users[idx].name);
  res.json({teacher: toPublicUser(users[idx])});
});

router.delete('/teachers/:id', requireRole('admin'), (req: AuthedRequest, res) => {
  const users = getUsers();
  const target = users.find((u) => u.id === req.params.id && u.role === 'teacher');
  if (!target) {
    res.status(404).json({error: 'Teacher not found.'});
    return;
  }
  saveUsers(users.filter((u) => u.id !== target.id));
  revokeSessionsForUser(target.id);
  if (req.user) logActivity(req.user, 'Removed teacher profile', target.name);
  res.json({ok: true});
});

router.get('/users', requireRole('admin'), (_req, res) => {
  res.json({users: getUsers().map(toPublicUser)});
});

router.put('/users/:id/status', requireRole('admin'), (req: AuthedRequest, res) => {
  const schema = z.object({active: z.boolean()});
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: 'Invalid status value.'});
    return;
  }
  if (req.user?.id === req.params.id && !parsed.data.active) {
    res.status(400).json({error: 'You cannot deactivate your own active administrator account.'});
    return;
  }
  const users = getUsers();
  const idx = users.findIndex((u) => u.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({error: 'User not found.'});
    return;
  }
  users[idx].active = parsed.data.active;
  if (!parsed.data.active) revokeSessionsForUser(users[idx].id);
  saveUsers(users);
  if (req.user) {
    logActivity(
      req.user,
      parsed.data.active ? 'Reactivated user account' : 'Deactivated user account',
      users[idx].email,
    );
  }
  res.json({user: toPublicUser(users[idx])});
});

const settingsSchema = z.object({
  institutionName: z.string().trim().min(2).max(160),
  tagline: z.string().trim().max(240),
  academicYear: z.string().trim().min(2).max(40),
  contactEmail: z.string().trim().email(),
  address: z.string().trim().max(240),
  examRules: z.string().trim().max(2000),
  defaultPassingPercent: z.number().min(0).max(100),
  allowSelfRegistration: z.boolean(),
  lateSubmissionGraceSeconds: z.number().min(0).max(300),
});

router.put('/settings', requireRole('admin'), (req: AuthedRequest, res) => {
  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: 'Please check institution settings values.'});
    return;
  }
  writeJson('settings', parsed.data);
  if (req.user) logActivity(req.user, 'Updated institution settings', parsed.data.institutionName);
  res.json({settings: parsed.data});
});

const subjectSchema = z.object({
  name: z.string().trim().min(2).max(100),
  code: z.string().trim().min(2).max(20),
  description: z.string().trim().max(240).default(''),
});

router.post('/subjects', requireRole('admin'), (req: AuthedRequest, res) => {
  const parsed = subjectSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: 'Invalid subject fields.'});
    return;
  }
  const subjects = readJson<Subject[]>('subjects', []);
  const subject: Subject = {id: makeId('sub'), ...parsed.data};
  subjects.push(subject);
  writeJson('subjects', subjects);
  if (req.user) logActivity(req.user, 'Added subject', `${subject.name} (${subject.code})`);
  res.status(201).json({subject});
});

router.delete('/subjects/:id', requireRole('admin'), (req: AuthedRequest, res) => {
  const subjects = readJson<Subject[]>('subjects', []);
  const target = subjects.find((s) => s.id === req.params.id);
  if (!target) {
    res.status(404).json({error: 'Subject not found.'});
    return;
  }
  writeJson('subjects', subjects.filter((s) => s.id !== target.id));
  if (req.user) logActivity(req.user, 'Deleted subject', target.name);
  res.json({ok: true});
});

const classSchema = z.object({
  name: z.string().trim().min(2).max(120),
  course: z.string().trim().min(2).max(100),
  year: z.string().trim().min(2).max(20),
  capacity: z.number().int().min(1).max(1000).default(40),
});

router.post('/classes', requireRole('admin'), (req: AuthedRequest, res) => {
  const parsed = classSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: 'Invalid class fields.'});
    return;
  }
  const classes = readJson<AcademicClass[]>('classes', []);
  const cls: AcademicClass = {id: makeId('cls'), ...parsed.data};
  classes.push(cls);
  writeJson('classes', classes);
  if (req.user) logActivity(req.user, 'Added academic class', cls.name);
  res.status(201).json({academicClass: cls});
});

router.delete('/classes/:id', requireRole('admin'), (req: AuthedRequest, res) => {
  const classes = readJson<AcademicClass[]>('classes', []);
  const target = classes.find((c) => c.id === req.params.id);
  if (!target) {
    res.status(404).json({error: 'Class not found.'});
    return;
  }
  writeJson('classes', classes.filter((c) => c.id !== target.id));
  if (req.user) logActivity(req.user, 'Deleted academic class', target.name);
  res.json({ok: true});
});

router.get('/backup', requireRole('admin'), (req: AuthedRequest, res) => {
  const payload = {
    version: '1.0',
    exportedAt: new Date().toISOString(),
    data: {
      subjects: readJson<Subject[]>('subjects', []),
      classes: readJson<AcademicClass[]>('classes', []),
      questions: readJson<Question[]>('questions', []),
      exams: readJson<Exam[]>('exams', []),
      attempts: readJson<Attempt[]>('attempts', []),
      settings: readJson<InstitutionSettings>('settings', {
        institutionName: 'ExamForge',
        tagline: '',
        academicYear: '2026–2027',
        contactEmail: 'registrar@alderbridge.edu',
        address: '',
        examRules: '',
        defaultPassingPercent: 40,
        allowSelfRegistration: true,
        lateSubmissionGraceSeconds: 15,
      }),
      activity: readJson<ActivityLog[]>('activity', []),
      users: getUsers().map(toPublicUser),
    },
  };
  if (req.user) logActivity(req.user, 'Exported JSON backup', 'Full system snapshot');
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', 'attachment; filename="examforge-backup.json"');
  res.send(JSON.stringify(payload, null, 2));
});

const restoreSchema = z.object({
  data: z.object({
    subjects: z.array(z.record(z.string(), z.unknown())).optional(),
    classes: z.array(z.record(z.string(), z.unknown())).optional(),
    questions: z.array(z.record(z.string(), z.unknown())).optional(),
    exams: z.array(z.record(z.string(), z.unknown())).optional(),
    attempts: z.array(z.record(z.string(), z.unknown())).optional(),
    settings: z.record(z.string(), z.unknown()).optional(),
  }),
});

router.post('/restore', requireRole('admin'), (req: AuthedRequest, res) => {
  const parsed = restoreSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: 'Invalid backup JSON structure. Please select a valid ExamForge backup file.'});
    return;
  }
  const {data} = parsed.data;
  if (Array.isArray(data.subjects)) writeJson('subjects', data.subjects);
  if (Array.isArray(data.classes)) writeJson('classes', data.classes);
  if (Array.isArray(data.questions)) writeJson('questions', data.questions);
  if (Array.isArray(data.exams)) writeJson('exams', data.exams);
  if (Array.isArray(data.attempts)) writeJson('attempts', data.attempts);
  if (data.settings && typeof data.settings === 'object') {
    const existing = readJson<Record<string, unknown>>('settings', {});
    writeJson('settings', {...existing, ...data.settings});
  }
  if (req.user) logActivity(req.user, 'Restored data from JSON backup', 'Academic datasets updated');
  res.json({ok: true, message: 'Backup restored successfully. User credentials remain protected.'});
});

export default router;

