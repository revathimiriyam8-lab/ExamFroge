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
                Run every examination from authoring to final ranking.
              </h1>
              <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-[#635160]">
                ExamForge unifies question banking, paper construction, scheduling, timed server-managed exam delivery,
                automatic objective evaluation, subjective faculty grading, and exportable performance reports inside
                one structured workspace.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#C2410C] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#9A3412] whitespace-nowrap cursor-pointer"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="text-sm font-semibold text-[#2B1428] underline decoration-[#C2410C]/60 underline-offset-4 transition-colors hover:text-[#C2410C] whitespace-nowrap cursor-pointer"
                >
                  Sign In to Demo Workspaces
                </button>
              </div>
              <p className="mt-8 text-xs text-[#635160]">
                Local JSON persistence · Role-based access · Auto & manual evaluation · CSV and JSON exports
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[300px] overflow-hidden rounded-2xl border border-[#E6DCD0] bg-[#2B1428]">
                <img
                  src={HERO_IMG}
                  alt="Contemporary university examination hall lit with warm afternoon sunlight"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1D0D1B]/75 via-[#1D0D1B]/15 to-transparent" />
                <div className="absolute right-6 bottom-6 left-6 text-white">
                  <p className="font-mono text-xs text-[#FFEDD5] tabular-nums">
                    Admin · Teacher · Student Workspaces
                  </p>
                  <p className="mt-1 font-display text-xl font-semibold">
                    Built for clear oversight across every department.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width 4-column summary strip below the hero split */}
          <div className="mt-12 grid grid-cols-2 gap-4 border-t border-[#E6DCD0] pt-8 lg:grid-cols-4">
            <div>
              <p className="font-mono text-2xl font-semibold text-[#2B1428] tabular-nums">5</p>
              <p className="mt-1 text-sm text-[#635160]">Question formats including MCQ, fill-in-blank, and essays</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-[#2B1428] tabular-nums">3</p>
              <p className="mt-1 text-sm text-[#635160]">Dedicated role-protected dashboards for staff and candidates</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-[#2B1428] tabular-nums">100%</p>
              <p className="mt-1 text-sm text-[#635160]">Server-side objective scoring with manual rubric overrides</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-[#2B1428] tabular-nums">0</p>
