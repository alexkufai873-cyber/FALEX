import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

export const ToastContainer: React.FC<{
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-md flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl backdrop-blur-md border shadow-xl text-sm font-medium ${
            t.type === 'error'
              ? 'bg-theme-danger-bg/95 border-theme-accent/40 text-theme-text'
              : t.type === 'success'
                ? 'bg-theme-card/95 border-theme-accent2/45 text-theme-text'
                : 'bg-theme-elevated/95 border-white/15 text-theme-text'
          }`}
        >
          {t.type === 'success' && <CheckCircle2 className="w-4 h-4 text-theme-accent shrink-0" />}
          {t.type === 'error' && <AlertCircle className="w-4 h-4 text-theme-accent shrink-0" />}
          {t.type === 'info' && <Info className="w-4 h-4 text-theme-accent2 shrink-0" />}
          <span className="flex-1 leading-snug">{t.text}</span>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            aria-label="Dismiss notification"
            className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-theme-muted hover:text-theme-text"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

export const ConfirmModal: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({
  open,
  title,
  description,
  confirmLabel,
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm rounded-3xl bg-theme-card border border-white/10 p-6 shadow-2xl">
        <h3 className="font-display text-xl font-semibold text-theme-text">{title}</h3>
        <p className="mt-2 text-sm text-theme-muted leading-relaxed">{description}</p>
        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="flex-1 min-h-[46px] rounded-2xl border border-white/15 bg-white/5 text-sm font-medium text-theme-text hover:bg-white/10 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`flex-1 min-h-[46px] rounded-2xl text-sm font-semibold text-white transition-opacity disabled:opacity-60 ${
              destructive
                ? 'bg-[#D92D5C] hover:bg-[#C02450]'
                : 'bg-gradient-to-r from-theme-accent to-theme-accent2 hover:opacity-95'
            }`}
          >
            {loading ? 'Please wait...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
