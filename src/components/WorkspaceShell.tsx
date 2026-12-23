import React, {useState} from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarClock,
  CheckSquare,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Users,
  X,
} from 'lucide-react';
import type {InstitutionSettings, UserPublic} from '../types';

export type WorkspaceTab =
  | 'dashboard'
  | 'students'
  | 'teachers'
  | 'questions'
  | 'exams'
  | 'schedule'
  | 'evaluation'
  | 'reports'
  | 'settings'
  | 'portal'
  | 'results';

interface NavItem {
  id: WorkspaceTab;
  label: string;
  icon: React.ComponentType<{className?: string}>;
}

const ADMIN_NAV: NavItem[] = [
  {id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard},
  {id: 'students', label: 'Students', icon: Users},
  {id: 'teachers', label: 'Teachers', icon: GraduationCap},
  {id: 'questions', label: 'Question Bank', icon: BookOpen},
  {id: 'exams', label: 'Exam Builder', icon: ClipboardList},
  {id: 'schedule', label: 'Schedule', icon: CalendarClock},
  {id: 'evaluation', label: 'Evaluation', icon: CheckSquare},
  {id: 'reports', label: 'Reports', icon: BarChart3},
  {id: 'settings', label: 'Settings', icon: Settings},
];

const TEACHER_NAV: NavItem[] = [
  {id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard},
  {id: 'questions', label: 'Question Bank', icon: BookOpen},
  {id: 'exams', label: 'Exam Builder', icon: ClipboardList},
  {id: 'schedule', label: 'Schedule', icon: CalendarClock},
  {id: 'evaluation', label: 'Evaluation', icon: CheckSquare},
  {id: 'students', label: 'Students', icon: Users},
  {id: 'reports', label: 'Reports', icon: BarChart3},
];

const STUDENT_NAV: NavItem[] = [
  {id: 'portal', label: 'My Examinations', icon: ClipboardList},
  {id: 'results', label: 'Results & History', icon: BarChart3},
];

interface WorkspaceShellProps {
  user: UserPublic;
  settings: InstitutionSettings | null;
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export function WorkspaceShell({
  user,
  settings,
  activeTab,
  onSelectTab,
  onLogout,
  children,
}: WorkspaceShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems =
    user.role === 'admin' ? ADMIN_NAV : user.role === 'teacher' ? TEACHER_NAV : STUDENT_NAV;
  const activeLabel = navItems.find((n) => n.id === activeTab)?.label || 'Workspace';
  const roleLabel =
    user.role === 'admin' ? 'Administrator' : user.role === 'teacher' ? 'Teacher' : 'Student';

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#2B1428] text-white">
      <div className="flex items-center justify-between border-b border-[#4D2847] px-5 py-5">
        <span className="font-display text-xl font-bold tracking-tight text-white">ExamForge</span>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-[#E2D5DF] hover:bg-[#3B1D36] lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                setMobileOpen(false);
              }}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#C2410C] text-white'
                  : 'text-[#E2D5DF] hover:bg-[#3B1D36] hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-[#4D2847] p-4">
        <div className="mb-3 px-1">
          <p className="truncate text-sm font-semibold text-white">{user.name}</p>
          <p className="truncate text-xs text-[#E2D5DF]/80">
            {roleLabel} · {user.studentId || user.teacherCode || 'Staff'}
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#4D2847] bg-[#3B1D36] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#4D2847] cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#FAF6F0]">
      <aside className="hidden w-64 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 shrink-0">{sidebarContent}</div>
          <div className="flex-1 bg-[#1D0D1B]/60" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[#E6DCD0] bg-white px-5 py-3.5 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-[#2B1428] hover:bg-[#F3ECE2] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-xs text-[#635160]">
                {settings?.institutionName || 'ExamForge'} · {settings?.academicYear || '2026–2027'}
              </p>
              <h1 className="truncate font-display text-lg font-semibold text-[#2B1428]">
                {activeLabel}
              </h1>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-xs text-[#635160] shrink-0">
            <span className="font-medium text-[#2B1428]">{roleLabel}</span>
            <span aria-hidden="true">/</span>
            <span className="truncate max-w-[180px]">{user.email}</span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-5 py-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

