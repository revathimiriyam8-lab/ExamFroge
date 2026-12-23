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
