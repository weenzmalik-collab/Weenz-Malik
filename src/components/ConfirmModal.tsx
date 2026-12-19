import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Hapus',
  cancelLabel = 'Batal',
  danger = true,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-[#171717] border border-[#332C1E] p-6 animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${
            danger
              ? 'bg-[#D96B6B]/15 text-[#D96B6B]'
              : 'bg-[#D4AF37]/15 text-[#D4AF37]'
          }`}
        >
          <AlertTriangle className="h-5 w-5" />
        </div>
        <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-[#FFFFFF]">
          {title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#A9A59B]">
          {description}
        </p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[46px] rounded-xl bg-[#222222] border border-[#332C1E] px-4 text-sm font-semibold text-[#F5F5F0] hover:border-[#D4AF37]/40 transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[46px] rounded-xl px-4 text-sm font-bold transition-colors ${
              danger
                ? 'bg-[#D96B6B] text-[#0D0D0D] hover:bg-[#e18080]'
                : 'bg-[#D4AF37] text-[#0D0D0D] hover:bg-[#E0C15A]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
