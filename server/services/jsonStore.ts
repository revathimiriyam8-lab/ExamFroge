import fs from 'node:fs';
import path from 'node:path';
import {DATA_DIR, FILES, type DataFileKey} from '../config.ts';

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
}

function resolveSafePath(filename: string): string {
  const resolved = path.resolve(DATA_DIR, filename);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path');
  }
  return resolved;
}

export function readJson<T>(key: DataFileKey, fallback: T): T {
  ensureDataDir();
  const filePath = resolveSafePath(FILES[key]);
  if (!fs.existsSync(filePath)) {
    return fallback;
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    if (!raw.trim()) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJson<T>(key: DataFileKey, value: T): void {
  ensureDataDir();
  const filePath = resolveSafePath(FILES[key]);
  const tmpPath = resolveSafePath(`${FILES[key]}.tmp.${process.pid}.${Date.now()}`);
  fs.writeFileSync(tmpPath, JSON.stringify(value, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

export function existsJson(key: DataFileKey): boolean {
  ensureDataDir();
  return fs.existsSync(resolveSafePath(FILES[key]));
}

export function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

