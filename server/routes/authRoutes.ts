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
