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
