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
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#2B1428]">Evaluation & Results</h2>
          <p className="text-sm text-[#635160]">
            Objective responses are auto-evaluated on submit. Review and grade written answers below.
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-lg bg-[#F3ECE2] p-1">
          {[
            {id: '', label: 'All Submissions'},
            {id: 'submitted', label: `Needs Grading (${pendingCount})`},
            {id: 'graded', label: 'Graded'},
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-white text-[#2B1428] shadow-xs'
                  : 'text-[#635160] hover:text-[#2B1428]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {message && (
        <FeedbackBanner kind={message.kind} message={message.text} onDismiss={() => setMessage(null)} />
      )}

      <div className="overflow-hidden rounded-xl border border-[#E6DCD0] bg-white">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#635160]">Loading submissions...</div>
        ) : attempts.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No submissions in this queue"
              description="Student examination attempts will appear here once submitted."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-[#E6DCD0] bg-[#FDFBF8] text-xs font-medium text-[#635160]">
                <tr>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">Examination</th>
                  <th className="px-5 py-3">Submitted</th>
                  <th className="px-5 py-3">Evaluation Status</th>
                  <th className="px-5 py-3 text-right">Score</th>
                  <th className="px-5 py-3 text-right">Outcome</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3ECE2]">
                {attempts.map((att) => (
                  <tr key={att.id} className="hover:bg-[#FDFBF8]">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#2B1428]">{att.studentName}</p>
                      <p className="font-mono text-xs text-[#635160] tabular-nums">
                        {att.studentCode} · {att.className}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-[#3E2C3B]">{att.examTitle}</p>
                      <p className="text-xs text-[#635160]">{att.subjectName}</p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-[#635160] tabular-nums whitespace-nowrap">
                      {formatDateTime(att.submittedAt || att.startedAt)}
                      {att.autoSubmitted && <span className="block text-[#B45309]">Auto-submitted</span>}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-semibold">
                      {att.status === 'submitted' ? (
                        <span className="text-[#B45309]">Pending review</span>
                      ) : att.status === 'graded' ? (
                        <span className="text-[#15803D]">Graded</span>
                      ) : (
                        <span className="text-[#635160]">In progress</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums text-[#2B1428]">
                      {att.marksObtained} / {att.totalMarks} ({att.percentage}%)
                    </td>
                    <td className="px-5 py-3.5 text-right text-xs font-semibold">
                      {att.status === 'graded' ? (
                        <span className={att.passed ? 'text-[#15803D]' : 'text-[#B91C1C]'}>
                          {att.passed ? 'Pass' : 'Fail'}
                        </span>
                      ) : (
                        <span className="text-[#635160]">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openGradingModal(att.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#D2C4B4] px-3 py-1.5 text-xs font-medium text-[#2B1428] hover:border-[#C2410C] hover:bg-[#FFF7ED] cursor-pointer"
                      >
                        {att.status === 'submitted' ? (
                          <>
                            <ClipboardCheck className="h-3.5 w-3.5 text-[#C2410C]" />
                            Grade
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D]" />
                            Review
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detailed Grading Modal */}
      <Modal
        open={Boolean(detail)}
        title={`Evaluate Submission — ${detail?.studentName || ''}`}
        subtitle={detail ? `${detail.examTitle} · Passing mark ${detail.passingMarks} / ${detail.totalMarks}` : undefined}
        maxWidth="max-w-3xl"
        onClose={() => setDetail(null)}
      >
        {detail && (
          <div className="space-y-5">
            <div className="divide-y divide-[#E6DCD0]">
              {(detail.questions as Question[] | undefined)?.map((q, idx) => {
                const ans = detail.answers[q.id];
                const gradeEntry = grades[q.id] || {marks: '0', feedback: ''};
                return (
                  <div key={q.id} className="py-4 first:pt-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#635160]">
                      <span>
                        Q{idx + 1} · {questionTypeLabel(q.type)} · {q.difficulty}
                        {ans?.needsReview && (
                          <span className="ml-2 font-semibold text-[#B45309]">Needs faculty grading</span>
                        )}
                      </span>
                      <span className="font-mono font-semibold text-[#2B1428] tabular-nums">
                        Max {q.marks} marks
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-[#2B1428]">{q.text}</p>

                    <div className="mt-2.5 rounded-lg border border-[#E6DCD0] bg-[#FAF6F0] p-3 text-sm text-[#1F131D]">
                      <p className="text-[11px] font-semibold text-[#635160]">Student Response</p>
                      <p className="mt-1 whitespace-pre-wrap">
                        {ans?.response?.trim() ? ans.response : '(No answer submitted)'}
                      </p>
                    </div>

                    <p className="mt-2 text-xs text-[#15803D]">
                      Model Answer / Rubric: <span className="text-[#3E2C3B]">{q.correctAnswer}</span>
                    </p>

                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-3">
                        <label className="mb-1 block text-[11px] font-medium text-[#3E2C3B]">
                          Awarded Marks
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max={q.marks}
                          className="exam-input font-mono tabular-nums"
                          value={gradeEntry.marks}
                          onChange={(e) =>
                            setGrades((prev) => ({
                              ...prev,
                              [q.id]: {...gradeEntry, marks: e.target.value},
                            }))
                          }
                        />
                      </div>
                      <div className="sm:col-span-9">
                        <label className="mb-1 block text-[11px] font-medium text-[#3E2C3B]">
                          Question Feedback (optional)
                        </label>
                        <input
                          className="exam-input"
                          placeholder="Add concise grading commentary..."
                          value={gradeEntry.feedback}
                          onChange={(e) =>
                            setGrades((prev) => ({
                              ...prev,
                              [q.id]: {...gradeEntry, feedback: e.target.value},
                            }))
                          }
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-[#E6DCD0] pt-4">
              <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Overall Feedback</label>
              <textarea
                rows={2}
                className="exam-input"
                placeholder="Summary note shown to the student once results are published..."
                value={overallFeedback}
                onChange={(e) => setOverallFeedback(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="rounded-lg border border-[#D2C4B4] px-4 py-2 text-sm font-medium text-[#3E2C3B] hover:bg-[#F3ECE2] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveGrades}
                className="rounded-lg bg-[#C2410C] px-5 py-2 text-sm font-medium text-white hover:bg-[#9A3412] disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Evaluation'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

