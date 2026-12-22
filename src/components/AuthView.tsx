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
