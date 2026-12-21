import type {AnswerEntry, Attempt, Exam, Question, StudentQuestion} from '../../src/types.ts';

export function isObjectiveType(type: Question['type']): boolean {
  return type === 'mcq' || type === 'true_false' || type === 'fill_blank';
}

export function stripQuestionAnswer(q: Question): StudentQuestion {
  return {
    id: q.id,
    subjectId: q.subjectId,
    topic: q.topic,
    type: q.type,
    difficulty: q.difficulty,
    marks: q.marks,
    text: q.text,
    options: q.options ? [...q.options] : undefined,
  };
}

function normalize(val: string): string {
  return val.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function evaluateObjectiveAnswer(question: Question, response: string): number {
  const cleaned = normalize(response);
  if (!cleaned) return 0;

  if (question.type === 'fill_blank') {
    const accepted = question.correctAnswer
      .split('|')
      .map((item) => normalize(item))
      .filter(Boolean);
    return accepted.includes(cleaned) ? question.marks : 0;
  }

  return cleaned === normalize(question.correctAnswer) ? question.marks : 0;
}

export function evaluateAttemptOnSubmit(
  attempt: Attempt,
  exam: Exam,
  questionMap: Map<string, Question>,
  autoSubmitted: boolean,
): Attempt {
  const now = new Date().toISOString();
  const nextAnswers: Record<string, AnswerEntry> = {};
  let totalObtained = 0;
  let totalPossible = 0;
  let needsManualReview = false;

  for (const qId of attempt.questionOrder) {
    const question = questionMap.get(qId);
    if (!question) continue;
    totalPossible += question.marks;

    const existing = attempt.answers[qId];
    const response = typeof existing?.response === 'string' ? existing.response : '';

    if (isObjectiveType(question.type)) {
      const autoMarks = evaluateObjectiveAnswer(question, response);
      totalObtained += autoMarks;
      nextAnswers[qId] = {
        questionId: qId,
        response,
        autoMarks,
        awardedMarks: autoMarks,
        needsReview: false,
        savedAt: existing?.savedAt || now,
      };
    } else {
      needsManualReview = true;
      nextAnswers[qId] = {
        questionId: qId,
        response,
        needsReview: true,
        savedAt: existing?.savedAt || now,
      };
    }
  }

  const effectiveTotal = totalPossible > 0 ? totalPossible : exam.totalMarks;
  const percentage = effectiveTotal > 0 ? Math.round((totalObtained / effectiveTotal) * 1000) / 10 : 0;

  return {
    ...attempt,
    answers: nextAnswers,
    submittedAt: now,
    autoSubmitted,
    status: needsManualReview ? 'submitted' : 'graded',
    marksObtained: Math.round(totalObtained * 100) / 100,
    totalMarks: effectiveTotal,
    percentage,
    passed: totalObtained >= exam.passingMarks,
    gradedAt: needsManualReview ? undefined : now,
  };
}

export function applyManualGrading(
  attempt: Attempt,
  exam: Exam,
  questionMap: Map<string, Question>,
  grades: Record<string, {marks: number; feedback?: string}>,
  overallFeedback: string,
  graderId: string,
): Attempt {
  const now = new Date().toISOString();
  const nextAnswers: Record<string, AnswerEntry> = {...attempt.answers};
