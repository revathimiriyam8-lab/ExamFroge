import {ArrowRight, ShieldCheck} from 'lucide-react';
import type {InstitutionSettings} from '../types';

interface LandingPageProps {
  settings: InstitutionSettings | null;
  onOpenAuth: (mode: 'login' | 'register') => void;
}

const HERO_IMG = '/src/assets/images/hero_examforge_hall_1797833788884.jpg';
const WORKSPACE_IMG = '/src/assets/images/feature_exam_workspace_1797833786437.jpg';
const CAMPUS_IMG = '/src/assets/images/feature_campus_lounge_1797833789637.jpg';

export function LandingPage({settings, onOpenAuth}: LandingPageProps) {
  const year = settings?.academicYear || '2026–2027';

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#1F131D]">
      {/* Strict 3-zone top bar contract */}
      <header className="sticky top-0 z-30 border-b border-[#E6DCD0] bg-[#FAF6F0]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-display text-xl font-bold tracking-tight text-[#2B1428] whitespace-nowrap shrink-0"
          >
            ExamForge
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#3E2C3B]">
            <a href="#capabilities" className="hover:text-[#C2410C] transition-colors whitespace-nowrap shrink-0">
              Capabilities
            </a>
            <a href="#workflow" className="hover:text-[#C2410C] transition-colors whitespace-nowrap shrink-0">
              Workflow
            </a>
            <a href="#roles" className="hover:text-[#C2410C] transition-colors whitespace-nowrap shrink-0">
              Workspaces
            </a>
            <a href="#integrity" className="hover:text-[#C2410C] transition-colors whitespace-nowrap shrink-0">
              Integrity
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="rounded-lg bg-[#2B1428] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#3B1D36] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="mx-auto max-w-[1240px] px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-medium text-[#C2410C]">
                Academic Session {year} · Schools, Colleges & Educators
              </p>
              <h1
                className="mt-4 font-display font-semibold tracking-tight text-[#2B1428]"
                style={{fontSize: 'clamp(2.35rem, 4.2vw, 3.85rem)', lineHeight: 1.06, textWrap: 'balance'}}
              >
