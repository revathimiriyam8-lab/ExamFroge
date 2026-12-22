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
