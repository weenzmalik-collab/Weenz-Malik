import React, { useState } from 'react';
import { X } from 'lucide-react';
import { FIELD_LIMITS } from '../types/trading';

interface SaveTemplateModalProps {
  open: boolean;
  itemCount: number;
  onSave: (name: string, commodityType: string) => Promise<void> | void;
  onClose: () => void;
}

export const SaveTemplateModal: React.FC<SaveTemplateModalProps> = ({
  open,
  itemCount,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState('');
  const [commodityType, setCommodityType] = useState('');
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSave(name.trim(), commodityType.trim() || 'Umum');
      setName('');
      setCommodityType('');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl bg-[#171717] border border-[#332C1E] p-5 animate-sheet-up"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-[#FFFFFF]">
            Simpan Template Biaya
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#A9A59B] hover:bg-[#222222]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="mt-1 text-xs text-[#A9A59B]">
          Menyimpan {itemCount} baris biaya aktif agar bisa dipakai ulang di transaksi berikutnya.
        </p>

        <div className="mt-4 space-y-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#A9A59B]">
              Nama Template *
            </label>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.TEMPLATE_NAME_MAX}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Biaya Truk Batubata Garut"
              className="min-h-[46px] w-full rounded-xl bg-[#222222] border border-[#332C1E] px-3.5 text-base text-[#F5F5F0] placeholder:text-[#A9A59B]/50 focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#A9A59B]">
              Jenis Komoditas
            </label>
            <input
              type="text"
              maxLength={FIELD_LIMITS.COMMODITY_TYPE_MAX}
              value={commodityType}
              onChange={(e) => setCommodityType(e.target.value)}
              placeholder="Contoh: Batubata / Ban Bekas / Pasir"
              className="min-h-[46px] w-full rounded-xl bg-[#222222] border border-[#332C1E] px-3.5 text-base text-[#F5F5F0] placeholder:text-[#A9A59B]/50 focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] rounded-xl bg-[#222222] border border-[#332C1E] px-4 text-sm font-semibold text-[#F5F5F0]"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving || !name.trim()}
            className="min-h-[46px] rounded-xl bg-[#D4AF37] px-4 text-sm font-bold text-[#0D0D0D] hover:bg-[#E0C15A] disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : 'Simpan'}
          </button>
        </div>
      </form>
    </div>
  );
};
