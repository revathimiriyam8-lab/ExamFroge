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
                    <span aria-hidden="true"> · </span>
                    <span>{q.topic}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{questionTypeLabel(q.type)}</span>
                    <span aria-hidden="true"> · </span>
                    <span
                      className={
                        q.difficulty === 'easy'
                          ? 'text-[#15803D]'
                          : q.difficulty === 'medium'
                            ? 'text-[#B45309]'
                            : 'text-[#B91C1C]'
                      }
                    >
                      {difficultyLabel(q.difficulty)}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono font-medium text-[#2B1428] tabular-nums">
                      {q.marks} {q.marks === 1 ? 'mark' : 'marks'}
                    </span>
                  </p>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-[#2B1428]">{q.text}</p>

                  {q.options && q.options.length > 0 && (
                    <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {q.options.map((opt) => (
                        <div
                          key={opt}
                          className={`rounded-lg border px-3 py-1.5 text-xs ${
                            opt === q.correctAnswer
                              ? 'border-[#BBF7D0] bg-[#F0FDF4] font-medium text-[#166534]'
                              : 'border-[#F3ECE2] bg-[#FDFBF8] text-[#635160]'
                          }`}
                        >
                          {opt}
                        </div>
                      ))}
                    </div>
                  )}

                  <p className="mt-3 text-xs text-[#635160]">
                    <span className="font-semibold text-[#3E2C3B]">Answer key:</span> {q.correctAnswer}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(q)}
                    className="rounded-md p-2 text-[#3E2C3B] hover:bg-[#F3ECE2] cursor-pointer"
                    title="Edit question"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(q)}
                    className="rounded-md p-2 text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                    title="Delete question"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </article>
          ))
        )}
      </div>

      {/* Create / Edit Question Modal */}
      <Modal
        open={modalOpen}
        title={editing ? 'Edit Question' : 'Add Question to Bank'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Subject</label>
              <select
                className="exam-input"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Topic</label>
              <input
                className="exam-input"
                required
                placeholder="e.g. Data Structures"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Question Type</label>
              <select
                className="exam-input"
                value={type}
                onChange={(e) => setType(e.target.value as QuestionType)}
              >
                <option value="mcq">Multiple Choice</option>
                <option value="true_false">True / False</option>
                <option value="fill_blank">Fill in Blank</option>
                <option value="short_answer">Short Answer</option>
                <option value="long_answer">Long Answer</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Difficulty</label>
              <select
                className="exam-input"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Marks</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="100"
                required
                className="exam-input font-mono tabular-nums"
                value={marks}
                onChange={(e) => setMarks(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Question Prompt</label>
            <textarea
              rows={3}
              required
              className="exam-input"
              placeholder="Write the full question stem clearly..."
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>

          {type === 'mcq' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">
                Options (one per line)
              </label>
              <textarea
                rows={4}
                required
                className="exam-input font-mono text-xs"
                placeholder={'Option 1\nOption 2\nOption 3\nOption 4'}
                value={optionsText}
                onChange={(e) => setOptionsText(e.target.value)}
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">
              {type === 'fill_blank'
                ? 'Accepted Answers (separate alternates with |)'
                : type === 'true_false'
                  ? 'Correct Answer (True or False)'
                  : type === 'mcq'
                    ? 'Exact Correct Option Text'
                    : 'Model Answer / Grading Rubric'}
            </label>
            {type === 'true_false' ? (
              <select
                className="exam-input"
                value={correctAnswer}
                onChange={(e) => setCorrectAnswer(e.target.value)}
                required
              >
                <option value="">Select correct option</option>
                <option value="True">True</option>
                <option value="False">False</option>
              </select>
            ) : (
              <input
                className="exam-input"
                required
                placeholder={type === 'fill_blank' ? 'e.g. Dijkstra|Dijkstra\'s' : 'Enter answer or rubric'}
                value={correctAnswer}
                onChange={(e) => setCorrectAnswer(e.target.value)}
              />
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Explanation (optional)</label>
            <textarea
              rows={2}
              className="exam-input"
              placeholder="Shown in review sheets after results are published"
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E6DCD0] pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-[#D2C4B4] px-4 py-2 text-sm font-medium text-[#3E2C3B] hover:bg-[#F3ECE2] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#C2410C] px-4 py-2 text-sm font-medium text-white hover:bg-[#9A3412] cursor-pointer"
            >
              Save Question
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

