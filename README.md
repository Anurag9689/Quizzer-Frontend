# Quizzer Frontend

React + Vite frontend for **Quizzer**, a real-time quiz & assessment platform featuring isolated per-tab authentication sessions, a Google-Docs-style rich question builder with LaTeX and universal media, live pause/resume lockouts, teacher-controlled post-quiz review, and a hierarchical Admin Command Center.

- **Companion Backend:** `Quizzer-Backend` (Go REST API + Gorilla WebSocket server)

## Features

- **Per-Tab Session Isolation:** Auth JWTs are stored in `sessionStorage` so you can simultaneously test Admin, Teacher, and multiple Student accounts in separate tabs of the same browser.
- **Google-Docs-Style Rich Question Studio (`/teacher/create-quiz`):**
  - Powered by **TipTap v2**, **KaTeX**, **Lowlight**, and **DOMPurify**: headings, rich typography (bold, italic, underline, strikethrough, sub/superscript, colors, highlights), alignment, lists, blockquotes, syntax-highlighted code blocks, tables, inline/display LaTeX equations with live preview, rich options, and solution explanations.
  - **Universal Media Support:** Drag-and-drop, clipboard paste, or toolbar upload/URL embed for **Images**, **SVGs**, **Videos (MP4/WebM & YouTube/Vimeo embeds)**, **Audio (with optional playback count limits)**, and **PDFs** with inline viewer and image zoom lightbox.
  - Live **Preview Questions** modal before publishing.
- **Live Hosting, Pause/Resume & Student Lockout (`/teacher/quiz/:id/host`, `/student/quiz/:channelCode`):**
  - Real-time lobby via native WebSockets (`/ws`), QR invite (`qrcode.react`), participant kick controls, live progress feed, **Pause Quiz / Resume Quiz** with instant student screen lockout + frozen countdown, and final leaderboard reveal.
- **Teacher-Controlled Post-Quiz Student Review (`/quiz/:id/results`):**
  - Live visibility toggles (`allow_student_review`, `show_correct_answers`, `show_explanations`, `show_leaderboard`), ranked Recharts analytics, CSV export, student answer inspection, and filterable question-by-question breakdown (`All / Correct / Incorrect / Unanswered`).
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
