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
