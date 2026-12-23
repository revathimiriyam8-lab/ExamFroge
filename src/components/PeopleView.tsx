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
        ) : mode === 'students' ? (
          students.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No matching students"
                description="Adjust your search filter or register a new student profile."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-b border-[#E6DCD0] bg-[#FDFBF8] text-xs font-medium text-[#635160]">
                  <tr>
                    <th className="px-5 py-3">Student ID</th>
                    <th className="px-5 py-3">Name & Email</th>
                    <th className="px-5 py-3">Class & Course</th>
                    <th className="px-5 py-3">Enrolled</th>
                    <th className="px-5 py-3 text-right">Exams</th>
                    <th className="px-5 py-3 text-right">Avg Score</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3ECE2]">
                  {students.map((s) => (
                    <tr key={s.id} className="hover:bg-[#FDFBF8]">
                      <td className="px-5 py-3.5 font-mono text-xs text-[#3E2C3B] tabular-nums">
                        {s.studentId || '—'}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-[#2B1428]">{s.name}</p>
                        <p className="text-xs text-[#635160]">{s.email}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-[#3E2C3B]">{classMap.get(s.classId || '') || 'Unassigned'}</p>
                        <p className="text-xs text-[#635160]">{s.course || '—'}</p>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-[#635160] tabular-nums">
                        {s.enrollmentYear || '2026'}
                        {!s.active && <span className="ml-2 text-[#B91C1C]">Inactive</span>}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums text-[#2B1428]">
                        {s.examsTaken}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono font-semibold tabular-nums text-[#C2410C]">
                        {s.examsTaken > 0 ? `${s.averagePercentage}%` : '—'}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openHistory(s)}
                            className="rounded-md p-1.5 text-[#3E2C3B] hover:bg-[#F3ECE2] cursor-pointer"
                            title="View exam history"
                          >
                            <History className="h-4 w-4" />
                          </button>
                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditStudent(s)}
                                className="rounded-md p-1.5 text-[#3E2C3B] hover:bg-[#F3ECE2] cursor-pointer"
                                title="Edit student"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(s.id, s.name)}
                                className="rounded-md p-1.5 text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                                title="Remove student"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : filteredTeachers.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No matching teachers"
              description="Add a faculty profile to assign subjects and classes."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-[#E6DCD0] bg-[#FDFBF8] text-xs font-medium text-[#635160]">
                <tr>
                  <th className="px-5 py-3">Faculty Code</th>
                  <th className="px-5 py-3">Name & Department</th>
                  <th className="px-5 py-3">Subjects Assigned</th>
                  <th className="px-5 py-3">Permissions</th>
                  <th className="px-5 py-3 text-right">Activity</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3ECE2]">
                {filteredTeachers.map((t) => (
                  <tr key={t.id} className="hover:bg-[#FDFBF8]">
                    <td className="px-5 py-3.5 font-mono text-xs text-[#3E2C3B] tabular-nums">
                      {t.teacherCode || '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#2B1428]">{t.name}</p>
                      <p className="text-xs text-[#635160]">
                        {t.department} · {t.email}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#3E2C3B]">
                      {(t.subjectIds || []).length > 0
                        ? (t.subjectIds || []).map((id) => subjectMap.get(id) || id).join(', ')
                        : 'No subjects assigned'}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-medium">
                      <span className={t.canCreateExams !== false ? 'text-[#15803D]' : 'text-[#B45309]'}>
                        {t.canCreateExams !== false ? 'Can create exams' : 'Grading only'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs text-[#635160] tabular-nums">
                      {t.examsCreated} exams · {t.questionsCreated} questions
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {isAdmin && (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditTeacher(t)}
                            className="rounded-md p-1.5 text-[#3E2C3B] hover:bg-[#F3ECE2] cursor-pointer"
                            title="Edit teacher"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(t.id, t.name)}
                            className="rounded-md p-1.5 text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                            title="Remove teacher"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        title={
          editingId
            ? mode === 'students'
              ? 'Edit Student Profile'
              : 'Edit Teacher Profile'
            : mode === 'students'
              ? 'Add New Student'
              : 'Add New Teacher'
        }
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Full Name</label>
              <input className="exam-input" required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Email Address</label>
              <input
                type="email"
                className="exam-input"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">
                {editingId ? 'New Password (optional)' : 'Initial Password (default applied if blank)'}
              </label>
              <input
                type="password"
                className="exam-input"
                minLength={6}
                placeholder={editingId ? 'Leave blank to keep unchanged' : 'Min 6 characters'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">
                {mode === 'students' ? 'Student ID' : 'Faculty Code'}
              </label>
              <input
                className="exam-input"
                placeholder={mode === 'students' ? 'Auto-generated if blank' : 'e.g. FAC-125'}
                value={mode === 'students' ? studentId : teacherCode}
                onChange={(e) =>
                  mode === 'students' ? setStudentId(e.target.value) : setTeacherCode(e.target.value)
                }
              />
            </div>
          </div>

          {mode === 'students' ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Class Cohort</label>
                <select className="exam-input" value={classId} onChange={(e) => setClassId(e.target.value)}>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Course</label>
                <input className="exam-input" value={course} onChange={(e) => setCourse(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Enrollment Year</label>
                <input
                  className="exam-input"
                  value={enrollmentYear}
                  onChange={(e) => setEnrollmentYear(e.target.value)}
                />
              </div>
            </div>
          ) : (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Department</label>
                <input
                  className="exam-input"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#3E2C3B]">Assigned Subjects</label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {subjects.map((sub) => (
                    <label
                      key={sub.id}
                      className="flex items-center gap-2 rounded-lg border border-[#E6DCD0] px-3 py-2 text-xs text-[#2B1428] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedSubjects.includes(sub.id)}
                        onChange={() => toggleSelection(selectedSubjects, sub.id, setSelectedSubjects)}
                      />
                      <span>
                        {sub.name} ({sub.code})
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#3E2C3B]">Associated Classes</label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {classes.map((cls) => (
                    <label
                      key={cls.id}
                      className="flex items-center gap-2 rounded-lg border border-[#E6DCD0] px-3 py-2 text-xs text-[#2B1428] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedClasses.includes(cls.id)}
                        onChange={() => toggleSelection(selectedClasses, cls.id, setSelectedClasses)}
                      />
                      <span>{cls.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm text-[#2B1428] cursor-pointer">
                <input
                  type="checkbox"
                  checked={canCreateExams}
                  onChange={(e) => setCanCreateExams(e.target.checked)}
                />
                Allow this teacher to create and publish examinations
              </label>
            </>
          )}

          <label className="flex items-center gap-2 text-sm text-[#2B1428] cursor-pointer">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
            Account active
          </label>

          <div className="flex justify-end gap-2 border-t border-[#E6DCD0] pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-[#D2C4B4] px-4 py-2 text-sm font-medium text-[#3E2C3B] hover:bg-[#F3ECE2] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#C2410C] px-4 py-2 text-sm font-medium text-white hover:bg-[#9A3412] cursor-pointer"
            >
              Save Profile
            </button>
          </div>
        </form>
      </Modal>

      {/* Student Examination History Modal */}
      <Modal
        open={Boolean(historyStudent)}
        title={`Examination History — ${historyStudent?.name || ''}`}
        subtitle={historyStudent ? `${historyStudent.studentId} · ${historyStudent.email}` : undefined}
        onClose={() => setHistoryStudent(null)}
      >
        {historyLoading ? (
          <p className="py-6 text-center text-sm text-[#635160]">Loading history...</p>
        ) : historyItems.length === 0 ? (
          <EmptyState
            title="No examination attempts yet"
            description="Completed or in-progress examination sessions will appear here."
          />
        ) : (
          <div className="divide-y divide-[#E6DCD0]">
            {historyItems.map((h) => (
              <div key={h.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                <div>
                  <p className="text-sm font-semibold text-[#2B1428]">{h.examTitle}</p>
                  <p className="text-xs text-[#635160] tabular-nums">
                    {h.subjectName} · {formatDateTime(h.submittedAt || h.startedAt)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-sm font-semibold text-[#2B1428] tabular-nums">
                    {h.marksObtained} / {h.totalMarks} ({h.percentage}%)
                  </p>
                  <p
                    className={`text-xs font-semibold ${
                      h.status === 'graded'
                        ? h.passed
                          ? 'text-[#15803D]'
                          : 'text-[#B91C1C]'
                        : 'text-[#B45309]'
                    }`}
                  >
                    {h.status === 'graded' ? (h.passed ? 'Passed' : 'Failed') : 'Pending Grading'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}

