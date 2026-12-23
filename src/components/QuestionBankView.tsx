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
      )}

      {/* Filter Bar */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E6DCD0] bg-white p-4 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#635160]" />
          <input
            type="text"
            className="exam-input pl-9"
            placeholder="Search question text or topic..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="exam-input md:col-span-3"
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
        >
          <option value="">All Subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          className="exam-input md:col-span-2"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option value="">All Types</option>
          <option value="mcq">Multiple Choice</option>
          <option value="true_false">True / False</option>
          <option value="fill_blank">Fill in Blank</option>
          <option value="short_answer">Short Answer</option>
          <option value="long_answer">Long Answer</option>
        </select>
        <select
          className="exam-input md:col-span-2"
          value={diffFilter}
          onChange={(e) => setDiffFilter(e.target.value)}
        >
          <option value="">All Difficulty</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>
      </div>

      {/* Question List */}
      <div className="space-y-3">
        {loading ? (
          <div className="rounded-xl border border-[#E6DCD0] bg-white p-8 text-center text-sm text-[#635160]">
            Loading question bank...
          </div>
        ) : questions.length === 0 ? (
          <EmptyState
            title="No questions found"
            description="Adjust your filters or add a new question to begin building exams."
            action={
              <button
                type="button"
                onClick={openCreate}
                className="rounded-lg bg-[#C2410C] px-4 py-2 text-sm font-medium text-white hover:bg-[#9A3412] cursor-pointer"
              >
                Create First Question
              </button>
            }
          />
        ) : (
          questions.map((q) => (
            <article key={q.id} className="rounded-xl border border-[#E6DCD0] bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-[#635160]">
                    <span className="font-semibold text-[#C2410C]">
                      {subjectMap.get(q.subjectId)?.name || 'General'}
                    </span>
