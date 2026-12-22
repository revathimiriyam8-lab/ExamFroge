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

