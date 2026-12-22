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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-[#635160]">
            Welcome back, <span className="font-medium text-[#2B1428]">{user.name}</span>
          </p>
          <h2 className="mt-0.5 font-display text-2xl font-semibold text-[#2B1428]">
            {user.role === 'admin' ? 'Institution Examination Overview' : 'Faculty Assessment Overview'}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('exams')}
            className="rounded-lg bg-[#C2410C] px-4 py-2 text-sm font-medium text-white hover:bg-[#9A3412] transition-colors whitespace-nowrap cursor-pointer"
          >
            Create Examination
          </button>
          <button
            type="button"
            onClick={() => onNavigate('evaluation')}
            className="rounded-lg border border-[#D2C4B4] bg-white px-4 py-2 text-sm font-medium text-[#2B1428] hover:bg-[#F3ECE2] transition-colors whitespace-nowrap cursor-pointer"
          >
            Review Grading ({data.pendingGrading})
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <StatTile label="Total Students" value={data.totalStudents} detail="Active enrollments" />
        <StatTile label="Total Teachers" value={data.totalTeachers} detail="Assigned faculty" />
        <StatTile label="Total Exams" value={data.totalExams} detail={`${data.activeExams} active now`} />
        <StatTile label="Upcoming Exams" value={data.upcomingExams} detail="Scheduled ahead" />
        <StatTile label="Completed Exams" value={data.completedExams} detail="Past end window" />
        <StatTile
          label="Avg Performance"
          value={`${data.averagePerformance}%`}
          detail={`Pass rate ${data.passRate}%`}
          accent
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Subject Performance Chart */}
        <section className="rounded-xl border border-[#E6DCD0] bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#2B1428]">
                Subject-wise Performance
              </h3>
              <p className="text-xs text-[#635160]">Average score percentage vs. pass percentage across graded attempts</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-semibold text-[#C2410C] hover:underline whitespace-nowrap cursor-pointer"
            >
              Full reports
            </button>
          </div>
          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.subjectBreakdown} margin={{top: 8, right: 8, left: -18, bottom: 0}}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6DCD0" vertical={false} />
                <XAxis
                  dataKey="subjectCode"
                  tick={{fill: '#635160', fontSize: 12}}
                  axisLine={{stroke: '#E6DCD0'}}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{fill: '#635160', fontSize: 12}}
                  axisLine={false}
                  tickLine={false}
                  unit="%"
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E6DCD0',
                    fontSize: '12px',
                    backgroundColor: '#FFFFFF',
                  }}
                />
                <Bar dataKey="averagePercentage" name="Average %" fill="#3B1D36" radius={[4, 4, 0, 0]} />
                <Bar dataKey="passRate" name="Pass Rate %" fill="#EA580C" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Upcoming & Active Examinations */}
        <section className="rounded-xl border border-[#E6DCD0] bg-white p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-4">
            <h3 className="font-display text-lg font-semibold text-[#2B1428]">
              Upcoming & Active Exams
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('schedule')}
              className="text-xs font-semibold text-[#C2410C] hover:underline whitespace-nowrap cursor-pointer"
            >
              Calendar
            </button>
          </div>

          <div className="mt-4 divide-y divide-[#E6DCD0]">
            {data.upcomingList.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#635160]">No scheduled exams right now.</p>
            ) : (
              data.upcomingList.map((exam) => {
                const now = Date.now();
                const isLive = new Date(exam.startDate).getTime() <= now && now <= new Date(exam.endDate).getTime();
                return (
                  <div key={exam.id} className="py-3.5 first:pt-1">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold text-[#2B1428] leading-snug">{exam.title}</p>
                      <span
                        className={`shrink-0 text-xs font-semibold whitespace-nowrap ${
                          isLive ? 'text-[#15803D]' : 'text-[#B45309]'
                        }`}
                      >
                        {isLive ? 'Active' : 'Upcoming'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#635160] tabular-nums">
                      {subjectMap.get(exam.subjectId) || 'General'} · {exam.durationMinutes} min · {exam.totalMarks} marks
                    </p>
                    <p className="mt-0.5 text-xs text-[#635160] tabular-nums">
                      Opens {formatDateTime(exam.startDate)}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Recent System Activity */}
      <section className="rounded-xl border border-[#E6DCD0] bg-white p-6">
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-display text-lg font-semibold text-[#2B1428]">Recent System Activity</h3>
          <span className="text-xs text-[#635160] tabular-nums">{data.totalQuestions} items in question bank</span>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E6DCD0] text-xs font-medium text-[#635160]">
                <th className="py-2.5 pr-4">Actor</th>
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5 pr-4">Activity</th>
                <th className="py-2.5 pr-4">Target</th>
                <th className="py-2.5 text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3ECE2]">
              {data.recentActivity.map((item) => (
                <tr key={item.id} className="hover:bg-[#FDFBF8]">
                  <td className="py-3 pr-4 font-medium text-[#2B1428]">{item.actorName}</td>
                  <td className="py-3 pr-4 text-xs capitalize text-[#635160]">{item.actorRole}</td>
                  <td className="py-3 pr-4 text-[#3E2C3B]">{item.action}</td>
                  <td className="py-3 pr-4 text-[#635160]">{item.target}</td>
                  <td className="py-3 text-right font-mono text-xs text-[#635160] tabular-nums whitespace-nowrap">
                    {formatDateTime(item.timestamp)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

