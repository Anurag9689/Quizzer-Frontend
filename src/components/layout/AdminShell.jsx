import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Activity,
  BarChart2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FolderOpen,
  History,
  LayoutDashboard,
  PlusCircle,
  QrCode,
  Radio,
  Users,
} from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

const ADMIN_NAV = [
  { to: "/admin/overview", label: "Overview", icon: LayoutDashboard },
  { to: "/admin/live", label: "Live Rooms", icon: Radio },
  { to: "/admin/people", label: "People", icon: Users },
  { to: "/admin/quizzes", label: "All Quizzes", icon: ClipboardList },
  { to: "/admin/results", label: "Results", icon: BarChart2 },
  { to: "/admin/media", label: "Media Library", icon: FolderOpen },
  { to: "/admin/audit", label: "Audit Logs", icon: History },
];

export default function AdminShell({
  title,
  subtitle,
  actions,
  children,
}) {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Header />

      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-6 sm:px-6">
        {/* Sidebar Navigation */}
        <aside
          className={`hidden shrink-0 flex-col rounded-2xl border border-slate-200 bg-white p-3 shadow-xs transition-all md:flex ${
            collapsed ? "w-16" : "w-60"
          }`}
        >
          <div className="mb-3 flex items-center justify-between px-2">
            {!collapsed && (
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Admin Hierarchy
              </span>
            )}
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          </div>

          <nav className="flex-1 space-y-1">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const active =
                location.pathname === item.to ||
                (item.to === "/admin/overview" &&
                  location.pathname === "/admin/dashboard");
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  title={collapsed ? item.label : undefined}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span>{item.label}</span>}
                </Link>
              );
            })}
          </nav>

          {!collapsed && (
            <div className="mt-4 space-y-1 border-t border-slate-100 pt-3">
              <p className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Act As Any Role
              </p>
              <Link
                to="/teacher/create-quiz"
                className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                <PlusCircle className="h-3.5 w-3.5 text-indigo-600" />
                Create Quiz
              </Link>
              <Link
                to="/teacher/dashboard"
                className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                <Activity className="h-3.5 w-3.5 text-violet-600" />
                Teacher Studio
              </Link>
              <Link
                to="/student/join"
                className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                <QrCode className="h-3.5 w-3.5 text-sky-600" />
                Join Room (Test)
              </Link>
            </div>
          )}
        </aside>

        {/* Main Workspace */}
        <div className="min-w-0 flex-1 space-y-5">
          {/* Mobile Section Strip */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 md:hidden">
            {ADMIN_NAV.map((item) => {
              const active =
                location.pathname === item.to ||
                (item.to === "/admin/overview" &&
                  location.pathname === "/admin/dashboard");
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    active
                      ? "bg-indigo-600 text-white"
                      : "border border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
              {subtitle && (
                <p className="text-sm text-slate-500">{subtitle}</p>
              )}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </div>

          {children}
        </div>
      </div>

      <Footer />
    </div>
  );
}
