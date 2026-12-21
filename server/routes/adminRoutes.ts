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
