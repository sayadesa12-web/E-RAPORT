import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastItem } from '../types/erapor';

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="no-print fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] sm:w-full pointer-events-none"
    >
      {toasts.map((t) => {
        const icon =
          t.type === 'warning' ? (
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
          ) : t.type === 'info' ? (
            <Info className="w-4 h-4 shrink-0 text-indigo-300 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
          );

        return (
          <div
            key={t.id}
            className="pointer-events-auto flex items-start justify-between gap-2.5 px-3.5 py-3 rounded-xl bg-slate-900 text-white border border-slate-700/80 shadow-lg text-xs font-medium transition-all"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              {icon}
              <span className="leading-relaxed">{t.message}</span>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Tutup notifikasi"
              className="text-slate-400 hover:text-white p-0.5 rounded shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
