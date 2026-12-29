import { Loader2 } from "lucide-react";

interface LoadingSpinnerProps {
  label?: string;
  className?: string;
}

export function LoadingSpinner({
  label = "Loading...",
  className = "py-12",
}: LoadingSpinnerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3 text-slate-500 ${className}`}
    >
      <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
