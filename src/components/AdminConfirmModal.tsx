import React, { useEffect } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';

interface AdminConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  blockedMessage?: string | null;
  errorMessage?: string | null;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
}

export const AdminConfirmModal: React.FC<AdminConfirmModalProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Delete',
  blockedMessage = null,
  errorMessage = null,
  loading = false,
  onConfirm,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, loading, onClose]);

  if (!open) return null;

  const isBlocked = Boolean(blockedMessage);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-confirm-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E9D29A]/40 bg-gradient-to-b from-[#0D1F3A] to-[#040B16] p-6 shadow-[inset_0_1px_0_rgba(255,248,225,0.12),0_24px_80px_rgba(0,0,0,0.85)]">
        <div className="flex items-start justify-between gap-3 border-b border-[#E9D29A]/15 pb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#991B1B]/60 bg-[#6D1318]/50 text-rose-200">
              <AlertTriangle className="h-4 w-4 text-[#E9D29A]" aria-hidden="true" />
            </span>
            <h3
              id="admin-confirm-modal-title"
              className="font-display text-base sm:text-lg font-bold tracking-wide text-[#FFF4D6] truncate"
            >
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close confirmation dialog"
            className="rounded-lg p-1.5 text-[#C9D8E8] hover:bg-[#102B4C] cursor-pointer disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <p className="text-xs sm:text-sm leading-relaxed text-[#C9D8E8]/90">
            {description}
          </p>

          {(blockedMessage || errorMessage) && (
            <div
              role="alert"
              className="rounded-xl border border-[#991B1B]/70 bg-[#7F1D1D]/30 px-3.5 py-2.5 text-xs leading-relaxed text-rose-100"
            >
              {blockedMessage || errorMessage}
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-[#E9D29A]/15 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-xl border border-[#A8DDF5]/25 bg-[#071426] px-4 py-2 text-xs sm:text-sm font-medium text-[#C9D8E8] hover:border-[#E9D29A]/45 hover:text-[#F8FCFF] transition-colors cursor-pointer disabled:opacity-50"
          >
            {isBlocked ? 'Close' : 'Cancel'}
          </button>

          {!isBlocked && (
            <button
              type="button"
              onClick={() => void onConfirm()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/50 bg-[#991B1B] px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-[#B91C1C] transition-colors cursor-pointer disabled:opacity-60"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              {loading ? 'Deleting...' : confirmLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
