import {useEffect, useState} from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {apiRequest} from '../api';
import type {DashboardSummary, Subject, UserPublic} from '../types';
import type {WorkspaceTab} from './WorkspaceShell';
import {FeedbackBanner, StatTile, formatDateTime} from './ui';

interface DashboardViewProps {
  user: UserPublic;
  subjects: Subject[];
  onNavigate: (tab: WorkspaceTab) => void;
}

export function DashboardView({user, subjects, onNavigate}: DashboardViewProps) {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest<DashboardSummary>('/api/dashboard')
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({length: 6}).map((_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-xl border border-[#E6DCD0] bg-white" />
        ))}
      </div>
    );
  }

  if (error || !data) {
    return <FeedbackBanner kind="error" message={error || 'Dashboard data unavailable.'} />;
  }

  const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));
