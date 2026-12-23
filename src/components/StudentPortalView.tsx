import {useCallback, useEffect, useRef, useState} from 'react';
import {AlertTriangle, CheckCircle2, Clock, Eye, ShieldAlert} from 'lucide-react';
import {apiRequest} from '../api';
import type {Attempt, AttemptView, Exam, Question, StudentQuestion} from '../types';
import {EmptyState, FeedbackBanner, Modal, formatDateTime, questionTypeLabel} from './ui';

interface StudentExamItem extends Exam {
  subjectName: string;
  windowState: 'draft' | 'archived' | 'upcoming' | 'active' | 'completed';
  questionCount: number;
  attempt: {
    id: string;
    status: Attempt['status'];
    startedAt: string;
    expiresAt: string;
    submittedAt?: string;
    autoSubmitted?: boolean;
    marksObtained?: number;
    totalMarks: number;
    percentage?: number;
    passed?: boolean;
  } | null;
}

interface StudentResultItem {
  id: string;
  examId: string;
  examTitle: string;
  subjectName: string;
  submittedAt?: string;
  autoSubmitted?: boolean;
  status: Attempt['status'];
  resultsPublished: boolean;
  totalMarks: number;
  passingMarks: number;
  marksObtained?: number;
  percentage?: number;
  passed?: boolean;
  overallFeedback?: string;
}

interface StudentPortalViewProps {
  mode: 'portal' | 'results';
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function StudentPortalView({mode}: StudentPortalViewProps) {
  const [exams, setExams] = useState<StudentExamItem[]>([]);
  const [results, setResults] = useState<StudentResultItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{kind: 'success' | 'error' | 'info'; text: string} | null>(null);

  // Instructions modal before starting
  const [selectedExam, setSelectedExam] = useState<StudentExamItem | null>(null);

  // Active exam session state
  const [activeAttempt, setActiveAttempt] = useState<Attempt | null>(null);
  const [activeExam, setActiveExam] = useState<Exam | null>(null);
  const [sessionQuestions, setSessionQuestions] = useState<StudentQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittedLockRef = useRef(false);

  // Detailed graded review modal
  const [reviewAttempt, setReviewAttempt] = useState<AttemptView | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (mode === 'portal') {
        const res = await apiRequest<{exams: StudentExamItem[]}>('/api/student/exams');
        setExams(res.exams);
      } else {
        const res = await apiRequest<{results: StudentResultItem[]}>('/api/student/results');
        setResults(res.results);
      }
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Unable to load student portal.'});
    } finally {
      setLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const submitExamSession = useCallback(
    async (isAuto: boolean) => {
      if (!activeAttempt || submittedLockRef.current) return;
      submittedLockRef.current = true;
      setSubmitting(true);
      try {
        const res = await apiRequest<{resultsPublished: boolean}>(`/api/attempts/${activeAttempt.id}/submit`, {
          method: 'POST',
          body: JSON.stringify({answers, autoSubmitted: isAuto}),
        });
        setConfirmSubmitOpen(false);
        setActiveAttempt(null);
        setActiveExam(null);
        setSessionQuestions([]);
        setAnswers({});
        setCurrentIdx(0);
        setMessage({
          kind: 'success',
          text: isAuto
            ? 'Time expired — your examination was automatically submitted.'
            : res.resultsPublished
              ? 'Examination submitted safely. Check Results & History for your score.'
              : 'Examination submitted safely. Results will appear once published by faculty.',
        });
        loadData();
      } catch (err) {
        submittedLockRef.current = false;
        setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Submission failed.'});
      } finally {
        setSubmitting(false);
      }
    },
    [activeAttempt, answers, loadData],
  );

  // Server-synchronized countdown timer + auto-submit
  useEffect(() => {
    if (!activeAttempt) return;
    const expiresMs = new Date(activeAttempt.expiresAt).getTime();

    const tick = () => {
      const secsLeft = Math.max(0, Math.floor((expiresMs - Date.now()) / 1000));
      setRemainingSeconds(secsLeft);
      if (secsLeft === 0 && !submittedLockRef.current) {
        submitExamSession(true);
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [activeAttempt, submitExamSession]);

  async function startExam(examId: string) {
    try {
      const res = await apiRequest<{attempt: Attempt; exam: Exam; questions: StudentQuestion[]}>(
        '/api/attempts/start',
        {method: 'POST', body: JSON.stringify({examId})},
      );
      const existingMap: Record<string, string> = {};
      for (const [qId, entry] of Object.entries(res.attempt.answers || {})) {
        existingMap[qId] = entry.response || '';
      }
      submittedLockRef.current = false;
      setSelectedExam(null);
      setActiveAttempt(res.attempt);
      setActiveExam(res.exam);
      setSessionQuestions(res.questions);
      setAnswers(existingMap);
      setCurrentIdx(0);
      setSaveState('idle');
    } catch (err) {
      setSelectedExam(null);
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Could not start examination.'});
      loadData();
    }
  }

  async function saveSingleAnswer(questionId: string, response: string) {
    if (!activeAttempt) return;
    setAnswers((prev) => ({...prev, [questionId]: response}));
    setSaveState('saving');
    try {
      await apiRequest(`/api/attempts/${activeAttempt.id}/answers`, {
        method: 'PUT',
        body: JSON.stringify({questionId, response}),
      });
      setSaveState('saved');
    } catch (err) {
      setSaveState('error');
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('already ended')) {
        setActiveAttempt(null);
        setActiveExam(null);
        setMessage({kind: 'info', text: 'Your session expired and was auto-submitted by the server.'});
        loadData();
      }
    }
  }

  async function openResultDetail(attemptId: string) {
    try {
      const res = await apiRequest<{attempt: AttemptView}>(`/api/attempts/${attemptId}/detail`);
      setReviewAttempt(res.attempt);
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Detailed results are not yet published.'});
    }
  }

  // ---- Interactive Live Exam Runner ----
  if (activeAttempt && activeExam && sessionQuestions.length > 0) {
    const q = sessionQuestions[currentIdx];
    const answeredCount = sessionQuestions.filter((item) => (answers[item.id] || '').trim().length > 0).length;
    const isUrgent = remainingSeconds <= 120;

    return (
      <div className="space-y-5">
        {/* Session Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#4D2847] bg-[#2B1428] px-5 py-4 text-white">
          <div className="min-w-0">
            <p className="text-xs text-[#E2D5DF]">
              Server-Managed Session · {answeredCount} of {sessionQuestions.length} answered
            </p>
            <h2 className="truncate font-display text-xl font-semibold">{activeExam.title}</h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-[11px] text-[#E2D5DF]">
                {saveState === 'saving'
                  ? 'Saving answer...'
                  : saveState === 'saved'
                    ? 'Saved safely'
                    : saveState === 'error'
                      ? 'Save delayed'
                      : 'Autosave ready'}
              </p>
              <div
                className={`inline-flex items-center gap-1.5 font-mono text-xl font-semibold tabular-nums ${
                  isUrgent ? 'text-[#FDBA74]' : 'text-white'
                }`}
              >
                <Clock className="h-4 w-4 text-[#F97316]" />
                {formatCountdown(remainingSeconds)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConfirmSubmitOpen(true)}
              className="rounded-lg bg-[#EA580C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#C2410C] cursor-pointer whitespace-nowrap"
            >
              Submit Exam
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Active Question Panel */}
          <div className="rounded-xl border border-[#E6DCD0] bg-white p-6 lg:col-span-8">
            <div className="flex items-center justify-between gap-3 border-b border-[#F3ECE2] pb-3 text-xs text-[#635160]">
              <span>
                Question {currentIdx + 1} of {sessionQuestions.length} · {questionTypeLabel(q.type)} · {q.topic}
              </span>
              <span className="font-mono font-semibold text-[#2B1428] tabular-nums">
                {q.marks} {q.marks === 1 ? 'mark' : 'marks'}
              </span>
            </div>

            <p className="mt-5 text-base font-medium leading-relaxed text-[#2B1428]">{q.text}</p>

            <div className="mt-6">
              {(q.type === 'mcq' || q.type === 'true_false') && (
                <div className="space-y-2.5">
                  {(q.options || ['True', 'False']).map((option) => {
                    const selected = answers[q.id] === option;
                    return (
                      <label
                        key={option}
                        className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-sm transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#C2410C] bg-[#FFF7ED] font-medium text-[#2B1428]'
                            : 'border-[#E6DCD0] bg-[#FDFBF8] text-[#3E2C3B] hover:border-[#D2C4B4]'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`q_${q.id}`}
                          checked={selected}
                          onChange={() => saveSingleAnswer(q.id, option)}
                        />
                        <span>{option}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              {q.type === 'fill_blank' && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#635160]">Your Answer</label>
                  <input
                    type="text"
                    className="exam-input max-w-md"
                    placeholder="Type your concise answer..."
                    value={answers[q.id] || ''}
                    onChange={(e) => saveSingleAnswer(q.id, e.target.value)}
                  />
                </div>
              )}

              {(q.type === 'short_answer' || q.type === 'long_answer') && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#635160]">
                    Written Response ({q.type === 'long_answer' ? 'Detailed essay' : 'Brief explanation'})
                  </label>
                  <textarea
                    rows={q.type === 'long_answer' ? 7 : 4}
                    className="exam-input"
                    placeholder="Write your response here..."
                    value={answers[q.id] || ''}
                    onChange={(e) => saveSingleAnswer(q.id, e.target.value)}
                  />
                </div>
              )}
            </div>

            <div className="mt-8 flex items-center justify-between border-t border-[#E6DCD0] pt-4">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="rounded-lg border border-[#D2C4B4] px-4 py-2 text-sm font-medium text-[#2B1428] hover:bg-[#F3ECE2] disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              {currentIdx < sessionQuestions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.min(sessionQuestions.length - 1, i + 1))}
                  className="rounded-lg bg-[#2B1428] px-5 py-2 text-sm font-medium text-white hover:bg-[#3B1D36] cursor-pointer"
                >
                  Next Question
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmSubmitOpen(true)}
                  className="rounded-lg bg-[#C2410C] px-5 py-2 text-sm font-medium text-white hover:bg-[#9A3412] cursor-pointer"
                >
                  Review & Submit
                </button>
              )}
            </div>
          </div>

          {/* Question Navigator Sidebar */}
          <aside className="rounded-xl border border-[#E6DCD0] bg-white p-5 lg:col-span-4 h-fit">
            <h3 className="font-display text-base font-semibold text-[#2B1428]">Question Navigator</h3>
            <p className="mt-0.5 text-xs text-[#635160]">Jump directly to any question</p>
            <div className="mt-4 grid grid-cols-5 gap-2">
              {sessionQuestions.map((item, idx) => {
                const answered = (answers[item.id] || '').trim().length > 0;
                const active = idx === currentIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-10 rounded-lg border font-mono text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                      active
                        ? 'border-[#C2410C] bg-[#C2410C] text-white'
                        : answered
                          ? 'border-[#3B1D36] bg-[#F2EBF0] text-[#2B1428]'
                          : 'border-[#E6DCD0] bg-[#FDFBF8] text-[#635160] hover:border-[#D2C4B4]'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <div className="mt-5 space-y-1.5 border-t border-[#F3ECE2] pt-4 text-xs text-[#635160]">
              <p>Orange: Current question</p>
              <p>Plum tint: Answered and saved</p>
              <p>Cream: Unanswered</p>
            </div>
          </aside>
        </div>

        {/* Submission Confirmation Modal */}
        <Modal
          open={confirmSubmitOpen}
          title="Confirm Examination Submission"
          onClose={() => setConfirmSubmitOpen(false)}
          maxWidth="max-w-md"
        >
          <div className="space-y-4">
            <p className="text-sm text-[#3E2C3B]">
              You have answered{' '}
              <span className="font-mono font-semibold text-[#2B1428] tabular-nums">
                {answeredCount} of {sessionQuestions.length}
              </span>{' '}
              questions. Once submitted, your answers are locked and cannot be edited.
            </p>
            {answeredCount < sessionQuestions.length && (
              <div className="flex items-start gap-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3 text-xs text-[#92400E]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>You still have {sessionQuestions.length - answeredCount} unanswered question(s).</span>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(false)}
                className="rounded-lg border border-[#D2C4B4] px-4 py-2 text-sm font-medium text-[#3E2C3B] hover:bg-[#F3ECE2] cursor-pointer"
              >
                Continue Exam
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => submitExamSession(false)}
                className="rounded-lg bg-[#C2410C] px-5 py-2 text-sm font-medium text-white hover:bg-[#9A3412] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Confirm & Submit'}
              </button>
            </div>
          </div>
        </Modal>
      </div>
    );
  }

  // ---- Student Results & History View ----
  if (mode === 'results') {
    return (
      <div className="space-y-5">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#2B1428]">Results & History</h2>
          <p className="text-sm text-[#635160]">
            Track completed examinations, published scores, faculty feedback, and pass/fail status.
          </p>
        </div>

        {message && (
          <FeedbackBanner kind={message.kind} message={message.text} onDismiss={() => setMessage(null)} />
        )}

        <div className="overflow-hidden rounded-xl border border-[#E6DCD0] bg-white">
          {loading ? (
            <div className="p-8 text-center text-sm text-[#635160]">Loading results...</div>
          ) : results.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No examination history yet"
                description="Your submitted examinations and published grades will appear here."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-[#E6DCD0] bg-[#FDFBF8] text-xs font-medium text-[#635160]">
                  <tr>
                    <th className="px-5 py-3">Examination</th>
                    <th className="px-5 py-3">Submitted</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Marks</th>
                    <th className="px-5 py-3 text-right">Outcome</th>
                    <th className="px-5 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3ECE2]">
                  {results.map((r) => (
                    <tr key={r.id} className="hover:bg-[#FDFBF8]">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-[#2B1428]">{r.examTitle}</p>
                        <p className="text-xs text-[#635160]">{r.subjectName}</p>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-[#635160] tabular-nums">
                        {formatDateTime(r.submittedAt)}
                        {r.autoSubmitted && <span className="block text-[#B45309]">Auto-submitted</span>}
                      </td>
                      <td className="px-5 py-3.5 text-xs font-semibold">
                        {r.status !== 'graded' ? (
                          <span className="text-[#B45309]">Awaiting faculty grading</span>
                        ) : !r.resultsPublished ? (
                          <span className="text-[#635160]">Under review</span>
                        ) : (
                          <span className="text-[#15803D]">Published</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums text-[#2B1428]">
                        {r.resultsPublished && r.status === 'graded'
                          ? `${r.marksObtained} / ${r.totalMarks} (${r.percentage}%)`
                          : '—'}
                      </td>
                      <td className="px-5 py-3.5 text-right text-xs font-semibold">
                        {r.resultsPublished && r.status === 'graded' ? (
                          <span className={r.passed ? 'text-[#15803D]' : 'text-[#B91C1C]'}>
                            {r.passed ? 'Passed' : 'Failed'}
                          </span>
                        ) : (
                          <span className="text-[#635160]">Pending</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {r.resultsPublished && r.status === 'graded' ? (
                          <button
                            type="button"
                            onClick={() => openResultDetail(r.id)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#C2410C] hover:underline cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View Sheet
                          </button>
                        ) : (
                          <span className="text-xs text-[#635160]">Locked</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <Modal
          open={Boolean(reviewAttempt)}
          title={reviewAttempt?.examTitle || 'Result Breakdown'}
          subtitle={
            reviewAttempt
              ? `Score: ${reviewAttempt.marksObtained} / ${reviewAttempt.totalMarks} (${reviewAttempt.percentage}%) · ${
                  reviewAttempt.passed ? 'Passed' : 'Failed'
                }`
              : undefined
          }
          maxWidth="max-w-3xl"
          onClose={() => setReviewAttempt(null)}
        >
          {reviewAttempt && (
            <div className="space-y-4">
              {reviewAttempt.overallFeedback && (
                <div className="rounded-lg border border-[#E6DCD0] bg-[#FAF6F0] p-4 text-sm text-[#3E2C3B]">
                  <p className="text-xs font-semibold text-[#2B1428]">Faculty Overall Feedback</p>
                  <p className="mt-1">{reviewAttempt.overallFeedback}</p>
                </div>
              )}
              <div className="divide-y divide-[#E6DCD0]">
                {(reviewAttempt.questions as Question[] | undefined)?.map((q, idx) => {
                  const ans = reviewAttempt.answers[q.id];
                  return (
                    <div key={q.id} className="py-4">
                      <div className="flex items-center justify-between text-xs text-[#635160]">
                        <span>
                          Q{idx + 1} · {questionTypeLabel(q.type)}
                        </span>
                        <span className="font-mono font-semibold text-[#2B1428] tabular-nums">
                          {ans?.awardedMarks ?? 0} / {q.marks} marks
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-medium text-[#2B1428]">{q.text}</p>
                      <p className="mt-2 text-xs text-[#3E2C3B]">
                        <span className="font-semibold">Your Answer:</span> {ans?.response || '(Blank)'}
                      </p>
                      <p className="mt-1 text-xs text-[#15803D]">
                        <span className="font-semibold">Expected:</span> {q.correctAnswer}
                      </p>
                      {ans?.feedback && (
                        <p className="mt-1 text-xs text-[#9A3412]">
                          <span className="font-semibold">Feedback:</span> {ans.feedback}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Modal>
      </div>
    );
  }

  // ---- Student Available Exams Portal ----
  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#2B1428]">My Examinations</h2>
        <p className="text-sm text-[#635160]">
          Select an active examination to review instructions and launch your timed session.
        </p>
      </div>

      {/* Mandatory honest security / proctoring disclaimer */}
      <div className="flex items-start gap-3 rounded-xl border border-[#E6DCD0] bg-white p-4 text-xs leading-relaxed text-[#635160]">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#C2410C]" />
        <p>
          <span className="font-semibold text-[#2B1428]">Examination Environment Notice:</span> Sessions are timed and
          validated on the server with answer keys withheld until published. However, without a trusted hosted backend
          and external proctoring infrastructure, this platform cannot guarantee secure high-stakes examination
          conditions.
        </p>
      </div>

      {message && (
        <FeedbackBanner kind={message.kind} message={message.text} onDismiss={() => setMessage(null)} />
      )}

      {loading ? (
        <div className="rounded-xl border border-[#E6DCD0] bg-white p-8 text-center text-sm text-[#635160]">
          Loading assigned examinations...
        </div>
      ) : exams.length === 0 ? (
        <EmptyState
          title="No examinations assigned"
          description="Published examinations assigned to your cohort will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {exams.map((exam) => {
            const isInProgress = exam.attempt?.status === 'in_progress';
            const isDone = exam.attempt && exam.attempt.status !== 'in_progress';
            const canLaunch = (exam.windowState === 'active' && !isDone) || isInProgress;

            return (
              <article key={exam.id} className="flex flex-col justify-between rounded-xl border border-[#E6DCD0] bg-white p-5">
                <div>
                  <div className="flex items-center justify-between gap-3 text-xs text-[#635160]">
                    <span>
                      <span className="font-semibold text-[#C2410C]">{exam.subjectName}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="capitalize">{exam.windowState}</span>
                    </span>
                    <span className="font-mono font-semibold text-[#2B1428] tabular-nums">
                      {exam.durationMinutes} min · {exam.totalMarks} marks
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-lg font-semibold text-[#2B1428]">{exam.title}</h3>
                  <p className="mt-1 text-sm text-[#635160]">{exam.description}</p>
                  <p className="mt-3 text-xs text-[#635160] tabular-nums">
                    Window: {formatDateTime(exam.startDate)} — {formatDateTime(exam.endDate)}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#F3ECE2] pt-4">
                  <span className="text-xs font-medium text-[#635160]">
                    {isDone ? (
                      <span className="inline-flex items-center gap-1 text-[#15803D]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Submitted
                      </span>
                    ) : isInProgress ? (
                      <span className="font-semibold text-[#C2410C]">Session in progress</span>
                    ) : exam.windowState === 'upcoming' ? (
                      'Opens soon'
                    ) : exam.windowState === 'completed' ? (
                      'Window closed'
                    ) : (
                      `${exam.questionCount} questions`
                    )}
                  </span>
                  {canLaunch ? (
                    <button
                      type="button"
                      onClick={() => (isInProgress ? startExam(exam.id) : setSelectedExam(exam))}
                      className="rounded-lg bg-[#C2410C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9A3412] cursor-pointer whitespace-nowrap"
                    >
                      {isInProgress ? 'Resume Exam' : 'View Instructions & Start'}
                    </button>
                  ) : (
                    <span className="text-xs text-[#635160]">
                      {isDone ? 'Completed' : 'Unavailable'}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Pre-Exam Instructions Modal */}
      <Modal
        open={Boolean(selectedExam)}
        title={selectedExam?.title || 'Examination Instructions'}
        subtitle={
          selectedExam
            ? `${selectedExam.durationMinutes} min duration · ${selectedExam.questionCount} questions · ${selectedExam.totalMarks} total marks`
            : undefined
        }
        onClose={() => setSelectedExam(null)}
      >
        {selectedExam && (
          <div className="space-y-4">
            <div className="rounded-lg border border-[#E6DCD0] bg-[#FAF6F0] p-4 text-sm text-[#3E2C3B]">
              <p className="font-semibold text-[#2B1428]">Instructions</p>
              <p className="mt-1 leading-relaxed">{selectedExam.instructions}</p>
            </div>
            <div className="rounded-lg border border-[#E6DCD0] bg-white p-4 text-xs leading-relaxed text-[#635160]">
              <p className="font-semibold text-[#2B1428]">Integrity & Session Notice</p>
              <p className="mt-1">
                Your countdown timer starts immediately upon confirmation and is enforced by the server. Answers save
                automatically after each change and submit automatically when time expires. Because ExamForge runs
                without external proctoring infrastructure, high-stakes security cannot be guaranteed.
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedExam(null)}
                className="rounded-lg border border-[#D2C4B4] px-4 py-2 text-sm font-medium text-[#3E2C3B] hover:bg-[#F3ECE2] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => startExam(selectedExam.id)}
                className="rounded-lg bg-[#C2410C] px-5 py-2 text-sm font-semibold text-white hover:bg-[#9A3412] cursor-pointer"
              >
                Start Examination Now
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

