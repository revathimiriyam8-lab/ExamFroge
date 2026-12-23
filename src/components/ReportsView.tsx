import {useCallback, useEffect, useState} from 'react';
import {Download} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {apiRequest, downloadAuthenticatedFile} from '../api';
import type {AcademicClass, ReportData, Subject} from '../types';
import {FeedbackBanner, StatTile} from './ui';

interface ReportsViewProps {
  subjects: Subject[];
  classes: AcademicClass[];
}

export function ReportsView({subjects, classes}: ReportsViewProps) {
  const [report, setReport] = useState<ReportData | null>(null);
  const [subjectId, setSubjectId] = useState('');
  const [classId, setClassId] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{kind: 'success' | 'error'; text: string} | null>(null);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (subjectId) params.set('subjectId', subjectId);
      if (classId) params.set('classId', classId);
      const data = await apiRequest<ReportData>(`/api/reports?${params.toString()}`);
      setReport(data);
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Unable to generate report.'});
    } finally {
      setLoading(false);
    }
  }, [subjectId, classId]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  async function handleExport(format: 'csv' | 'json') {
    try {
      const params = new URLSearchParams({format});
      if (subjectId) params.set('subjectId', subjectId);
      if (classId) params.set('classId', classId);
      await downloadAuthenticatedFile(`/api/reports/export?${params.toString()}`, `examforge-report.${format}`);
      setMessage({kind: 'success', text: `Downloaded report as ${format.toUpperCase()}.`});
    } catch (err) {
      setMessage({kind: 'error', text: err instanceof Error ? err.message : 'Export failed.'});
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#2B1428]">Reports & Analytics</h2>
          <p className="text-sm text-[#635160]">
            Subject-wise averages, class pass percentages, student rankings, and question difficulty accuracy.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D2C4B4] bg-white px-4 py-2 text-sm font-medium text-[#2B1428] hover:bg-[#F3ECE2] cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => handleExport('json')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2B1428] px-4 py-2 text-sm font-medium text-white hover:bg-[#3B1D36] cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Export JSON
          </button>
        </div>
      </div>

      {message && (
        <FeedbackBanner kind={message.kind} message={message.text} onDismiss={() => setMessage(null)} />
      )}

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#E6DCD0] bg-white p-4 sm:flex-row">
        <select
          className="exam-input sm:w-64"
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
        >
          <option value="">All Subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.code})
            </option>
          ))}
        </select>
        <select
          className="exam-input sm:w-72"
          value={classId}
          onChange={(e) => setClassId(e.target.value)}
        >
          <option value="">All Classes</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {loading || !report ? (
        <div className="rounded-xl border border-[#E6DCD0] bg-white p-8 text-center text-sm text-[#635160]">
          Computing analytics...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <StatTile label="Total Submissions" value={report.summary.totalAttempts} />
            <StatTile label="Average Score" value={`${report.summary.averagePercentage}%`} accent />
            <StatTile label="Pass Percentage" value={`${report.summary.passRate}%`} />
            <StatTile label="Highest Score" value={`${report.summary.highestScore}%`} />
            <StatTile label="Lowest Score" value={`${report.summary.lowestScore}%`} />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Subject Chart */}
            <section className="rounded-xl border border-[#E6DCD0] bg-white p-6 lg:col-span-6">
              <h3 className="font-display text-lg font-semibold text-[#2B1428]">Subject Performance</h3>
              <p className="text-xs text-[#635160]">Average % and Pass % per subject</p>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.subjectPerformance} margin={{top: 8, right: 8, left: -18, bottom: 0}}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E6DCD0" vertical={false} />
                    <XAxis dataKey="code" tick={{fill: '#635160', fontSize: 12}} axisLine={{stroke: '#E6DCD0'}} tickLine={false} />
                    <YAxis domain={[0, 100]} unit="%" tick={{fill: '#635160', fontSize: 12}} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="averagePercentage" name="Average %" fill="#3B1D36" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="passPercentage" name="Pass %" fill="#EA580C" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Difficulty Analysis Chart */}
            <section className="rounded-xl border border-[#E6DCD0] bg-white p-6 lg:col-span-6">
              <h3 className="font-display text-lg font-semibold text-[#2B1428]">Question Difficulty Analysis</h3>
              <p className="text-xs text-[#635160]">Average student accuracy by question difficulty tier</p>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.difficultyAnalysis} margin={{top: 8, right: 8, left: -18, bottom: 0}}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E6DCD0" vertical={false} />
                    <XAxis dataKey="difficulty" tick={{fill: '#635160', fontSize: 12}} axisLine={{stroke: '#E6DCD0'}} tickLine={false} />
                    <YAxis domain={[0, 100]} unit="%" tick={{fill: '#635160', fontSize: 12}} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="averageAccuracy" name="Accuracy %" fill="#C2410C" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Class Performance */}
          <section className="rounded-xl border border-[#E6DCD0] bg-white p-6">
            <h3 className="font-display text-lg font-semibold text-[#2B1428]">Class-wise Performance</h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-[#E6DCD0] text-xs font-medium text-[#635160]">
                  <tr>
                    <th className="py-2.5 pr-4">Class Cohort</th>
                    <th className="py-2.5 pr-4">Course</th>
                    <th className="py-2.5 pr-4 text-right">Students</th>
                    <th className="py-2.5 pr-4 text-right">Graded Attempts</th>
                    <th className="py-2.5 pr-4 text-right">Average %</th>
                    <th className="py-2.5 text-right">Pass %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3ECE2]">
                  {report.classPerformance.map((row) => (
                    <tr key={row.classId} className="hover:bg-[#FDFBF8]">
                      <td className="py-3 pr-4 font-semibold text-[#2B1428]">{row.className}</td>
                      <td className="py-3 pr-4 text-[#635160]">{row.course}</td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums">{row.students}</td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums">{row.attempts}</td>
                      <td className="py-3 pr-4 text-right font-mono font-semibold text-[#2B1428] tabular-nums">
                        {row.averagePercentage}%
                      </td>
                      <td className="py-3 text-right font-mono font-semibold text-[#C2410C] tabular-nums">
                        {row.passPercentage}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Student Rankings */}
          <section className="rounded-xl border border-[#E6DCD0] bg-white p-6">
            <h3 className="font-display text-lg font-semibold text-[#2B1428]">Student Rankings</h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-[#E6DCD0] text-xs font-medium text-[#635160]">
                  <tr>
                    <th className="py-2.5 pr-4">Rank</th>
                    <th className="py-2.5 pr-4">Student</th>
                    <th className="py-2.5 pr-4">Class</th>
                    <th className="py-2.5 pr-4 text-right">Exams</th>
                    <th className="py-2.5 pr-4 text-right">Total Marks</th>
                    <th className="py-2.5 text-right">Average %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3ECE2]">
                  {report.studentRankings.map((r) => (
                    <tr key={r.studentId} className="hover:bg-[#FDFBF8]">
                      <td className="py-3 pr-4 font-mono font-semibold text-[#C2410C] tabular-nums">
                        #{r.rank}
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-[#2B1428]">{r.name}</p>
                        <p className="font-mono text-xs text-[#635160] tabular-nums">{r.studentCode}</p>
                      </td>
                      <td className="py-3 pr-4 text-[#635160]">{r.className}</td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums">{r.examsTaken}</td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums">
                        {r.totalMarksObtained} / {r.totalMarksPossible}
                      </td>
                      <td className="py-3 text-right font-mono font-semibold text-[#2B1428] tabular-nums">
                        {r.averagePercentage}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

