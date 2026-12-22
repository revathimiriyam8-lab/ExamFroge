import {Router} from 'express';
import {z} from 'zod';
import type {InstitutionSettings} from '../../src/types.ts';
import {logActivity} from '../services/activityService.ts';
import {
  type AuthedRequest,
  createSession,
  getUsers,
  hashPassword,
  requireAuth,
  revokeSession,
  saveUsers,
  toPublicUser,
  verifyPassword,
} from '../services/authService.ts';
import {makeId, readJson} from '../services/jsonStore.ts';

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(120),
  password: z.string().min(6).max(128),
  role: z.enum(['student', 'teacher']).default('student'),
  course: z.string().trim().max(100).optional(),
  classId: z.string().trim().max(80).optional(),
  department: z.string().trim().max(100).optional(),
});

router.post('/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: 'Please enter a valid email and password.'});
    return;
  }

  const email = parsed.data.email.trim().toLowerCase();
  const user = getUsers().find((u) => u.email.toLowerCase() === email);
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    res.status(401).json({error: 'Invalid email or password.'});
    return;
  }
  if (!user.active) {
    res.status(403).json({error: 'This account has been deactivated. Contact an administrator.'});
    return;
  }

  const token = createSession(user.id);
  res.json({token, user: toPublicUser(user)});
});

router.post('/register', (req, res) => {
  const settings = readJson<InstitutionSettings>('settings', {
    institutionName: 'ExamForge',
    tagline: '',
    academicYear: '2026-2027',
    contactEmail: '',
    address: '',
    examRules: '',
    defaultPassingPercent: 40,
    allowSelfRegistration: true,
    lateSubmissionGraceSeconds: 15,
  });

  if (!settings.allowSelfRegistration) {
    res.status(403).json({error: 'Self-registration is currently disabled by the administrator.'});
    return;
  }

  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({error: 'Please complete all required registration fields (password min 6 chars).'});
    return;
  }

  const users = getUsers();
  const email = parsed.data.email.toLowerCase();
  if (users.some((u) => u.email.toLowerCase() === email)) {
    res.status(409).json({error: 'An account with this email already exists.'});
    return;
  }

  const id = makeId('usr');
  const studentCount = users.filter((u) => u.role === 'student').length + 1;
  const teacherCount = users.filter((u) => u.role === 'teacher').length + 1;

  const newUser = {
    id,
    name: parsed.data.name,
    email,
    passwordHash: hashPassword(parsed.data.password),
    role: parsed.data.role,
    active: true,
    createdAt: new Date().toISOString(),
    ...(parsed.data.role === 'student'
      ? {
          studentId: `EF-2026-${String(studentCount).padStart(3, '0')}`,
          classId: parsed.data.classId || 'cls_se_a',
          course: parsed.data.course || 'B.Sc Computer Science',
          enrollmentYear: '2026',
        }
      : {
          teacherCode: `FAC-${120 + teacherCount}`,
          department: parsed.data.department || 'General Studies',
          subjectIds: [],
          classIds: [],
          canCreateExams: true,
        }),
  };

  users.push(newUser);
  saveUsers(users);

  logActivity(
    {id: newUser.id, name: newUser.name, role: newUser.role},
    `Registered new ${newUser.role} account`,
    newUser.email,
  );

  const token = createSession(newUser.id);
  res.status(201).json({token, user: toPublicUser(newUser)});
});

router.get('/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({user: req.user});
});

router.post('/logout', requireAuth, (req: AuthedRequest, res) => {
  if (req.sessionToken) {
    revokeSession(req.sessionToken);
  }
  res.json({ok: true});
});

export default router;

