import React, {useCallback, useEffect, useState} from 'react';
import {History, Pencil, Plus, Search, Trash2} from 'lucide-react';
import {apiRequest} from '../api';
import type {AcademicClass, AttemptView, Subject, UserPublic} from '../types';
import {EmptyState, FeedbackBanner, Modal, formatDateTime} from './ui';

interface StudentRow extends UserPublic {
  examsTaken: number;
  averagePercentage: number;
}

interface TeacherRow extends UserPublic {
  examsCreated: number;
  questionsCreated: number;
}

interface PeopleViewProps {
  mode: 'students' | 'teachers';
  currentUser: UserPublic;
  classes: AcademicClass[];
  subjects: Subject[];
}

export function PeopleView({mode, currentUser, classes, subjects}: PeopleViewProps) {
  const isAdmin = currentUser.role === 'admin';
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [teachers, setTeachers] = useState<TeacherRow[]>([]);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{kind: 'success' | 'error'; text: string} | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Student form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [studentId, setStudentId] = useState('');
  const [classId, setClassId] = useState(classes[0]?.id || 'cls_se_a');
  const [course, setCourse] = useState('B.Sc Computer Science');
  const [enrollmentYear, setEnrollmentYear] = useState('2026');
  const [phone, setPhone] = useState('');
  const [active, setActive] = useState(true);

  // Teacher form state
  const [teacherCode, setTeacherCode] = useState('');
  const [department, setDepartment] = useState('Computing & Sciences');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [canCreateExams, setCanCreateExams] = useState(true);

  // History modal
  const [historyStudent, setHistoryStudent] = useState<StudentRow | null>(null);
  const [historyItems, setHistoryItems] = useState<AttemptView[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const classMap = new Map(classes.map((c) => [c.id, c.name]));
  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (mode === 'students') {
        const params = new URLSearchParams();
        if (search.trim()) params.set('search', search.trim());
        if (classFilter) params.set('classId', classFilter);
        const res = await apiRequest<{students: StudentRow[]}>(`/api/students?${params.toString()}`);
        setStudents(res.students);
      } else {
        const res = await apiRequest<{teachers: TeacherRow[]}>('/api/teachers');
        setTeachers(res.teachers);
      }
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Failed to load records.'});
    } finally {
      setLoading(false);
    }
  }, [mode, search, classFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openCreate() {
    setEditingId(null);
    setName('');
    setEmail('');
    setPassword('');
    setStudentId('');
    setClassId(classes[0]?.id || 'cls_se_a');
    setCourse(classes[0]?.course || 'B.Sc Computer Science');
    setEnrollmentYear('2026');
    setPhone('');
    setTeacherCode('');
    setDepartment('Academic Faculty');
    setSelectedSubjects([]);
    setSelectedClasses([]);
    setCanCreateExams(true);
    setActive(true);
    setModalOpen(true);
  }

  function openEditStudent(s: StudentRow) {
    setEditingId(s.id);
    setName(s.name);
    setEmail(s.email);
    setPassword('');
    setStudentId(s.studentId || '');
    setClassId(s.classId || classes[0]?.id || '');
    setCourse(s.course || '');
    setEnrollmentYear(s.enrollmentYear || '2026');
    setPhone(s.phone || '');
    setActive(s.active);
    setModalOpen(true);
  }

  function openEditTeacher(t: TeacherRow) {
    setEditingId(t.id);
    setName(t.name);
    setEmail(t.email);
    setPassword('');
    setTeacherCode(t.teacherCode || '');
    setDepartment(t.department || '');
    setSelectedSubjects(t.subjectIds || []);
    setSelectedClasses(t.classIds || []);
    setCanCreateExams(t.canCreateExams !== false);
    setActive(t.active);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (mode === 'students') {
        const body: Record<string, unknown> = {
          name,
          email,
          studentId: studentId || undefined,
          classId,
          course,
          enrollmentYear,
          phone,
          active,
        };
        if (password.trim()) body.password = password.trim();
        await apiRequest(editingId ? `/api/students/${editingId}` : '/api/students', {
          method: editingId ? 'PUT' : 'POST',
          body: JSON.stringify(body),
        });
        setMessage({kind: 'success', text: editingId ? 'Student profile updated.' : 'Student created.'});
      } else {
        const body: Record<string, unknown> = {
          name,
          email,
          teacherCode: teacherCode || undefined,
          department,
          subjectIds: selectedSubjects,
          classIds: selectedClasses,
          canCreateExams,
          active,
        };
        if (password.trim()) body.password = password.trim();
        await apiRequest(editingId ? `/api/teachers/${editingId}` : '/api/teachers', {
          method: editingId ? 'PUT' : 'POST',
          body: JSON.stringify(body),
        });
        setMessage({kind: 'success', text: editingId ? 'Teacher profile updated.' : 'Teacher created.'});
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Unable to save record.'});
    }
  }

  async function handleDelete(id: string, label: string) {
    if (!window.confirm(`Remove ${label}? This action cannot be undone.`)) return;
    try {
      await apiRequest(mode === 'students' ? `/api/students/${id}` : `/api/teachers/${id}`, {
        method: 'DELETE',
      });
      setMessage({kind: 'success', text: `Removed ${label}.`});
      loadData();
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Unable to delete record.'});
    }
  }

  async function openHistory(s: StudentRow) {
    setHistoryStudent(s);
    setHistoryLoading(true);
    try {
      const res = await apiRequest<{history: AttemptView[]}>(`/api/students/${s.id}/history`);
      setHistoryItems(res.history);
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Unable to load history.'});
    } finally {
      setHistoryLoading(false);
    }
  }

  function toggleSelection(list: string[], id: string, setter: (v: string[]) => void) {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  const filteredTeachers = teachers.filter((t) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      t.name.toLowerCase().includes(q) ||
      t.email.toLowerCase().includes(q) ||
      (t.department || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#2B1428]">
            {mode === 'students' ? 'Student Directory' : 'Faculty & Teacher Management'}
          </h2>
          <p className="text-sm text-[#635160]">
            {mode === 'students'
              ? 'Manage enrollments, filter cohorts, and review individual examination histories.'
              : 'Assign subjects, associate classes, and configure examination creation permissions.'}
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-lg bg-[#C2410C] px-4 py-2 text-sm font-medium text-white hover:bg-[#9A3412] transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            {mode === 'students' ? 'Add Student' : 'Add Teacher'}
          </button>
        )}
      </div>

      {message && (
        <FeedbackBanner kind={message.kind} message={message.text} onDismiss={() => setMessage(null)} />
      )}

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#E6DCD0] bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#635160]" />
          <input
            type="text"
            className="exam-input pl-9"
            placeholder={
              mode === 'students'
                ? 'Search by name, email, or student ID...'
                : 'Search by name, email, or department...'
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {mode === 'students' && (
          <select
            className="exam-input sm:w-64"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
          >
            <option value="">All Classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-[#E6DCD0] bg-white">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#635160]">Loading records...</div>
