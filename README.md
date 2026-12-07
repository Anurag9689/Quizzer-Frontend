# Quizzer Frontend

React + Vite frontend for **Quizzer**, a real-time quiz & assessment platform featuring isolated per-tab authentication sessions, a Google-Docs-style rich question builder with LaTeX and universal media, drafts & reusable question bank, configurable pacing & exam integrity controls, live pause/resume & timer extensions, deep item analysis, and a hierarchical Admin Command Center.

- **Companion Backend:** `Quizzer-Backend` (Go REST API + Gorilla WebSocket server)

## Features

- **Per-Tab Session Isolation:** Auth JWTs are stored in `sessionStorage` so you can simultaneously test Admin, Teacher, and multiple Student accounts in separate tabs of the same browser.
- **Google-Docs-Style Rich Question Studio (`/teacher/create-quiz`, `/teacher/quiz/:id/edit`):**
  - Powered by **TipTap v2**, **KaTeX**, **Lowlight**, and **DOMPurify**: headings, rich typography, alignment, lists, blockquotes, syntax-highlighted code blocks, tables, inline/display LaTeX equations, rich options, and solution explanations.
  - **5 Question Types & Flexible Scoring:** `mcq`, `msq` (with optional `partial_credit`), `true_false`, `numeric` (`±tolerance`), `short_answer` (`case_sensitive` / `use_regex`), and per-question `negative_points`.
  - **Drafts, Clone & Reusable Question Bank:** Save drafts or publish live rooms, clone existing quizzes, organize by Course/Tags/Schedule/Passcode, bulk import/export JSON or CSV templates, and reuse questions from the library.
  - **Universal Media Support:** Drag-and-drop, clipboard paste, or toolbar upload/URL embed for **Images**, **SVGs**, **Videos**, **Audio**, and **PDFs** with inline viewer and image zoom lightbox.
- **Live Hosting, Exam Integrity & Student UX (`/teacher/quiz/:id/host`, `/student/quiz/:channelCode`):**
  - Real-time lobby via native WebSockets (`/ws`) with bounded auto-reconnect and `saved_answers` recovery, QR invite, room passcode verification on `/student/join`, `+1m`/`+5m` timer extensions, Host-Paced Prev/Next slide control, live Broadcast Announcements, Student × Question completion matrix, **Pause/Resume Quiz**, and **Submit Quiz Early** modal.
  - Student anti-cheat & navigation upgrades: deterministic per-student question/option shuffling, tab-switch telemetry alerts, optional copy/cut lockout, **Flag for Review**, and `ArrowLeft`/`ArrowRight` shortcuts.
- **Deep Item Analysis, Review & Print Reports (`/quiz/:id/results`):**
  - Live visibility toggles (`allow_student_review`, `show_correct_answers`, `show_explanations`, `show_leaderboard`), ranked Recharts analytics, **Item Analysis** (`difficulty_index`, average response time, option distribution), tab-alert summary & CSV export column, and print-friendly PDF report layout (`@media print`).
- **Hierarchical Admin Command Center (`/admin/*`):**
  - Collapsible sidebar navigation across **Overview** (`/admin/overview`), **Live Rooms** (`/admin/live` with remote Co-Host / Pause / Resume / Force-End), **People & Role Inspector** (`/admin/people`), **All Quizzes** (`/admin/quizzes`), **Results** (`/admin/results`), **Media Library** (`/admin/media`), and **Audit Logs** (`/admin/audit`), plus direct shortcuts to create or join quizzes as any role.

## Tech Stack

- **Core:** React 18, Vite 6, React Router 6
- **Rich Editor & Media:** `@tiptap/react` + StarterKit/Table/CodeBlockLowlight, `lowlight`, `katex`, `dompurify`
- **Styling & UI:** Tailwind CSS, Lucide React icons, Sonner toast notifications
- **HTTP, Charts & QR:** Axios, Recharts, `qrcode.react`

## Getting Started

```bash
npm install
cp .env.example .env.development
npm run dev
```

### Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite development server |
| `npm run build` | Build production bundle into `dist/` |
| `npm run lint` | Run ESLint across all source files |
| `npm run preview` | Preview the built production bundle locally |

## Deploying to Vercel

This repository includes [vercel.json](vercel.json) with React Router SPA rewrites (`/(.*) -> /index.html`).

1. Import the repository in **Vercel** (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
2. Set the configurable environment variables under **Project Settings -> Environment Variables**:
   - `VITE_API_URL` = `https://api.yourdomain.com` (required)
   - `VITE_WEBSOCKET_URL` = `wss://api.yourdomain.com` (optional; automatically derived from `VITE_API_URL` if omitted)
3. Redeploy whenever you change Vite `VITE_*` variables (they are embedded at build time).
