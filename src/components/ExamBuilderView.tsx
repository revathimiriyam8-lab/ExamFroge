import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Calendar, ChevronLeft, ChevronRight, Eye, Pencil, Plus, Trash2} from 'lucide-react';
import {apiRequest} from '../api';
import type {AcademicClass, Exam, ExamStatus, Question, Subject, UserPublic} from '../types';
import {
  EmptyState,
  FeedbackBanner,
  Modal,
  formatDateTime,
  questionTypeLabel,
  toLocalInputValue,
} from './ui';

interface EnrichedExam extends Exam {
  subjectName: string;
  windowState: 'draft' | 'archived' | 'upcoming' | 'active' | 'completed';
}

interface ExamBuilderViewProps {
  mode: 'builder' | 'schedule';
  subjects: Subject[];
  classes: AcademicClass[];
  user: UserPublic;
}

export function ExamBuilderView({mode, subjects, classes, user}: ExamBuilderViewProps) {
  const [exams, setExams] = useState<EnrichedExam[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [students, setStudents] = useState<UserPublic[]>([]);
  const [filterState, setFilterState] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{kind: 'success' | 'error'; text: string} | null>(null);

  // Calendar state
  const [calendarDate, setCalendarDate] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  // Builder Modal
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editing, setEditing] = useState<Exam | null>(null);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || 'sub_cs');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('45');
  const [passingMarks, setPassingMarks] = useState('10');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedQIds, setSelectedQIds] = useState<string[]>([]);
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [randomizeQuestions, setRandomizeQuestions] = useState(true);
  const [status, setStatus] = useState<ExamStatus>('draft');
  const [resultsPublished, setResultsPublished] = useState(false);

  // Preview Modal
  const [previewData, setPreviewData] = useState<{exam: Exam; questions: Question[]} | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [exRes, qRes, stRes] = await Promise.all([
        apiRequest<{exams: EnrichedExam[]}>('/api/exams'),
        apiRequest<{questions: Question[]}>('/api/questions'),
        apiRequest<{students: UserPublic[]}>('/api/students'),
      ]);
      setExams(exRes.exams);
      setQuestions(qRes.questions);
      setStudents(stRes.students);
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Unable to load examinations.'});
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const qMap = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);
  const selectedTotalMarks = useMemo(
    () => selectedQIds.reduce((sum, id) => sum + (qMap.get(id)?.marks || 0), 0),
    [selectedQIds, qMap],
  );

  function openCreate() {
    const start = new Date();
    const end = new Date();
    end.setDate(end.getDate() + 7);
    setEditing(null);
    setTitle('');
    setSubjectId(subjects[0]?.id || 'sub_cs');
    setDescription('');
    setInstructions(
      'Read each prompt carefully. Answers autosave during the exam and submit automatically when time expires.',
    );
    setDurationMinutes('45');
    setPassingMarks('5');
    setStartDate(toLocalInputValue(start.toISOString()));
    setEndDate(toLocalInputValue(end.toISOString()));
    setSelectedQIds([]);
    setSelectedClassIds(classes[0] ? [classes[0].id] : []);
    setSelectedStudentIds([]);
    setRandomizeQuestions(true);
    setStatus('published');
    setResultsPublished(false);
    setBuilderOpen(true);
  }

  function openEdit(exam: Exam) {
    setEditing(exam);
    setTitle(exam.title);
    setSubjectId(exam.subjectId);
    setDescription(exam.description);
    setInstructions(exam.instructions);
    setDurationMinutes(String(exam.durationMinutes));
    setPassingMarks(String(exam.passingMarks));
    setStartDate(toLocalInputValue(exam.startDate));
    setEndDate(toLocalInputValue(exam.endDate));
    setSelectedQIds([...exam.questionIds]);
    setSelectedClassIds([...exam.assignedClassIds]);
    setSelectedStudentIds([...exam.assignedStudentIds]);
    setRandomizeQuestions(exam.randomizeQuestions);
    setStatus(exam.status);
    setResultsPublished(exam.resultsPublished);
    setBuilderOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (selectedQIds.length === 0) {
      setMessage({kind: 'error', text: 'Select at least one question from the question bank.'});
      return;
    }
    try {
      const payload = {
        title: title.trim(),
        subjectId,
        description: description.trim(),
        instructions: instructions.trim(),
        durationMinutes: Number(durationMinutes),
        passingMarks: Number(passingMarks),
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
        questionIds: selectedQIds,
        assignedClassIds: selectedClassIds,
        assignedStudentIds: selectedStudentIds,
        randomizeQuestions,
        status,
        resultsPublished,
      };
      await apiRequest(editing ? `/api/exams/${editing.id}` : '/api/exams', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      setMessage({kind: 'success', text: editing ? 'Examination updated.' : 'Examination created.'});
      setBuilderOpen(false);
      loadAll();
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Unable to save examination.'});
    }
  }

  async function handlePreview(examId: string) {
    try {
      const data = await apiRequest<{exam: Exam; questions: Question[]}>(`/api/exams/${examId}/preview`);
      setPreviewData(data);
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Unable to load preview.'});
    }
  }

  async function toggleResultsPublished(exam: EnrichedExam) {
    try {
      await apiRequest(`/api/exams/${exam.id}`, {
        method: 'PUT',
        body: JSON.stringify({resultsPublished: !exam.resultsPublished}),
      });
      setMessage({
        kind: 'success',
        text: !exam.resultsPublished
          ? `Results published for ${exam.title}.`
          : `Results hidden for ${exam.title}.`,
      });
      loadAll();
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Unable to update publication status.'});
    }
