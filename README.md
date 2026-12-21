# ExamForge — Examination Management System

ExamForge is an examination management platform developed using TypeScript, React, Vite, and Express. It helps educational institutions create examinations, manage students and teachers, organize question banks, schedule assessments, evaluate submissions, and analyze academic performance.

## Features

- **Administrator Dashboard:** Monitor students, teachers, examinations, and academic performance.
- **Student Management:** Create and manage student profiles and examination records.
- **Teacher Management:** Organize teacher profiles, subjects, and assignments.
- **Question Bank:** Create and categorize multiple-choice, true/false, short-answer, and long-answer questions.
- **Exam Builder:** Create examinations with instructions, duration, marks, and selected questions.
- **Exam Scheduling:** Schedule examinations and assign them to classes or students.
- **Student Examination Portal:** Attempt examinations through an interactive interface.
- **Examination Timer:** Track examination duration and support automatic submission.
- **Evaluation System:** Automatically evaluate objective questions and support teacher grading.
- **Results Management:** Calculate marks, percentages, and pass/fail status.
- **Reports and Analytics:** Analyze class performance, subject results, and examination statistics.
- **Data Export:** Export academic records and reports in JSON and CSV formats.
- **Role-Based Access:** Separate administrator, teacher, and student experiences.

## Technology Stack

- TypeScript
- React 19
- Vite
- Express
- Tailwind CSS v4
- Recharts
- Lucide React
- Zod
- JSON File Storage

## Storage

ExamForge uses local JSON files in `data/` to store user accounts, classes, subjects, questions, examinations, attempts, activity logs, sessions, and settings.

No database or external API keys are required to run the core application locally.

## Installation

**Prerequisites:** Node.js (v18+ recommended)

```bash
git clone <repository-url>
cd examforge
```

Install dependencies:

```bash
npm install --legacy-peer-deps
```

Start the development server:

```bash
npm run dev
```

Open `http://localhost:3000` (or pass a custom port with `npx tsx server.ts --port 3100`).

### Other Scripts

- `npm run build` — Build the frontend bundle with Vite
- `npm run start` — Start the server with Node.js
- `npm run lint` — Type-check with `tsc --noEmit`

## Project Structure

```text
examforge/
├── server.ts
├── server/
│   ├── config.ts
│   ├── routes/
│   │   ├── academicRoutes.ts
│   │   ├── adminRoutes.ts
│   │   ├── authRoutes.ts
│   │   └── examPortalRoutes.ts
│   └── services/
│       ├── activityService.ts
│       ├── authService.ts
│       ├── evaluationService.ts
│       ├── jsonStore.ts
│       ├── reportingService.ts
│       ├── schedulingService.ts
│       └── seedService.ts
├── src/
│   ├── App.tsx
│   ├── api.ts
│   ├── index.css
│   ├── main.tsx
│   ├── types.ts
│   ├── assets/
│   │   └── images/
│   └── components/
│       ├── AuthView.tsx
│       ├── DashboardView.tsx
│       ├── EvaluationView.tsx
│       ├── ExamBuilderView.tsx
│       ├── LandingPage.tsx
│       ├── PeopleView.tsx
│       ├── QuestionBankView.tsx
│       ├── ReportsView.tsx
│       ├── SettingsView.tsx
│       ├── StudentPortalView.tsx
│       ├── WorkspaceShell.tsx
│       └── ui.tsx
├── data/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## User Roles

- **Administrator:** Manages the institution, users, classes, subjects, settings, and examinations.
- **Teacher:** Creates questions, schedules examinations, evaluates answers, and reviews reports.
- **Student:** Attempts examinations and views published results.

## Security Note

ExamForge uses local password hashing and session-based authentication for demonstration purposes. It is not designed to guarantee secure high-stakes examinations or prevent sophisticated cheating.

## Project Goal

To demonstrate examination lifecycle management, question bank organization, assessment workflows, automated evaluation, and academic performance reporting.

