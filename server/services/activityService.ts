import type {ActivityLog, UserRole} from '../../src/types.ts';
import {makeId, readJson, writeJson} from './jsonStore.ts';

export function logActivity(
  actor: {id: string; name: string; role: UserRole | 'system'},
  action: string,
  target: string,
): void {
  const current = readJson<ActivityLog[]>('activity', []);
  current.unshift({
