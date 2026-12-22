import React, {useState} from 'react';
import {ArrowLeft} from 'lucide-react';
import {apiRequest, setAuthToken} from '../api';
import type {AcademicClass, AuthResponse, UserPublic} from '../types';
import {FeedbackBanner} from './ui';

interface AuthViewProps {
  initialMode: 'login' | 'register';
  classes: AcademicClass[];
  allowSelfRegistration: boolean;
  onAuthenticated: (user: UserPublic) => void;
  onBack: () => void;
}

const DEMO_ACCOUNTS = [
  {roleLabel: 'Administrator', name: 'Dr. Margaret Vance', email: 'admin@examforge.edu', pass: 'Admin@123'},
  {roleLabel: 'Teacher', name: 'Prof. Julian Mercer', email: 'teacher@examforge.edu', pass: 'Teacher@123'},
  {roleLabel: 'Student', name: 'Aarav Sharma', email: 'student@examforge.edu', pass: 'Student@123'},
];

export function AuthView({
  initialMode,
  classes,
  allowSelfRegistration,
  onAuthenticated,
  onBack,
}: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [classId, setClassId] = useState(classes[0]?.id || 'cls_se_a');
  const [course, setCourse] = useState('B.Sc Computer Science');
  const [department, setDepartment] = useState('Computing & Sciences');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload =
        mode === 'login'
          ? {email, password}
          : {name, email, password, role, classId, course, department};
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const data = await apiRequest<AuthResponse>(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setAuthToken(data.token);
      onAuthenticated(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoSignIn(demoEmail: string, demoPassword: string) {
    setError('');
    setEmail(demoEmail);
    setPassword(demoPassword);
    setMode('login');
    setLoading(true);
    try {
      const data = await apiRequest<AuthResponse>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({email: demoEmail, password: demoPassword}),
      });
      setAuthToken(data.token);
      onAuthenticated(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col">
      <header className="border-b border-[#E6DCD0] bg-[#FAF6F0] px-6 py-4">
        <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#3E2C3B] hover:text-[#C2410C] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to ExamForge
          </button>
          <span className="font-display text-lg font-bold text-[#2B1428]">ExamForge</span>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-[1160px] flex-1 grid-cols-1 gap-10 px-6 py-12 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-6">
          <p className="text-sm font-medium text-[#C2410C]">Examination Portal Access</p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-[#2B1428]">
            {mode === 'login' ? 'Sign in to your workspace.' : 'Create an academic account.'}
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-[#635160]">
            Use the quick-access demo accounts below to explore Administrator, Teacher, and Student workspaces backed by
            real server-side sessions and local JSON files.
          </p>

          <div className="mt-8 space-y-3">
            <p className="text-xs font-semibold text-[#3E2C3B]">Demonstration Accounts</p>
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={loading}
                onClick={() => handleDemoSignIn(acc.email, acc.pass)}
                className="flex w-full items-center justify-between rounded-xl border border-[#E6DCD0] bg-white px-4 py-3.5 text-left transition-colors hover:border-[#C2410C] hover:bg-[#FFF7ED] cursor-pointer disabled:opacity-60"
              >
                <div>
                  <p className="text-sm font-semibold text-[#2B1428]">
                    {acc.roleLabel} · {acc.name}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-[#635160]">
                    {acc.email} · {acc.pass}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#C2410C] whitespace-nowrap">Sign in</span>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-[#E6DCD0] bg-white p-7 sm:p-8">
            <div className="mb-6 flex items-center gap-1 rounded-lg bg-[#F3ECE2] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`flex-1 rounded-md py-2 text-sm font-medium transition-colors cursor-pointer ${
                  mode === 'login' ? 'bg-white text-[#2B1428] shadow-xs' : 'text-[#635160] hover:text-[#2B1428]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                disabled={!allowSelfRegistration}
                className={`flex-1 rounded-md py-2 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                  mode === 'register' ? 'bg-white text-[#2B1428] shadow-xs' : 'text-[#635160] hover:text-[#2B1428]'
                }`}
              >
                Register
              </button>
            </div>

            {error && (
              <div className="mb-5">
                <FeedbackBanner kind="error" message={error} onDismiss={() => setError('')} />
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Full Name</label>
                    <input
                      type="text"
                      required
                      className="exam-input"
                      placeholder="e.g. Jordan Patel"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Account Role</label>
                    <select
                      className="exam-input"
                      value={role}
                      onChange={(e) => setRole(e.target.value as 'student' | 'teacher')}
                    >
                      <option value="student">Student</option>
                      <option value="teacher">Teacher / Educator</option>
                    </select>
                  </div>
                  {role === 'student' ? (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Class Cohort</label>
                        <select
                          className="exam-input"
                          value={classId}
                          onChange={(e) => setClassId(e.target.value)}
                        >
                          {classes.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Course / Program</label>
                        <input
                          type="text"
                          className="exam-input"
                          value={course}
                          onChange={(e) => setCourse(e.target.value)}
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Department</label>
                      <input
                        type="text"
                        className="exam-input"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                      />
                    </div>
                  )}
                </>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Email Address</label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  className="exam-input"
                  placeholder="name@examforge.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#3E2C3B]">Password</label>
                <input
                  type="password"
                  required
                  minLength={mode === 'register' ? 6 : 1}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className="exam-input"
                  placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#C2410C] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#9A3412] disabled:opacity-60 cursor-pointer"
              >
                {loading
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign In'
                    : 'Create Account'}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}

