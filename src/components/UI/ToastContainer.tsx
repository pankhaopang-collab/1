import React from 'react';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useWorkstation } from '../../context/WorkstationContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useWorkstation();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => {
        const icon =
          toast.tone === 'secondary' ? (
            <CheckCircle2 className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
          ) : toast.tone === 'tertiary' ? (
            <AlertTriangle className="w-4 h-4 text-tertiary shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          );

        const borderTone =
          toast.tone === 'secondary'
            ? 'border-secondary/40'
            : toast.tone === 'tertiary'
            ? 'border-tertiary/40'
            : 'border-primary/40';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto bg-surface-container-low/95 backdrop-blur-md border ${borderTone} rounded-xl px-4 py-3 shadow-2xl flex items-start justify-between gap-3 transition-all`}
          >
            <div className="flex items-start gap-2.5">
              {icon}
              <div className="flex flex-col gap-0.5">
                <span className="text-[12.5px] font-semibold text-on-surface">{toast.title}</span>
                {toast.description && (
                  <span className="text-[11.5px] text-on-surface-variant leading-snug">
                    {toast.description}
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-outline hover:text-on-surface p-0.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
