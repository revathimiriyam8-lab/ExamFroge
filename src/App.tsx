import {useCallback, useEffect, useState} from 'react';
import {apiRequest, setAuthToken} from './api';
import {AuthView} from './components/AuthView';
import {DashboardView} from './components/DashboardView';
import {EvaluationView} from './components/EvaluationView';
import {ExamBuilderView} from './components/ExamBuilderView';
import {LandingPage} from './components/LandingPage';
import {PeopleView} from './components/PeopleView';
import {QuestionBankView} from './components/QuestionBankView';
import {ReportsView} from './components/ReportsView';
import {SettingsView} from './components/SettingsView';
import {StudentPortalView} from './components/StudentPortalView';
import {WorkspaceShell, type WorkspaceTab} from './components/WorkspaceShell';
import type {AcademicClass, InstitutionSettings, Subject, UserPublic} from './types';

export default function App() {
  const [view, setView] = useState<'landing' | 'auth' | 'workspace'>('landing');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [user, setUser] = useState<UserPublic | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('dashboard');

  const [settings, setSettings] = useState<InstitutionSettings | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classes, setClasses] = useState<AcademicClass[]>([]);

  const loadPublicMeta = useCallback(async () => {
    try {
      const data = await apiRequest<{settings: InstitutionSettings; classes: AcademicClass[]}>(
        '/api/public/institution',
      );
      setSettings(data.settings);
      setClasses(data.classes);
    } catch {
      // ignore on initial transient load
    }
  }, []);

  const loadWorkspaceMeta = useCallback(async () => {
    try {
      const data = await apiRequest<{
        subjects: Subject[];
        classes: AcademicClass[];
        settings: InstitutionSettings;
      }>('/api/meta');
      setSubjects(data.subjects);
      setClasses(data.classes);
      setSettings(data.settings);
    } catch {
      // handled in child views
    }
  }, []);

  useEffect(() => {
    loadPublicMeta();
  }, [loadPublicMeta]);

  async function handleAuthenticated(authedUser: UserPublic) {
    setUser(authedUser);
    setActiveTab(authedUser.role === 'student' ? 'portal' : 'dashboard');
    setView('workspace');
    await loadWorkspaceMeta();
  }

  async function handleLogout() {
    try {
      await apiRequest('/api/auth/logout', {method: 'POST'});
    } catch {
      // session might already be expired
    }
    setAuthToken(null);
    setUser(null);
    setView('landing');
  }
