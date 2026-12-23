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
  }

  async function handleDelete(exam: EnrichedExam) {
    if (!window.confirm(`Delete "${exam.title}"?`)) return;
    try {
      await apiRequest(`/api/exams/${exam.id}`, {method: 'DELETE'});
      setMessage({kind: 'success', text: 'Examination deleted.'});
      loadAll();
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Unable to delete examination.'});
    }
  }

  function toggleItem(list: string[], id: string, setter: (next: string[]) => void) {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  const filteredExams = exams.filter((e) => filterState === 'all' || e.windowState === filterState);
  const canCreate = user.role === 'admin' || user.canCreateExams !== false;
  const candidateQuestions = questions.filter((q) => q.subjectId === subjectId || selectedQIds.includes(q.id));

  // Build month grid for Schedule view
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const calendarCells = Array.from({length: firstDayOffset + daysInMonth}, (_, i) =>
    i < firstDayOffset ? null : i - firstDayOffset + 1,
  );

  function examsOnDay(day: number): EnrichedExam[] {
    const startOfDay = new Date(year, month, day, 0, 0, 0).getTime();
    const endOfDay = new Date(year, month, day, 23, 59, 59).getTime();
    return exams.filter((ex) => {
      const s = new Date(ex.startDate).getTime();
      const e = new Date(ex.endDate).getTime();
      return s <= endOfDay && e >= startOfDay;
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#2B1428]">
            {mode === 'schedule' ? 'Examination Schedule & Calendar' : 'Exam Builder'}
          </h2>
          <p className="text-sm text-[#635160]">
            {mode === 'schedule'
              ? 'Track availability windows, cohorts, upcoming launches, and closed examinations.'
              : 'Assemble papers from the question bank, preview layouts, randomize order, and publish.'}
          </p>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-lg bg-[#C2410C] px-4 py-2 text-sm font-medium text-white hover:bg-[#9A3412] transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            New Examination
          </button>
        )}
      </div>

      {message && (
        <FeedbackBanner kind={message.kind} message={message.text} onDismiss={() => setMessage(null)} />
      )}

      {/* Calendar View inside Schedule tab */}
      {mode === 'schedule' && (
        <section className="rounded-xl border border-[#E6DCD0] bg-white p-5">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-[#2B1428]">
              <Calendar className="h-4 w-4 text-[#C2410C]" />
              <h3 className="font-display text-lg font-semibold">
                {calendarDate.toLocaleDateString(undefined, {month: 'long', year: 'numeric'})}
              </h3>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCalendarDate(new Date(year, month - 1, 1))}
                className="rounded-lg border border-[#E6DCD0] p-1.5 text-[#3E2C3B] hover:bg-[#F3ECE2] cursor-pointer"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setCalendarDate(new Date(now.getFullYear(), now.getMonth(), 1));
                }}
                className="rounded-lg border border-[#E6DCD0] px-3 py-1 text-xs font-medium text-[#3E2C3B] hover:bg-[#F3ECE2] cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setCalendarDate(new Date(year, month + 1, 1))}
                className="rounded-lg border border-[#E6DCD0] p-1.5 text-[#3E2C3B] hover:bg-[#F3ECE2] cursor-pointer"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-t border-l border-[#E6DCD0] text-xs">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div
                key={d}
                className="border-r border-b border-[#E6DCD0] bg-[#FDFBF8] px-2 py-2 text-center font-semibold text-[#635160]"
              >
                {d}
              </div>
            ))}
            {calendarCells.map((day, idx) => {
              const items = day ? examsOnDay(day) : [];
              return (
                <div
                  key={idx}
                  className={`min-h-[82px] border-r border-b border-[#E6DCD0] p-1.5 ${
                    day ? 'bg-white' : 'bg-[#FAF6F0]/60'
                  }`}
                >
                  {day && (
                    <>
                      <p className="font-mono text-[11px] font-medium text-[#635160] tabular-nums">{day}</p>
                      <div className="mt-1 space-y-1">
                        {items.slice(0, 2).map((ex) => (
                          <button
                            key={ex.id}
                            type="button"
                            onClick={() => handlePreview(ex.id)}
                            className={`block w-full truncate rounded px-1.5 py-0.5 text-left text-[10px] font-medium cursor-pointer ${
                              ex.windowState === 'active'
                                ? 'bg-[#FFF7ED] text-[#9A3412]'
                                : ex.windowState === 'upcoming'
                                  ? 'bg-[#F2EBF0] text-[#3B1D36]'
                                  : 'bg-[#F3ECE2] text-[#635160]'
                            }`}
                            title={ex.title}
                          >
                            {ex.title}
                          </button>
                        ))}
                        {items.length > 2 && (
                          <p className="text-[10px] text-[#635160]">+{items.length - 2} more</p>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Segmented Status Filter */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F3ECE2] p-1 w-fit">
        {[
          {id: 'all', label: 'All Exams'},
          {id: 'active', label: 'Active'},
          {id: 'upcoming', label: 'Upcoming'},
          {id: 'completed', label: 'Completed'},
          {id: 'draft', label: 'Drafts'},
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterState(tab.id)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              filterState === tab.id
                ? 'bg-white text-[#2B1428] shadow-xs'
                : 'text-[#635160] hover:text-[#2B1428]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Exam Cards */}
      {loading ? (
        <div className="rounded-xl border border-[#E6DCD0] bg-white p-8 text-center text-sm text-[#635160]">
          Loading examinations...
        </div>
      ) : filteredExams.length === 0 ? (
        <EmptyState
          title="No examinations match this view"
          description="Change the filter tab or assemble a new examination paper."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredExams.map((exam) => {
            const stateColor =
              exam.windowState === 'active'
                ? 'text-[#15803D]'
                : exam.windowState === 'upcoming'
                  ? 'text-[#B45309]'
                  : exam.windowState === 'completed'
                    ? 'text-[#3E2C3B]'
                    : 'text-[#635160]';

            return (
              <article key={exam.id} className="flex flex-col justify-between rounded-xl border border-[#E6DCD0] bg-white p-5">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs text-[#635160]">
                      <span className="font-semibold text-[#C2410C]">{exam.subjectName}</span>
                      <span aria-hidden="true"> · </span>
                      <span className={`font-semibold capitalize ${stateColor}`}>{exam.windowState}</span>
                      {exam.randomizeQuestions && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>Randomized</span>
                        </>
                      )}
                    </p>
                    <span className="font-mono text-xs font-semibold text-[#2B1428] tabular-nums whitespace-nowrap">
                      {exam.totalMarks} marks
                    </span>
                  </div>

                  <h3 className="mt-2 font-display text-lg font-semibold text-[#2B1428] leading-snug">
                    {exam.title}
                  </h3>
                  <p className="mt-1 text-sm text-[#635160] line-clamp-2">{exam.description}</p>

                  <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-[#F3ECE2] pt-3 text-xs text-[#635160] tabular-nums">
                    <div>
                      <span className="font-medium text-[#3E2C3B]">Opens:</span> {formatDateTime(exam.startDate)}
                    </div>
                    <div>
                      <span className="font-medium text-[#3E2C3B]">Closes:</span> {formatDateTime(exam.endDate)}
                    </div>
                    <div>
                      <span className="font-medium text-[#3E2C3B]">Duration:</span> {exam.durationMinutes} min
                    </div>
                    <div>
                      <span className="font-medium text-[#3E2C3B]">Passing:</span> {exam.passingMarks} / {exam.totalMarks}
                    </div>
                    <div>
                      <span className="font-medium text-[#3E2C3B]">Questions:</span> {exam.questionIds.length}
                    </div>
                    <div>
                      <span className="font-medium text-[#3E2C3B]">Classes:</span> {exam.assignedClassIds.length} cohorts
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6DCD0] pt-3.5">
                  <button
                    type="button"
                    onClick={() => toggleResultsPublished(exam)}
                    className={`text-xs font-semibold hover:underline cursor-pointer ${
                      exam.resultsPublished ? 'text-[#15803D]' : 'text-[#C2410C]'
                    }`}
                  >
                    {exam.resultsPublished ? 'Results Published (Hide)' : 'Publish Results'}
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handlePreview(exam.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#E6DCD0] px-2.5 py-1.5 text-xs font-medium text-[#2B1428] hover:bg-[#F3ECE2] cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(exam)}
                      className="rounded-md p-1.5 text-[#3E2C3B] hover:bg-[#F3ECE2] cursor-pointer"
                      title="Edit examination"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(exam)}
                      className="rounded-md p-1.5 text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                      title="Delete examination"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Exam Builder Modal */}
      <Modal
        open={builderOpen}
        title={editing ? 'Edit Examination' : 'Create New Examination'}
        subtitle={`Total marks auto-calculated from selected questions: ${selectedTotalMarks} marks`}
        maxWidth="max-w-3xl"
        onClose={() => setBuilderOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Examination Title</label>
              <input
                className="exam-input"
                required
                placeholder="e.g. Algorithms Midterm Examination"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Subject</label>
              <select className="exam-input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Publication Status</label>
              <select
                className="exam-input"
                value={status}
                onChange={(e) => setStatus(e.target.value as ExamStatus)}
              >
                <option value="draft">Draft (hidden from students)</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Description</label>
              <textarea
                rows={2}
                className="exam-input"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Candidate Instructions</label>
              <textarea
                rows={2}
                className="exam-input"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Duration (min)</label>
              <input
                type="number"
                min="5"
                max="360"
                required
                className="exam-input font-mono tabular-nums"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Passing Marks</label>
              <input
                type="number"
                min="0"
                step="0.5"
                required
                className="exam-input font-mono tabular-nums"
                value={passingMarks}
                onChange={(e) => setPassingMarks(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Start Window</label>
              <input
                type="datetime-local"
                required
                className="exam-input text-xs"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">End Window</label>
              <input
                type="datetime-local"
                required
                className="exam-input text-xs"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          {/* Question Selector */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold text-[#3E2C3B]">
                Select Questions ({selectedQIds.length} chosen · {selectedTotalMarks} total marks)
              </label>
            </div>
            <div className="max-h-52 space-y-1.5 overflow-y-auto rounded-lg border border-[#E6DCD0] bg-[#FDFBF8] p-3">
              {candidateQuestions.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#635160]">
                  No questions found for this subject yet. Add items in Question Bank first.
                </p>
              ) : (
                candidateQuestions.map((q) => (
                  <label
                    key={q.id}
                    className={`flex items-start gap-2.5 rounded-lg border px-3 py-2 text-xs cursor-pointer transition-colors ${
                      selectedQIds.includes(q.id)
                        ? 'border-[#C2410C] bg-[#FFF7ED]'
                        : 'border-[#E6DCD0] bg-white hover:bg-[#FAF6F0]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="mt-0.5"
                      checked={selectedQIds.includes(q.id)}
                      onChange={() => toggleItem(selectedQIds, q.id, setSelectedQIds)}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-[#2B1428]">{q.text}</p>
                      <p className="mt-0.5 text-[11px] text-[#635160] tabular-nums">
                        {questionTypeLabel(q.type)} · {q.topic} · {q.difficulty} · {q.marks} marks
                      </p>
                    </div>
                  </label>
                ))
              )}
            </div>
          </div>

          {/* Assign Classes */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#3E2C3B]">Assign to Classes</label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {classes.map((c) => (
                <label
                  key={c.id}
                  className="flex items-center gap-2 rounded-lg border border-[#E6DCD0] px-3 py-2 text-xs text-[#2B1428] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedClassIds.includes(c.id)}
                    onChange={() => toggleItem(selectedClassIds, c.id, setSelectedClassIds)}
                  />
                  <span>{c.name}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Optional Individual Students */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#3E2C3B]">
              Additional Individual Students (optional)
            </label>
            <div className="grid max-h-28 grid-cols-2 gap-1.5 overflow-y-auto rounded-lg border border-[#E6DCD0] p-2 sm:grid-cols-3">
              {students.map((st) => (
                <label key={st.id} className="flex items-center gap-1.5 text-xs text-[#3E2C3B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedStudentIds.includes(st.id)}
                    onChange={() => toggleItem(selectedStudentIds, st.id, setSelectedStudentIds)}
                  />
                  <span className="truncate">{st.name}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="flex items-center gap-2 text-sm text-[#2B1428] cursor-pointer">
              <input
                type="checkbox"
                checked={randomizeQuestions}
                onChange={(e) => setRandomizeQuestions(e.target.checked)}
              />
              Randomize question order per student
            </label>
            <label className="flex items-center gap-2 text-sm text-[#2B1428] cursor-pointer">
              <input
                type="checkbox"
                checked={resultsPublished}
                onChange={(e) => setResultsPublished(e.target.checked)}
              />
              Publish results immediately after grading
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E6DCD0] pt-4">
            <button
              type="button"
              onClick={() => setBuilderOpen(false)}
              className="rounded-lg border border-[#D2C4B4] px-4 py-2 text-sm font-medium text-[#3E2C3B] hover:bg-[#F3ECE2] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#C2410C] px-5 py-2 text-sm font-medium text-white hover:bg-[#9A3412] cursor-pointer"
            >
              Save Examination
            </button>
          </div>
        </form>
      </Modal>

      {/* Exam Preview Modal */}
      <Modal
        open={Boolean(previewData)}
        title={previewData?.exam.title || 'Exam Preview'}
        subtitle={
          previewData
            ? `${previewData.exam.durationMinutes} min · ${previewData.exam.totalMarks} total marks · Pass mark ${previewData.exam.passingMarks}`
            : undefined
        }
        maxWidth="max-w-3xl"
        onClose={() => setPreviewData(null)}
      >
        {previewData && (
          <div className="space-y-4">
            <div className="rounded-lg border border-[#E6DCD0] bg-[#FAF6F0] p-4 text-sm text-[#3E2C3B]">
              <p className="font-semibold text-[#2B1428]">Instructions</p>
              <p className="mt-1">{previewData.exam.instructions || 'No special instructions provided.'}</p>
            </div>
            <div className="divide-y divide-[#E6DCD0]">
              {previewData.questions.map((q, idx) => (
                <div key={q.id} className="py-4">
                  <p className="text-xs text-[#635160]">
                    Q{idx + 1} · {questionTypeLabel(q.type)} · {q.difficulty} · {q.marks} marks
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#2B1428]">{q.text}</p>
                  {q.options && q.options.length > 0 && (
                    <ul className="mt-2 space-y-1 text-xs text-[#635160]">
                      {q.options.map((opt) => (
                        <li key={opt}>
                          {opt === q.correctAnswer ? '✓ ' : '○ '}
                          {opt}
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-2 text-xs text-[#15803D]">
                    Answer Key: <span className="font-medium">{q.correctAnswer}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

