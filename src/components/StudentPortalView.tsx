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
