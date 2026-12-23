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

  if (view === 'landing') {
    return (
      <LandingPage
        settings={settings}
        onOpenAuth={(mode) => {
          setAuthMode(mode);
          setView('auth');
        }}
      />
    );
  }

  if (view === 'auth') {
    return (
      <AuthView
        initialMode={authMode}
        classes={classes}
        allowSelfRegistration={settings?.allowSelfRegistration ?? true}
        onAuthenticated={handleAuthenticated}
        onBack={() => setView('landing')}
      />
    );
  }

  if (!user) {
    return null;
  }

  return (
    <WorkspaceShell
      user={user}
      settings={settings}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onLogout={handleLogout}
    >
      {user.role === 'student' ? (
        <StudentPortalView mode={activeTab === 'results' ? 'results' : 'portal'} />
      ) : (
        <>
          {activeTab === 'dashboard' && (
            <DashboardView user={user} subjects={subjects} onNavigate={setActiveTab} />
          )}
          {activeTab === 'students' && (
            <PeopleView mode="students" currentUser={user} classes={classes} subjects={subjects} />
          )}
          {activeTab === 'teachers' && user.role === 'admin' && (
            <PeopleView mode="teachers" currentUser={user} classes={classes} subjects={subjects} />
          )}
          {activeTab === 'questions' && <QuestionBankView subjects={subjects} />}
          {activeTab === 'exams' && (
            <ExamBuilderView mode="builder" subjects={subjects} classes={classes} user={user} />
          )}
          {activeTab === 'schedule' && (
            <ExamBuilderView mode="schedule" subjects={subjects} classes={classes} user={user} />
          )}
          {activeTab === 'evaluation' && <EvaluationView />}
          {activeTab === 'reports' && <ReportsView subjects={subjects} classes={classes} />}
          {activeTab === 'settings' && user.role === 'admin' && settings && (
            <SettingsView
              settings={settings}
              subjects={subjects}
              classes={classes}
              onMetaChanged={loadWorkspaceMeta}
            />
          )}
        </>
      )}
    </WorkspaceShell>
  );
}

