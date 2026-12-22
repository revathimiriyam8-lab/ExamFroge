import path from 'node:path';

export const DATA_DIR = path.resolve(process.cwd(), 'data');

export const FILES = {
  users: 'users.json',
  subjects: 'subjects.json',
  classes: 'classes.json',
  questions: 'questions.json',
  exams: 'exams.json',
  attempts: 'attempts.json',
  activity: 'activity.json',
  settings: 'settings.json',
  sessions: 'sessions.json',
} as const;

export type DataFileKey = keyof typeof FILES;

function parseArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) {
    return process.argv[idx + 1];
  }
  const inline = process.argv.find((arg) => arg.startsWith(`${flag}=`));
  return inline ? inline.slice(flag.length + 1) : undefined;
}

export const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const cliPort = parseArg('--port');
const isProd = process.env.NODE_ENV === 'production';
export const PORT = Number(cliPort || (isProd ? process.env.PORT : 3000) || 3000);
export const HOST = parseArg('--host') || '0.0.0.0';

