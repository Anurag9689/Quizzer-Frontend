import { cn } from "@/lib/utils";

const variants = {
  default: "bg-slate-100 text-slate-700 border-slate-200",
  draft: "bg-slate-100 text-slate-600 border-slate-300",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  paused: "bg-orange-50 text-orange-700 border-orange-200",
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  completed: "bg-indigo-50 text-indigo-700 border-indigo-200",
  danger: "bg-red-50 text-red-700 border-red-200",
  teacher: "bg-violet-50 text-violet-700 border-violet-200",
  student: "bg-sky-50 text-sky-700 border-sky-200",
  admin: "bg-rose-50 text-rose-700 border-rose-200",
};

export function Badge({ variant = "default", className, children }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize",
        variants[variant] || variants.default,
        className
      )}
    >
      {children}
    </span>
  );
}

export default Badge;
