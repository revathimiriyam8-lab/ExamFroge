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
              <p className="mt-1 text-sm text-[#635160]">External API keys or hosted databases required to operate</p>
            </div>
          </div>
        </section>

        {/* Capabilities Bento */}
        <section id="capabilities" className="border-t border-[#E6DCD0] bg-white py-16 lg:py-20">
          <div className="mx-auto max-w-[1240px] px-6">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#C2410C]">Core Capabilities</p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#2B1428] sm:text-4xl">
                Everything academic teams need to conduct fair assessments.
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="overflow-hidden rounded-2xl border border-[#E6DCD0] bg-[#FAF6F0] lg:col-span-7 flex flex-col">
                <div className="h-56 w-full overflow-hidden bg-[#3B1D36]">
                  <img
                    src={WORKSPACE_IMG}
                    alt="Minimalist educator desk with dark plum notebook and orange bookmark ribbon"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-7">
                  <h3 className="font-display text-2xl font-semibold text-[#2B1428]">
                    01. Question Bank & Exam Builder
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#635160]">
                    Organize questions by subject, topic, type, and difficulty level. Assemble examinations with
                    automatic total-mark calculation, shuffled question order, class or individual assignment, and a
                    full pre-publication preview.
                  </p>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-6 lg:col-span-5">
                <div className="rounded-2xl border border-[#E6DCD0] bg-[#2B1428] p-7 text-white">
                  <h3 className="font-display text-xl font-semibold">02. Timed Examination Portal</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#E2D5DF]">
                    Candidates work inside a focused navigator with continuous server autosave, live deadline
                    countdowns, submission confirmation, and automatic submission when time expires.
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E6DCD0] bg-[#FAF6F0] p-7">
                  <h3 className="font-display text-xl font-semibold text-[#2B1428]">
                    03. Hybrid Evaluation & Analytics
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#635160]">
                    Multiple-choice, true/false, and fill-in-the-blank items score automatically on submit. Teachers
                    review written responses with per-question marks and feedback before publishing rankings and CSV or
                    JSON reports.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Workflow */}
        <section id="workflow" className="border-t border-[#E6DCD0] bg-[#FAF6F0] py-16 lg:py-20">
          <div className="mx-auto max-w-[1240px] px-6">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#C2410C]">Assessment Lifecycle</p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#2B1428]">
                Four structured stages from paper creation to institutional reports.
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-8 border-t border-[#E6DCD0] pt-8 md:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  step: '01. Author',
                  text: 'Build reusable question items tagged with subject, topic, difficulty, marks, and answer keys.',
                },
                {
                  step: '02. Schedule',
                  text: 'Configure opening and closing windows, duration limits, passing marks, and eligible cohorts.',
                },
                {
                  step: '03. Deliver',
                  text: 'Server-managed exam sessions strip answer keys, track time, save answers, and auto-lock submissions.',
                },
                {
                  step: '04. Analyze',
                  text: 'Review subject averages, class pass percentages, student rankings, and difficulty accuracy rates.',
                },
              ].map((item) => (
                <div key={item.step}>
                  <p className="font-display text-xl font-semibold text-[#2B1428]">{item.step}</p>
                  <p className="mt-2 text-sm leading-relaxed text-[#635160]">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Workspaces & Institutional Section */}
        <section id="roles" className="border-t border-[#E6DCD0] bg-white py-16 lg:py-20">
          <div className="mx-auto max-w-[1240px] px-6">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
              <div className="lg:col-span-5">
                <div className="h-full min-h-[300px] overflow-hidden rounded-2xl border border-[#E6DCD0] bg-[#3B1D36]">
                  <img
                    src={CAMPUS_IMG}
                    alt="Warm faculty study gallery with plum upholstered chairs and cream arches"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
              <div className="flex flex-col justify-center lg:col-span-7">
                <p className="text-sm font-medium text-[#C2410C]">Role-Based Workspaces</p>
                <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#2B1428]">
                  Focused interfaces for every stakeholder.
                </h2>

                <div className="mt-6 divide-y divide-[#E6DCD0] border-t border-b border-[#E6DCD0]">
                  <div className="py-4">
                    <h3 className="font-semibold text-[#2B1428]">Administrator Workspace</h3>
                    <p className="mt-1 text-sm text-[#635160]">
                      Manage students, faculty assignments, academic classes, subjects, institution policies, user
                      access states, full analytics, and JSON backup/restore snapshots.
                    </p>
                  </div>
                  <div className="py-4">
                    <h3 className="font-semibold text-[#2B1428]">Teacher Workspace</h3>
                    <p className="mt-1 text-sm text-[#635160]">
                      Curate the question bank, assemble and schedule exams, review student histories, grade subjective
                      answers with written feedback, and publish results.
                    </p>
                  </div>
                  <div className="py-4">
                    <h3 className="font-semibold text-[#2B1428]">Student Examination Portal</h3>
                    <p className="mt-1 text-sm text-[#635160]">
                      View upcoming and active exams, launch timed sessions with live autosave and question navigation,
                      and inspect published results with graded explanations.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Integrity Notice */}
        <section id="integrity" className="border-t border-[#E6DCD0] bg-[#FAF6F0] py-14">
          <div className="mx-auto max-w-[1240px] px-6">
            <div className="rounded-2xl border border-[#E6DCD0] bg-white p-7 sm:p-8 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="flex gap-4 max-w-3xl">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FFF7ED] text-[#C2410C]">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#2B1428]">
                    Important Academic Integrity Disclosure
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#635160]">
                    ExamForge manages attempt windows, strips answer keys before delivery, validates submissions on the
                    server, and enforces salted password hashing with role checks. However, without a trusted hosted
                    production backend, locked-down browser environment, and external proctoring infrastructure, this
                    platform cannot guarantee secure high-stakes examination conditions.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="shrink-0 rounded-lg bg-[#2B1428] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#3B1D36] transition-colors whitespace-nowrap cursor-pointer"
              >
                Open ExamForge
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E6DCD0] bg-[#2B1428] text-[#E2D5DF]">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-4 px-6 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-lg font-semibold text-white">ExamForge</p>
            <p className="text-xs text-[#E2D5DF]/80">
              {settings?.institutionName || 'Examination Management System'} · {year}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#E2D5DF]/85">
            <a href="#capabilities" className="hover:text-white transition-colors">Capabilities</a>
            <a href="#workflow" className="hover:text-white transition-colors">Workflow</a>
            <a href="#roles" className="hover:text-white transition-colors">Workspaces</a>
            <button type="button" onClick={() => onOpenAuth('login')} className="hover:text-white transition-colors cursor-pointer">
              Sign In
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

