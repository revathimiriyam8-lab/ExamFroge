import React, {useCallback, useEffect, useState} from 'react';
import {Pencil, Plus, Search, Trash2} from 'lucide-react';
import {apiRequest} from '../api';
import type {Difficulty, Question, QuestionType, Subject} from '../types';
import {
  EmptyState,
  FeedbackBanner,
  Modal,
  difficultyLabel,
  questionTypeLabel,
} from './ui';

interface QuestionBankViewProps {
  subjects: Subject[];
}

export function QuestionBankView({subjects}: QuestionBankViewProps) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [diffFilter, setDiffFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{kind: 'success' | 'error'; text: string} | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Question | null>(null);

  // Form
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || 'sub_cs');
  const [topic, setTopic] = useState('');
  const [type, setType] = useState<QuestionType>('mcq');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [marks, setMarks] = useState('2');
  const [text, setText] = useState('');
  const [optionsText, setOptionsText] = useState('Option A\nOption B\nOption C\nOption D');
  const [correctAnswer, setCorrectAnswer] = useState('');
  const [explanation, setExplanation] = useState('');

  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (subjectFilter) params.set('subjectId', subjectFilter);
      if (typeFilter) params.set('type', typeFilter);
      if (diffFilter) params.set('difficulty', diffFilter);
      const res = await apiRequest<{questions: Question[]}>(`/api/questions?${params.toString()}`);
      setQuestions(res.questions);
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Unable to load questions.'});
    } finally {
      setLoading(false);
    }
  }, [search, subjectFilter, typeFilter, diffFilter]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  function openCreate() {
    setEditing(null);
    setSubjectId(subjects[0]?.id || 'sub_cs');
    setTopic('');
    setType('mcq');
    setDifficulty('medium');
    setMarks('2');
    setText('');
    setOptionsText('\n\n\n');
    setCorrectAnswer('');
    setExplanation('');
    setModalOpen(true);
  }

  function openEdit(q: Question) {
    setEditing(q);
    setSubjectId(q.subjectId);
