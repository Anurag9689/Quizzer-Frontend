import { Link, useLocation } from "react-router-dom";
import { LogOut, PlusCircle, QrCode, Shield, User as UserIcon, LayoutDashboard } from "lucide-react";
import { getDashboardPath, useAuth } from "@/contexts/AuthContext";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";

export default function Header() {
  const { currentUser, logout } = useAuth();
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
            <span className="text-lg font-bold">Q</span>
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              Quizzer
            </span>
            <span className="ml-2 hidden rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] font-semibold text-indigo-700 sm:inline">
              Live
            </span>
          </div>
        </Link>

        {currentUser ? (
          <nav className="flex items-center gap-2 sm:gap-3">
            <Link
              to={getDashboardPath(currentUser.user_type)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                isActive(getDashboardPath(currentUser.user_type))
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </Link>

            {(currentUser.user_type === "teacher" ||
              currentUser.user_type === "admin") && (
              <Link
                to="/teacher/create-quiz"
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  isActive("/teacher/create-quiz")
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <PlusCircle className="h-4 w-4" />
                <span className="hidden md:inline">Create Quiz</span>
              </Link>
            )}

            <Link
              to="/student/join"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                isActive("/student/join")
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <QrCode className="h-4 w-4" />
              <span className="hidden md:inline">Join Quiz</span>
            </Link>

            {currentUser.user_type === "admin" && (
              <Link
                to="/admin/overview"
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  location.pathname.startsWith("/admin")
                    ? "bg-rose-50 text-rose-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Shield className="h-4 w-4" />
                <span className="hidden lg:inline">Admin</span>
              </Link>
            )}

            <div className="mx-1 h-5 w-px bg-slate-200" />

            <Link
              to="/profile"
              className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-slate-100"
              title="Profile Settings"
            >
              <UserIcon className="h-4 w-4 text-slate-600" />
              <span className="hidden max-w-[140px] truncate text-sm font-medium text-slate-700 sm:inline">
                {currentUser.user_details?.full_name || currentUser.email}
              </span>
              <Badge variant={currentUser.user_type} className="hidden md:inline-flex">
                {currentUser.user_type}
              </Badge>
            </Link>

            <Button
              variant="ghost"
              size="sm"
              onClick={logout}
              title="Sign out"
              className="text-slate-600 hover:text-red-600"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </nav>
        ) : (
          <nav className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/student/join"
              className="hidden text-sm font-medium text-slate-600 hover:text-indigo-600 sm:inline"
            >
              Join Quiz
            </Link>
            <Link to="/login">
              <Button variant="ghost" size="sm">
                Sign In
              </Button>
            </Link>
            <Link to="/register">
              <Button size="sm">Get Started</Button>
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
