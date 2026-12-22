import {useCallback, useEffect, useState} from 'react';
import {CheckCircle2, ClipboardCheck} from 'lucide-react';
import {apiRequest} from '../api';
import type {AttemptView, Question} from '../types';
import {EmptyState, FeedbackBanner, Modal, formatDateTime, questionTypeLabel} from './ui';

export function EvaluationView() {
  const [attempts, setAttempts] = useState<AttemptView[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{kind: 'success' | 'error'; text: string} | null>(null);

  const [detail, setDetail] = useState<AttemptView | null>(null);
  const [grades, setGrades] = useState<Record<string, {marks: string; feedback: string}>>({});
  const [overallFeedback, setOverallFeedback] = useState('');
  const [saving, setSaving] = useState(false);

  const loadAttempts = useCallback(async () => {
    setLoading(true);
    try {
      const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : '';
      const res = await apiRequest<{attempts: AttemptView[]}>(`/api/attempts${qs}`);
      setAttempts(res.attempts);
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Unable to load submissions.'});
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadAttempts();
  }, [loadAttempts]);

  async function openGradingModal(attemptId: string) {
    try {
      const res = await apiRequest<{attempt: AttemptView}>(`/api/attempts/${attemptId}/detail`);
      const att = res.attempt;
      const initialGrades: Record<string, {marks: string; feedback: string}> = {};
      for (const qId of att.questionOrder) {
        const ans = att.answers[qId];
        const currentMarks = ans?.manualMarks ?? ans?.awardedMarks ?? ans?.autoMarks ?? 0;
        initialGrades[qId] = {
          marks: String(currentMarks),
          feedback: ans?.feedback || '',
        };
      }
      setGrades(initialGrades);
      setOverallFeedback(att.overallFeedback || '');
      setDetail(att);
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Unable to open submission.'});
    }
  }

  async function handleSaveGrades() {
    if (!detail) return;
    setSaving(true);
    try {
      const payloadGrades: Record<string, {marks: number; feedback: string}> = {};
      for (const [qId, entry] of Object.entries(grades)) {
        payloadGrades[qId] = {marks: Number(entry.marks || 0), feedback: entry.feedback};
      }
      await apiRequest(`/api/attempts/${detail.id}/grade`, {
        method: 'POST',
        body: JSON.stringify({grades: payloadGrades, overallFeedback}),
      });
      setMessage({kind: 'success', text: `Evaluation saved for ${detail.studentName}.`});
      setDetail(null);
      loadAttempts();
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Failed to save grades.'});
    } finally {
      setSaving(false);
    }
  }

  const pendingCount = attempts.filter((a) => a.status === 'submitted').length;

  return (
