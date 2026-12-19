import React from 'react';
import { Check, X } from 'lucide-react';
import type { TransactionStatus } from '../types/trading';
import { STATUS_OPTIONS } from '../types/trading';

interface StatusPickerModalProps {
  open: boolean;
  currentStatus: TransactionStatus;
  onSelect: (status: TransactionStatus) => void;
  onClose: () => void;
}

const STATUS_DESCRIPTIONS: Record<TransactionStatus, string> = {
  Survei: 'Cek lapangan, lokasi muat, dan estimasi awal harga.',
  Negosiasi: 'Penawaran harga dengan supplier atau calon pembeli.',
  'Transaksi Aktif': 'Kesepakatan berjalan, proses muat & pengiriman.',
  Selesai: 'Transaksi tuntas dan terkunci untuk keamanan arsip.',
  Batal: 'Transaksi dibatalkan dan terkunci dari perubahan.',
};

export const StatusPickerModal: React.FC<StatusPickerModalProps> = ({
  open,
  currentStatus,
  onSelect,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[520px] rounded-t-3xl sm:rounded-2xl bg-[#171717] border border-[#332C1E] p-5 pb-safe animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#332C1E] sm:hidden" />
        <div className="flex items-center justify-between pb-3 border-b border-[#332C1E]">
          <h2 className="font-display text-xl font-bold uppercase tracking-wide text-[#FFFFFF]">
            Pilih Status Transaksi
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#A9A59B] hover:bg-[#222222]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-3 space-y-2">
          {STATUS_OPTIONS.map((status) => {
            const active = status === currentStatus;
            const isDanger = status === 'Batal';
            return (
              <button
                key={status}
                type="button"
                onClick={() => {
                  onSelect(status);
                  onClose();
                }}
                className={`flex min-h-[56px] w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors ${
                  active
                    ? isDanger
                      ? 'bg-[#D96B6B]/15 border-[#D96B6B]/60 text-[#F5F5F0]'
                      : 'bg-[#D4AF37]/14 border-[#D4AF37] text-[#F5F5F0]'
                    : 'bg-[#222222] border-[#332C1E] text-[#F5F5F0] hover:border-[#D4AF37]/50'
                }`}
              >
                <div className="pr-3">
                  <div
                    className={`text-sm font-bold ${
                      active
                        ? isDanger
                          ? 'text-[#D96B6B]'
                          : 'text-[#E0C15A]'
                        : 'text-[#F5F5F0]'
                    }`}
                  >
                    {status}
                  </div>
                  <div className="mt-0.5 text-xs text-[#A9A59B]">
                    {STATUS_DESCRIPTIONS[status]}
                  </div>
                </div>
                {active && (
                  <Check
                    className={`h-5 w-5 shrink-0 ${
                      isDanger ? 'text-[#D96B6B]' : 'text-[#D4AF37]'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
