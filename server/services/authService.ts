import crypto from 'node:crypto';
import type {NextFunction, Request, Response} from 'express';
import {SESSION_TTL_MS} from '../config.ts';
import type {UserPublic, UserRole} from '../../src/types.ts';
import {readJson, writeJson} from './jsonStore.ts';

export interface StoredUser extends UserPublic {
  passwordHash: string;
}

interface SessionRecord {
  tokenHash: string;
  userId: string;
  createdAt: number;
  expiresAt: number;
}

export interface AuthedRequest extends Request {
  user?: UserPublic;
  sessionToken?: string;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function toPublicUser(user: StoredUser): UserPublic {
  const {passwordHash: _removed, ...pub} = user;
  return pub;
}

export function getUsers(): StoredUser[] {
  return readJson<StoredUser[]>('users', []);
}

export function saveUsers(users: StoredUser[]): void {
  writeJson('users', users);
}

export function createSession(userId: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  const sessions = readJson<SessionRecord[]>('sessions', []).filter((s) => s.expiresAt > now);
  sessions.push({
    tokenHash: hashToken(token),
    userId,
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
  });
  writeJson('sessions', sessions);
  return token;
}

export function revokeSession(token: string): void {
  const target = hashToken(token);
  const sessions = readJson<SessionRecord[]>('sessions', []).filter(
    (s) => s.tokenHash !== target && s.expiresAt > Date.now(),
  );
  writeJson('sessions', sessions);
}

export function revokeSessionsForUser(userId: string): void {
  const sessions = readJson<SessionRecord[]>('sessions', []).filter(
    (s) => s.userId !== userId && s.expiresAt > Date.now(),
  );
  writeJson('sessions', sessions);
}

export function resolveUserByToken(token: string): UserPublic | null {
  if (!token) return null;
  const now = Date.now();
  const sessions = readJson<SessionRecord[]>('sessions', []);
  const target = hashToken(token);
  const session = sessions.find((s) => s.tokenHash === target && s.expiresAt > now);
  if (!session) return null;
  const user = getUsers().find((u) => u.id === session.userId && u.active);
  return user ? toPublicUser(user) : null;
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({error: 'Authentication required. Please sign in.'});
    return;
  }
  const user = resolveUserByToken(token);
  if (!user) {
    res.status(401).json({error: 'Session expired or invalid. Please sign in again.'});
    return;
  }
  req.user = user;
  req.sessionToken = token;
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({error: 'Authentication required.'});
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({error: 'You do not have permission to perform this action.'});
      return;
    }
    next();
  };
}

