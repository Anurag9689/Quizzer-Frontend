import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function Spinner({ className, label }) {
  return (
    <div className={cn("flex items-center justify-center gap-2 text-slate-600", className)}>
      <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
      {label && <span className="text-sm font-medium">{label}</span>}
    </div>
  );
}

export default Spinner;
