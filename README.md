# Quizzer Frontend

React + Vite frontend for **Quizzer**, a full-stack real-time quiz platform with dedicated experiences for **Students**, **Teachers**, and **Administrators**.

- **Companion Backend:** `Quizzer-Backend` (Go REST API + Gorilla WebSocket server)

## Features

- **Authentication & Account Management:** Registration with role selection (`student`, `teacher`, or `admin` with admin key), email OTP verification, login with automatic redirect restoration, OTP password recovery, and user profile management (`/profile`).
- **Teacher Studio & Live Hosting:**
  - Interactive **Quiz Builder** supporting Single Choice (`mcq`), Multiple Choice (`msq`), Numeric (`numeric`) questions, custom per-question points, duration configuration, and one-click sample quiz loading.
  - **Live Host Room** with shareable channel code + QR code (`qrcode.react`), real-time connected student list, live answer feed/progress counter, participant removal, synchronized countdown timer, and one-click start/end controls.
  - **Results & Analytics Dashboard** powered by `recharts` (leaderboard bar chart + per-question accuracy breakdown) and client-side CSV export.
- **Student Experience:**
  - **Student Dashboard** with quick channel-code entry, completion/average/best stats, and historical attempt leaderboards.
  - **Room Lobby & Live Quiz Player** via native WebSockets (`/ws`) featuring automatic state recovery on refresh, synchronized countdown clock, question navigator pills, instant `answer_ack` save indicators, debounced numeric saving, and live final leaderboard reveals.
- **Admin Console:** Tabbed management across **Users**, **Quiz Events**, and **Event Results**, including search filtering, user creation/role editing, score overrides, soft-deletion, and one-click restore (`deleted_at: null`).

## Tech Stack

- **Core:** React 18, Vite 6, React Router 6
- **Styling & UI:** Tailwind CSS, Lucide React icons, Sonner toast notifications
- **HTTP, Charts & QR:** Axios, Recharts, `qrcode.react`
- **Realtime:** Native browser WebSockets connected to `Quizzer-Backend`

## Application Routes

| Route | Access | Page |
|---|---|---|
| `/` | Public | Landing & platform overview (`Home`) |
| `/login`, `/register`, `/verify`, `/forgot-password` | Public | Authentication & OTP workflows |
| `/profile` | Authenticated | Profile settings & password update |
| `/teacher/dashboard` | Teacher, Admin | Hosted quizzes overview |
| `/teacher/create-quiz` | Teacher, Admin | Interactive quiz builder |
| `/teacher/quiz/:id/host` | Teacher, Admin | Live quiz lobby, QR invite, timer & kick controls |
| `/quiz/:id/results`, `/teacher/quiz/:id/results` | Authenticated | Ranked leaderboard, charts & CSV export |
| `/student/dashboard` | Student, Teacher, Admin | Quick join & past attempt history |
| `/student/join` | Student, Teacher, Admin | Channel code / QR entry flow |
| `/student/quiz/:channelCode` | Student, Teacher, Admin | Waiting lobby, live quiz player & final score reveal |
| `/admin/dashboard` | Admin | Users, quiz events & results CRUD console |

## Repository Layout

```text
quizzer/
├── .env.example            # Frontend API & WebSocket base URL template
├── .gitignore
├── README.md
├── eslint.config.js
├── index.html
├── jsconfig.json           # `@/*` -> `src/*` path alias
├── package.json
├── tailwind.config.js
├── vite.config.js
└── src/
    ├── App.jsx             # Router, AuthProvider, and Toaster setup
    ├── main.jsx
    ├── components/         # Layout (Header, Footer, PageShell), ProtectedRoute & UI primitives
    ├── contexts/           # AuthContext (session bootstrap, login/register/profile helpers)
    ├── hooks/              # Toast wrapper hook
    ├── lib/                # Axios client, WebSocket URL builder, Tailwind helper
    ├── pages/              # Auth, Teacher, Student, Shared Results & Admin pages
    └── services/           # authAPI, quizAPI, adminAPI wrappers
```

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Running `Quizzer-Backend` server (default `http://localhost:8080`)

### Setup

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment variables:**

   ```bash
   cp .env.example .env.development
   ```

3. **Start the development server:**

   ```bash
   npm run dev
   ```

### Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite development server |
| `npm run build` | Build production bundle into `dist/` |
| `npm run lint` | Run ESLint across all source files |
| `npm run preview` | Preview the built production bundle locally |

## Environment Variables (`.env.example`)

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8080/` | Base HTTP URL for REST API calls |
| `VITE_WEBSOCKET_URL` | `ws://localhost:8080/` | Base WebSocket URL for live quiz rooms |
