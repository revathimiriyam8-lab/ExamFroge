import type {
  AcademicClass,
  ActivityLog,
  Attempt,
  Exam,
  InstitutionSettings,
  Question,
  Subject,
} from '../../src/types.ts';
import {hashPassword, type StoredUser} from './authService.ts';
import {existsJson, writeJson} from './jsonStore.ts';

function isoOffsetDays(daysFromNow: number, hour = 9, minute = 0): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysFromNow);
  d.setUTCHours(hour, minute, 0, 0);
  return d.toISOString();
}

export function seedIfEmpty(): void {
  if (existsJson('users') && existsJson('exams') && existsJson('questions')) {
    return;
  }

  const subjects: Subject[] = [
    {id: 'sub_cs', name: 'Computer Science', code: 'CS-201', description: 'Data structures, algorithms, and systems fundamentals.'},
    {id: 'sub_math', name: 'Applied Mathematics', code: 'MTH-204', description: 'Linear algebra, probability, and differential equations.'},
    {id: 'sub_phys', name: 'Modern Physics', code: 'PHY-108', description: 'Thermodynamics, optics, and introductory quantum mechanics.'},
    {id: 'sub_hist', name: 'World History', code: 'HIS-112', description: 'Modern political transitions, trade networks, and historiography.'},
    {id: 'sub_bio', name: 'Cell Biology', code: 'BIO-115', description: 'Molecular genetics, metabolism, and cellular signaling.'},
  ];

  const classes: AcademicClass[] = [
    {id: 'cls_se_a', name: 'B.Sc Computer Science — Year 2A', course: 'B.Sc Computer Science', year: '2026-27', capacity: 45},
    {id: 'cls_ds_b', name: 'B.Sc Data Science — Year 2B', course: 'B.Sc Data Science', year: '2026-27', capacity: 40},
    {id: 'cls_ns_a', name: 'B.Sc Natural Sciences — Year 1A', course: 'B.Sc Natural Sciences', year: '2026-27', capacity: 50},
  ];

  const now = new Date().toISOString();
  const demoUsers: StoredUser[] = [
    {
      id: 'usr_admin',
      name: 'Dr. Margaret Vance',
      email: 'admin@examforge.edu',
      passwordHash: hashPassword('Admin@123'),
      role: 'admin',
      active: true,
      department: 'Office of Academic Assessments',
      createdAt: isoOffsetDays(-120),
    },
    {
      id: 'usr_tch_1',
      name: 'Prof. Julian Mercer',
      email: 'teacher@examforge.edu',
      passwordHash: hashPassword('Teacher@123'),
      role: 'teacher',
      active: true,
      teacherCode: 'FAC-104',
      department: 'Computing & Mathematics',
      subjectIds: ['sub_cs', 'sub_math'],
      classIds: ['cls_se_a', 'cls_ds_b'],
      canCreateExams: true,
      createdAt: isoOffsetDays(-105),
    },
    {
      id: 'usr_tch_2',
      name: 'Dr. Priya Nair',
      email: 'priya.nair@examforge.edu',
      passwordHash: hashPassword('Teacher@123'),
      role: 'teacher',
      active: true,
      teacherCode: 'FAC-112',
      department: 'Natural Sciences',
      subjectIds: ['sub_phys', 'sub_bio'],
      classIds: ['cls_ns_a', 'cls_ds_b'],
      canCreateExams: true,
      createdAt: isoOffsetDays(-98),
    },
    {
      id: 'usr_tch_3',
      name: 'Mr. Daniel Okafor',
      email: 'daniel.okafor@examforge.edu',
      passwordHash: hashPassword('Teacher@123'),
      role: 'teacher',
      active: true,
      teacherCode: 'FAC-119',
      department: 'Humanities & History',
      subjectIds: ['sub_hist'],
      classIds: ['cls_se_a', 'cls_ns_a'],
      canCreateExams: true,
      createdAt: isoOffsetDays(-90),
    },
    {
      id: 'usr_stu_1',
      name: 'Aarav Sharma',
      email: 'student@examforge.edu',
      passwordHash: hashPassword('Student@123'),
      role: 'student',
