import React, {useCallback, useEffect, useState} from 'react';
import {Download, Plus, Trash2, Upload} from 'lucide-react';
import {apiRequest, downloadAuthenticatedFile} from '../api';
import type {AcademicClass, InstitutionSettings, Subject, UserPublic} from '../types';
import {FeedbackBanner} from './ui';

interface SettingsViewProps {
  settings: InstitutionSettings;
  subjects: Subject[];
  classes: AcademicClass[];
  onMetaChanged: () => Promise<void>;
}

export function SettingsView({settings, subjects, classes, onMetaChanged}: SettingsViewProps) {
  const [form, setForm] = useState<InstitutionSettings>(settings);
  const [users, setUsers] = useState<UserPublic[]>([]);
  const [newSubName, setNewSubName] = useState('');
  const [newSubCode, setNewSubCode] = useState('');
  const [newClassName, setNewClassName] = useState('');
  const [newClassCourse, setNewClassCourse] = useState('');
  const [newClassYear, setNewClassYear] = useState('2026-27');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{kind: 'success' | 'error'; text: string} | null>(null);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const loadUsers = useCallback(async () => {
    try {
      const res = await apiRequest<{users: UserPublic[]}>('/api/users');
      setUsers(res.users);
    } catch {
      // handled silently if not admin
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/api/settings', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      await onMetaChanged();
      setMessage({kind: 'success', text: 'Institution profile and examination rules saved.'});
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Unable to save settings.'});
    } finally {
      setSaving(false);
    }
  }

  async function addSubject(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/subjects', {
        method: 'POST',
        body: JSON.stringify({name: newSubName, code: newSubCode, description: ''}),
      });
      setNewSubName('');
      setNewSubCode('');
      await onMetaChanged();
      setMessage({kind: 'success', text: 'Subject added.'});
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Unable to add subject.'});
    }
  }

  async function deleteSubject(id: string) {
    try {
      await apiRequest(`/api/subjects/${id}`, {method: 'DELETE'});
      await onMetaChanged();
      setMessage({kind: 'success', text: 'Subject deleted.'});
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Unable to delete subject.'});
    }
  }

  async function addClass(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/api/classes', {
        method: 'POST',
        body: JSON.stringify({
          name: newClassName,
          course: newClassCourse || newClassName,
          year: newClassYear,
          capacity: 40,
        }),
      });
      setNewClassName('');
      setNewClassCourse('');
      await onMetaChanged();
      setMessage({kind: 'success', text: 'Academic class added.'});
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Unable to add class.'});
    }
  }

  async function deleteClass(id: string) {
    try {
      await apiRequest(`/api/classes/${id}`, {method: 'DELETE'});
      await onMetaChanged();
      setMessage({kind: 'success', text: 'Class deleted.'});
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Unable to delete class.'});
    }
  }

  async function toggleUserStatus(user: UserPublic) {
    try {
      await apiRequest(`/api/users/${user.id}/status`, {
        method: 'PUT',
        body: JSON.stringify({active: !user.active}),
      });
      setMessage({
        kind: 'success',
        text: `${user.name} account ${!user.active ? 'activated' : 'deactivated'}.`,
      });
      loadUsers();
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Unable to update user status.'});
    }
  }

  async function handleBackupDownload() {
    try {
      await downloadAuthenticatedFile('/api/backup', 'examforge-backup.json');
      setMessage({kind: 'success', text: 'Backup snapshot downloaded as JSON.'});
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Backup failed.'});
    }
  }

  async function handleRestoreFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await apiRequest<{message: string}>('/api/restore', {
        method: 'POST',
        body: JSON.stringify(parsed),
      });
      await onMetaChanged();
      setMessage({kind: 'success', text: res.message || 'Backup restored successfully.'});
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Invalid backup JSON file.'});
    } finally {
      e.target.value = '';
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#2B1428]">Institution Settings</h2>
        <p className="text-sm text-[#635160]">
          Configure academic profile, subjects, classes, examination rules, user access, and JSON backups.
        </p>
      </div>

      {message && (
        <FeedbackBanner kind={message.kind} message={message.text} onDismiss={() => setMessage(null)} />
      )}

      {/* Institution Profile */}
      <form onSubmit={saveSettings} className="rounded-xl border border-[#E6DCD0] bg-white p-6 space-y-4">
        <h3 className="font-display text-lg font-semibold text-[#2B1428]">Institution Profile & Exam Rules</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Institution Name</label>
            <input
              className="exam-input"
              required
              value={form.institutionName}
              onChange={(e) => setForm({...form, institutionName: e.target.value})}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Academic Year</label>
            <input
              className="exam-input"
              required
              value={form.academicYear}
              onChange={(e) => setForm({...form, academicYear: e.target.value})}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Contact Email</label>
            <input
              type="email"
              className="exam-input"
              required
              value={form.contactEmail}
              onChange={(e) => setForm({...form, contactEmail: e.target.value})}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Default Passing %</label>
            <input
              type="number"
              min="0"
              max="100"
              className="exam-input font-mono tabular-nums"
              value={form.defaultPassingPercent}
              onChange={(e) => setForm({...form, defaultPassingPercent: Number(e.target.value)})}
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Address</label>
          <input
            className="exam-input"
            value={form.address}
            onChange={(e) => setForm({...form, address: e.target.value})}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Global Examination Rules</label>
          <textarea
            rows={3}
            className="exam-input"
            value={form.examRules}
            onChange={(e) => setForm({...form, examRules: e.target.value})}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E6DCD0] pt-4">
          <label className="flex items-center gap-2 text-sm text-[#2B1428] cursor-pointer">
            <input
              type="checkbox"
              checked={form.allowSelfRegistration}
              onChange={(e) => setForm({...form, allowSelfRegistration: e.target.checked})}
            />
            Allow student & teacher self-registration
          </label>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#C2410C] px-5 py-2 text-sm font-medium text-white hover:bg-[#9A3412] disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* Subjects & Classes */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-[#E6DCD0] bg-white p-6">
          <h3 className="font-display text-lg font-semibold text-[#2B1428]">Subjects</h3>
          <form onSubmit={addSubject} className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              className="exam-input flex-1"
              required
              placeholder="Subject name"
              value={newSubName}
              onChange={(e) => setNewSubName(e.target.value)}
            />
            <input
              className="exam-input sm:w-28 font-mono"
              required
              placeholder="Code"
              value={newSubCode}
              onChange={(e) => setNewSubCode(e.target.value)}
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#2B1428] px-3 py-2 text-xs font-medium text-white hover:bg-[#3B1D36] cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </form>
          <div className="mt-4 divide-y divide-[#F3ECE2]">
            {subjects.map((sub) => (
              <div key={sub.id} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <span className="font-medium text-[#2B1428]">{sub.name}</span>
                  <span className="ml-2 font-mono text-xs text-[#635160]">{sub.code}</span>
                </div>
                <button
                  type="button"
                  onClick={() => deleteSubject(sub.id)}
                  className="rounded p-1.5 text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                  aria-label={`Delete ${sub.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-[#E6DCD0] bg-white p-6">
          <h3 className="font-display text-lg font-semibold text-[#2B1428]">Academic Classes</h3>
          <form onSubmit={addClass} className="mt-3 space-y-2">
            <input
              className="exam-input"
              required
              placeholder="Class name (e.g. B.Sc Physics — Year 1A)"
              value={newClassName}
              onChange={(e) => setNewClassName(e.target.value)}
            />
            <div className="flex gap-2">
              <input
                className="exam-input flex-1"
                placeholder="Course name"
                value={newClassCourse}
                onChange={(e) => setNewClassCourse(e.target.value)}
              />
              <input
                className="exam-input w-24 font-mono"
                value={newClassYear}
                onChange={(e) => setNewClassYear(e.target.value)}
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#2B1428] px-3 py-2 text-xs font-medium text-white hover:bg-[#3B1D36] cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
          </form>
          <div className="mt-4 divide-y divide-[#F3ECE2]">
            {classes.map((cls) => (
              <div key={cls.id} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <p className="font-medium text-[#2B1428]">{cls.name}</p>
                  <p className="text-xs text-[#635160]">{cls.course} · {cls.year}</p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteClass(cls.id)}
                  className="rounded p-1.5 text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                  aria-label={`Delete ${cls.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Backup & Restore */}
      <section className="rounded-xl border border-[#E6DCD0] bg-white p-6">
        <h3 className="font-display text-lg font-semibold text-[#2B1428]">Backup & Restore (Local JSON)</h3>
        <p className="mt-1 text-sm text-[#635160]">
          Download a complete JSON snapshot of subjects, classes, questions, exams, attempts, and settings, or restore
          a previously exported backup. User passwords remain hashed and protected.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleBackupDownload}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2B1428] px-4 py-2 text-sm font-medium text-white hover:bg-[#3B1D36] cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Download Backup JSON
          </button>
          <label className="inline-flex items-center gap-2 rounded-lg border border-[#D2C4B4] bg-white px-4 py-2 text-sm font-medium text-[#2B1428] hover:bg-[#F3ECE2] cursor-pointer">
            <Upload className="h-4 w-4" />
            Restore from JSON
            <input type="file" accept="application/json,.json" className="sr-only" onChange={handleRestoreFile} />
          </label>
        </div>
      </section>

      {/* User Access Management */}
      <section className="rounded-xl border border-[#E6DCD0] bg-white p-6">
        <h3 className="font-display text-lg font-semibold text-[#2B1428]">User Access Directory</h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="border-b border-[#E6DCD0] text-xs font-medium text-[#635160]">
              <tr>
                <th className="py-2.5 pr-4">Name</th>
                <th className="py-2.5 pr-4">Email</th>
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3ECE2]">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 pr-4 font-medium text-[#2B1428]">{u.name}</td>
                  <td className="py-2.5 pr-4 text-[#635160]">{u.email}</td>
                  <td className="py-2.5 pr-4 capitalize text-[#3E2C3B]">{u.role}</td>
                  <td className="py-2.5 pr-4 text-xs font-semibold">
                    <span className={u.active ? 'text-[#15803D]' : 'text-[#B91C1C]'}>
                      {u.active ? 'Active' : 'Deactivated'}
                    </span>
                  </td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleUserStatus(u)}
                      className="text-xs font-semibold text-[#C2410C] hover:underline cursor-pointer"
                    >
                      {u.active ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

