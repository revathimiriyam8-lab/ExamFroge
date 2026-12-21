import type {
  AcademicClass,
  ActivityLog,
  Attempt,
  DashboardSummary,
  Difficulty,
  Exam,
  Question,
  ReportData,
  Subject,
} from '../../src/types.ts';
import {getUsers} from './authService.ts';
import {readJson} from './jsonStore.ts';
import {getExamWindowState} from './schedulingService.ts';

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function buildDashboardSummary(): DashboardSummary {
  const users = getUsers();
  const students = users.filter((u) => u.role === 'student');
  const teachers = users.filter((u) => u.role === 'teacher');
  const exams = readJson<Exam[]>('exams', []);
  const questions = readJson<Question[]>('questions', []);
  const attempts = readJson<Attempt[]>('attempts', []);
  const subjects = readJson<Subject[]>('subjects', []);
  const activity = readJson<ActivityLog[]>('activity', []);

  const nowMs = Date.now();
  let upcomingExams = 0;
  let activeExams = 0;
  let completedExams = 0;

  for (const exam of exams) {
    const state = getExamWindowState(exam, nowMs);
    if (state === 'upcoming') upcomingExams += 1;
    else if (state === 'active') activeExams += 1;
    else if (state === 'completed') completedExams += 1;
  }

  const finished = attempts.filter((a) => a.status === 'submitted' || a.status === 'graded');
  const graded = attempts.filter((a) => a.status === 'graded');
  const pendingGrading = attempts.filter((a) => a.status === 'submitted').length;

  const avgPerf =
    graded.length > 0
      ? round1(graded.reduce((sum, a) => sum + a.percentage, 0) / graded.length)
      : 0;
  const passRate =
    graded.length > 0 ? round1((graded.filter((a) => a.passed).length / graded.length) * 100) : 0;

  const subjectBreakdown = subjects.map((subject) => {
    const subjectExams = exams.filter((e) => e.subjectId === subject.id);
    const examIds = new Set(subjectExams.map((e) => e.id));
    const subAttempts = finished.filter((a) => examIds.has(a.examId));
    const subGraded = subAttempts.filter((a) => a.status === 'graded');
    return {
      subjectId: subject.id,
      subjectName: subject.name,
      subjectCode: subject.code,
      examCount: subjectExams.length,
      attemptCount: subAttempts.length,
      averagePercentage:
        subGraded.length > 0
          ? round1(subGraded.reduce((sum, a) => sum + a.percentage, 0) / subGraded.length)
          : 0,
      passRate:
        subGraded.length > 0
          ? round1((subGraded.filter((a) => a.passed).length / subGraded.length) * 100)
          : 0,
    };
  });

  const upcomingList = exams
    .filter((e) => {
      const s = getExamWindowState(e, nowMs);
      return s === 'upcoming' || s === 'active';
    })
    .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
    .slice(0, 5);

  return {
    totalStudents: students.length,
    totalTeachers: teachers.length,
    totalExams: exams.length,
    upcomingExams,
    activeExams,
    completedExams,
    totalQuestions: questions.length,
    pendingGrading,
    averagePerformance: avgPerf,
    passRate,
    recentActivity: activity.slice(0, 10),
    subjectBreakdown,
    upcomingList,
  };
}

export function buildReportData(filters?: {subjectId?: string; classId?: string}): ReportData {
  const users = getUsers();
  const students = users.filter((u) => u.role === 'student');
  const subjects = readJson<Subject[]>('subjects', []);
  const classes = readJson<AcademicClass[]>('classes', []);
  const questions = readJson<Question[]>('questions', []);
  const exams = readJson<Exam[]>('exams', []);
  const allAttempts = readJson<Attempt[]>('attempts', []);

  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const classMap = new Map(classes.map((c) => [c.id, c]));
  const examMap = new Map(exams.map((e) => [e.id, e]));
  const studentMap = new Map(students.map((s) => [s.id, s]));

  const filteredAttempts = allAttempts.filter((a) => {
    if (a.status !== 'graded' && a.status !== 'submitted') return false;
    const exam = examMap.get(a.examId);
    const student = studentMap.get(a.studentId);
    if (!exam || !student) return false;
    if (filters?.subjectId && exam.subjectId !== filters.subjectId) return false;
    if (filters?.classId && student.classId !== filters.classId) return false;
    return true;
  });

  const gradedAttempts = filteredAttempts.filter((a) => a.status === 'graded');
  const percentages = gradedAttempts.map((a) => a.percentage);

  const summary = {
    totalAttempts: filteredAttempts.length,
    averagePercentage:
      percentages.length > 0 ? round1(percentages.reduce((s, n) => s + n, 0) / percentages.length) : 0,
    passRate:
      gradedAttempts.length > 0
        ? round1((gradedAttempts.filter((a) => a.passed).length / gradedAttempts.length) * 100)
        : 0,
    highestScore: percentages.length > 0 ? round1(Math.max(...percentages)) : 0,
    lowestScore: percentages.length > 0 ? round1(Math.min(...percentages)) : 0,
  };

  const subjectPerformance = subjects
    .filter((s) => !filters?.subjectId || s.id === filters.subjectId)
    .map((subject) => {
      const subGraded = gradedAttempts.filter((a) => examMap.get(a.examId)?.subjectId === subject.id);
      return {
        subjectId: subject.id,
        subjectName: subject.name,
        code: subject.code,
        attempts: subGraded.length,
        averageMarks:
          subGraded.length > 0
            ? round1(subGraded.reduce((s, a) => s + a.marksObtained, 0) / subGraded.length)
            : 0,
        averagePercentage:
          subGraded.length > 0
            ? round1(subGraded.reduce((s, a) => s + a.percentage, 0) / subGraded.length)
            : 0,
        passPercentage:
          subGraded.length > 0
            ? round1((subGraded.filter((a) => a.passed).length / subGraded.length) * 100)
            : 0,
      };
    });

  const classPerformance = classes
    .filter((c) => !filters?.classId || c.id === filters.classId)
    .map((cls) => {
      const clsStudents = students.filter((s) => s.classId === cls.id);
      const clsStudentIds = new Set(clsStudents.map((s) => s.id));
      const clsGraded = gradedAttempts.filter((a) => clsStudentIds.has(a.studentId));
      return {
        classId: cls.id,
        className: cls.name,
        course: cls.course,
        students: clsStudents.length,
        attempts: clsGraded.length,
        averagePercentage:
          clsGraded.length > 0
            ? round1(clsGraded.reduce((s, a) => s + a.percentage, 0) / clsGraded.length)
            : 0,
        passPercentage:
          clsGraded.length > 0
            ? round1((clsGraded.filter((a) => a.passed).length / clsGraded.length) * 100)
            : 0,
      };
    });

  const rankingsRaw = students
    .filter((s) => !filters?.classId || s.classId === filters.classId)
    .map((student) => {
      const stGraded = gradedAttempts.filter((a) => a.studentId === student.id);
      const obtained = stGraded.reduce((s, a) => s + a.marksObtained, 0);
      const possible = stGraded.reduce((s, a) => s + a.totalMarks, 0);
      return {
        rank: 0,
        studentId: student.id,
        studentCode: student.studentId || '—',
        name: student.name,
        className: classMap.get(student.classId || '')?.name || 'Unassigned',
        examsTaken: stGraded.length,
        totalMarksObtained: round1(obtained),
        totalMarksPossible: round1(possible),
        averagePercentage:
          stGraded.length > 0
            ? round1(stGraded.reduce((s, a) => s + a.percentage, 0) / stGraded.length)
            : 0,
        passedCount: stGraded.filter((a) => a.passed).length,
      };
    })
    .filter((r) => r.examsTaken > 0)
    .sort((a, b) => b.averagePercentage - a.averagePercentage || b.totalMarksObtained - a.totalMarksObtained)
    .map((row, idx) => ({...row, rank: idx + 1}));

  const difficulties: Difficulty[] = ['easy', 'medium', 'hard'];
  const difficultyAnalysis = difficulties.map((difficulty) => {
    const dQuestions = questions.filter(
      (q) => q.difficulty === difficulty && (!filters?.subjectId || q.subjectId === filters.subjectId),
    );
    const qMap = new Map(dQuestions.map((q) => [q.id, q]));
    let responsesEvaluated = 0;
    let totalRatio = 0;

    for (const attempt of gradedAttempts) {
      for (const [qId, ans] of Object.entries(attempt.answers)) {
        const q = qMap.get(qId);
        if (!q || q.marks <= 0) continue;
        const awarded = ans.awardedMarks ?? ans.autoMarks ?? 0;
        responsesEvaluated += 1;
        totalRatio += awarded / q.marks;
      }
    }

    return {
      difficulty,
      questionCount: dQuestions.length,
      responsesEvaluated,
      averageAccuracy: responsesEvaluated > 0 ? round1((totalRatio / responsesEvaluated) * 100) : 0,
    };
  });

  const examSummaries = exams
    .filter((e) => !filters?.subjectId || e.subjectId === filters.subjectId)
    .map((exam) => {
      const exGraded = gradedAttempts.filter((a) => a.examId === exam.id);
      const scores = exGraded.map((a) => a.percentage);
      return {
        examId: exam.id,
        title: exam.title,
        subjectName: subjectMap.get(exam.subjectId)?.name || 'General',
        attempts: exGraded.length,
        averagePercentage:
          scores.length > 0 ? round1(scores.reduce((s, n) => s + n, 0) / scores.length) : 0,
        passPercentage:
          exGraded.length > 0
            ? round1((exGraded.filter((a) => a.passed).length / exGraded.length) * 100)
            : 0,
        highest: scores.length > 0 ? round1(Math.max(...scores)) : 0,
        lowest: scores.length > 0 ? round1(Math.min(...scores)) : 0,
      };
    });

  return {
    generatedAt: new Date().toISOString(),
    summary,
    subjectPerformance,
    classPerformance,
    studentRankings: rankingsRaw,
    difficultyAnalysis,
    examSummaries,
  };
}

function csvCell(value: string | number | boolean | null | undefined): string {
  const raw = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function reportToCsv(report: ReportData): string {
  const lines: string[] = [];
  lines.push(['Section', 'Label', 'Secondary', 'Count / Attempts', 'Average %', 'Pass %', 'Marks / Detail'].map(csvCell).join(','));

  for (const s of report.subjectPerformance) {
    lines.push(['Subject', s.subjectName, s.code, s.attempts, s.averagePercentage, s.passPercentage, s.averageMarks].map(csvCell).join(','));
  }
  for (const c of report.classPerformance) {
    lines.push(['Class', c.className, c.course, c.attempts, c.averagePercentage, c.passPercentage, `${c.students} students`].map(csvCell).join(','));
  }
  for (const r of report.studentRankings) {
    lines.push([`Rank #${r.rank}`, r.name, r.className, r.examsTaken, r.averagePercentage, '', `${r.totalMarksObtained}/${r.totalMarksPossible}`].map(csvCell).join(','));
  }
  for (const d of report.difficultyAnalysis) {
    lines.push(['Difficulty', d.difficulty, `${d.questionCount} questions`, d.responsesEvaluated, d.averageAccuracy, '', 'Accuracy %'].map(csvCell).join(','));
  }
  for (const e of report.examSummaries) {
    lines.push(['Exam', e.title, e.subjectName, e.attempts, e.averagePercentage, e.passPercentage, `High ${e.highest}% / Low ${e.lowest}%`].map(csvCell).join(','));
  }
  return lines.join('\r\n');
}

