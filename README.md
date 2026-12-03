# Quizzer Frontend

React + Vite frontend for **Quizzer**, a real-time online quiz platform supporting **Admin**, **Teacher**, and **Student** roles.

- **Companion Backend:** [Quizzer-Backend](https://github.com/Anurag9689/Quizzer-Backend) (Go HTTP API + WebSocket server)

> **Project status:** Work in Progress. The landing page, layout shell, `AuthContext`, Axios interceptors, and API service definitions (`authAPI`, `adminAPI`, `teacherAPI`, `studentAPI`) are scaffolded; authentication pages, role dashboards, and real-time quiz participation views are planned next.

## Tech Stack

- **Core:** React 18, Vite 6, React Router 6
- **Styling & UI:** Tailwind CSS, Radix UI / shadcn UI (`components.json`), Lucide React, Sonner
- **Data & Forms:** Axios, TanStack React Query, React Hook Form, Zod
- **Realtime:** `socket.io-client`

## Repository Layout

```text
quizzer/
├── .env.example            # Frontend API & WebSocket URL template
├── .gitignore
├── README.md
├── components.json         # shadcn/ui configuration
├── eslint.config.js
├── index.html
├── jsconfig.json           # `@/*` -> `src/*` path alias
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── vite.config.js
├── public/
└── src/
    ├── App.jsx             # Router & AuthProvider shell
    ├── main.jsx
    ├── assets/             # Fonts, branding logo, flow diagram, SVGs
    ├── components/         # Layout (Header, Footer) and UI primitives (Button)
    ├── contexts/           # AuthContext (session, login, register, reset helpers)
    ├── hooks/              # Toast hook (use-toast)
    ├── lib/                # Axios instance & Tailwind class helper (cn)
    ├── pages/              # Landing page (Home.jsx)
    ├── services/           # REST API wrappers (authAPI, adminAPI, teacherAPI, studentAPI)
    └── utils/              # API error formatting & logging (handleApiError)
```

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- A running [Quizzer-Backend](https://github.com/Anurag9689/Quizzer-Backend) server (default port `8080`)

### Setup

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment variables:**

   ```bash
   cp .env.example .env.development
   ```

   Update `.env.development` if your backend is hosted elsewhere.

3. **Run the development server:**

   ```bash
   npm run dev
   ```

### Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite development server with HMR |
| `npm run build` | Build production bundle into `dist/` |
| `npm run lint` | Run ESLint across the project |
| `npm run preview` | Preview the production build locally |

## Environment Variables (`.env.example`)

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8080/` | Base HTTP URL for REST API calls |
| `VITE_WEBSOCKET_URL` | `ws://localhost:8080/` | Base WebSocket URL for real-time quiz sessions |

## API Client Overview (`src/services/api.js`)

- **`authAPI`:** `register`, `login`, `logout`, `verifyEmail`, `forgotPassword`, `changePassword`, `getProfile`, `getToken`
- **`adminAPI`:** CRUD wrappers for `/user/*`, `/user-detail/*`, `/quiz-event/*`, and `/event-result/*`
- **`teacherAPI`:** `/teacher/quiz-events`, `/teacher/quiz-event/create`, `/teacher/quiz-event/{quizEventId}/analytics`
- **`studentAPI`:** `/student/quiz-events`, `/student/quiz-event/join`, `/student/quiz-event/{quizEventId}/submit`, `/student/results`

## Local Development & Security Notes

- All `.env` / `.env.*` files (except `.env.example`), `node_modules`, and `dist/` are excluded from Git via `.gitignore`.
- `src/services/api.js` reads/writes the auth token in `sessionStorage`, while `src/lib/axios.js` reads from `localStorage` — consolidate token storage and complete auth routes as part of ongoing frontend/backend integration.
