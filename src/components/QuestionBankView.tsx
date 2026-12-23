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
    setTopic(q.topic);
    setType(q.type);
    setDifficulty(q.difficulty);
    setMarks(String(q.marks));
    setText(q.text);
    setOptionsText((q.options || []).join('\n'));
    setCorrectAnswer(q.correctAnswer);
    setExplanation(q.explanation || '');
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    try {
      const parsedOptions =
        type === 'mcq'
          ? optionsText
              .split('\n')
              .map((line) => line.trim())
              .filter(Boolean)
          : type === 'true_false'
            ? ['True', 'False']
            : undefined;

      const body = {
        subjectId,
        topic: topic.trim(),
        type,
        difficulty,
        marks: Number(marks),
        text: text.trim(),
        options: parsedOptions,
        correctAnswer: correctAnswer.trim(),
        explanation: explanation.trim(),
      };
      await apiRequest(editing ? `/api/questions/${editing.id}` : '/api/questions', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify(body),
      });
      setMessage({kind: 'success', text: editing ? 'Question updated.' : 'Question added to bank.'});
      setModalOpen(false);
      loadQuestions();
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Unable to save question.'});
    }
  }

  async function handleDelete(q: Question) {
    if (!window.confirm('Delete this question from the question bank?')) return;
    try {
      await apiRequest(`/api/questions/${q.id}`, {method: 'DELETE'});
      setMessage({kind: 'success', text: 'Question removed.'});
      loadQuestions();
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Unable to delete question.'});
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#2B1428]">Question Bank</h2>
          <p className="text-sm text-[#635160]">
            Maintain reusable MCQ, True/False, Fill-in-Blank, Short Answer, and Long Answer items.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-[#C2410C] px-4 py-2 text-sm font-medium text-white hover:bg-[#9A3412] transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Question
        </button>
      </div>

      {message && (
        <FeedbackBanner kind={message.kind} message={message.text} onDismiss={() => setMessage(null)} />
