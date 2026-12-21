import type {ActivityLog, UserRole} from '../../src/types.ts';
import {makeId, readJson, writeJson} from './jsonStore.ts';

export function logActivity(
  actor: {id: string; name: string; role: UserRole | 'system'},
  action: string,
  target: string,
): void {
  const current = readJson<ActivityLog[]>('activity', []);
  current.unshift({
    id: makeId('act'),
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action,
    target,
    timestamp: new Date().toISOString(),
  });
  writeJson('activity', current.slice(0, 150));
}

