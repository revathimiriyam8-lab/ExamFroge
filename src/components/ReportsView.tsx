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
