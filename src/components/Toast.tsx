import React, { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export const Toast: React.FC<ToastProps> = ({ toast, onDismiss }) => {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, 3200);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const styles =
    toast.type === 'success'
      ? 'border-[#D4AF37]/60 bg-[#171717] text-[#F5F5F0]'
      : toast.type === 'error'
        ? 'border-[#D96B6B]/70 bg-[#171717] text-[#F5F5F0]'
        : 'border-[#332C1E] bg-[#171717] text-[#F5F5F0]';

  const Icon =
    toast.type === 'success'
      ? CheckCircle2
      : toast.type === 'error'
        ? AlertCircle
        : Info;

  const iconColor =
    toast.type === 'success'
      ? 'text-[#D4AF37]'
      : toast.type === 'error'
        ? 'text-[#D96B6B]'
        : 'text-[#E0C15A]';

  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-4">
      <div
        role="status"
        className={`pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-xl border px-4 py-3 shadow-2xl shadow-black/60 animate-sheet-up ${styles}`}
      >
        <Icon className={`h-5 w-5 shrink-0 ${iconColor}`} />
        <p className="flex-1 text-sm font-medium leading-snug">{toast.text}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup notifikasi"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#A9A59B] hover:text-[#F5F5F0]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
