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
