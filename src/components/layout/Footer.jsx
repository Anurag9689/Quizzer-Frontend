import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white py-6">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-600 text-xs font-bold text-white">
            Q
          </div>
          <span className="font-bold text-slate-900">Quizzer</span>
          <span className="text-xs text-slate-400">
            Real-time interactive quiz platform
          </span>
        </div>

        <nav className="flex items-center gap-5 text-sm text-slate-500">
          <Link to="/" className="hover:text-indigo-600">
            Home
          </Link>
          <Link to="/student/join" className="hover:text-indigo-600">
            Join Quiz
          </Link>
          <Link to="/login" className="hover:text-indigo-600">
            Sign In
          </Link>
          <Link to="/register" className="hover:text-indigo-600">
            Register
          </Link>
        </nav>

        <p className="text-xs text-slate-400">
          © {new Date().getFullYear()} Quizzer. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
