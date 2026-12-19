import React, { useState } from 'react';
import { Check, Copy, ExternalLink, Lock, ShieldCheck, X } from 'lucide-react';
import type { TransactionFormData } from '../types/trading';
import {
  buildWhatsAppHref,
  buildWhatsAppSummary,
  type ShareMode,
} from '../lib/whatsapp';

interface WhatsAppShareSheetProps {
  open: boolean;
  form: TransactionFormData;
  onClose: () => void;
  onCopied: () => void;
}

export const WhatsAppShareSheet: React.FC<WhatsAppShareSheetProps> = ({
  open,
  form,
  onClose,
  onCopied,
}) => {
  const [mode, setMode] = useState<ShareMode>('internal');
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const message = buildWhatsAppSummary(form, mode);
  const waHref = buildWhatsAppHref(message);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      onCopied();
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback textarea copy
      const ta = document.createElement('textarea');
      ta.value = message;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      onCopied();
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-[520px] flex-col rounded-t-3xl sm:rounded-2xl bg-[#171717] border border-[#332C1E] animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-3 pb-3 border-b border-[#332C1E]">
          <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#332C1E] sm:hidden" />
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[#FFFFFF]">
                Bagikan via WhatsApp
              </h2>
              <p className="text-xs text-[#A9A59B]">
                Pilih format ringkasan sebelum dikirim
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="flex h-10 w-10 items-center justify-center rounded-xl text-[#A9A59B] hover:bg-[#222222]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode('internal')}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold transition-colors ${
                mode === 'internal'
                  ? 'bg-[#D4AF37]/14 border-[#D4AF37] text-[#E0C15A]'
                  : 'bg-[#222222] border-[#332C1E] text-[#A9A59B] hover:text-[#F5F5F0]'
              }`}
            >
              <Lock className="h-4 w-4 shrink-0" />
              <span>Ringkasan Internal</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('external')}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold transition-colors ${
                mode === 'external'
                  ? 'bg-[#D4AF37]/14 border-[#D4AF37] text-[#E0C15A]'
                  : 'bg-[#222222] border-[#332C1E] text-[#A9A59B] hover:text-[#F5F5F0]'
              }`}
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Eksternal (Buyer)</span>
            </button>
          </div>

          <p className="mt-2.5 text-xs text-[#A9A59B]">
            {mode === 'internal'
              ? 'Menampilkan supplier, koordinat, harga beli, rincian biaya, bagi hasil partner, dan margin bersih.'
              : 'Menyembunyikan supplier, harga beli, biaya internal, dan margin. Hanya menampilkan barang, volume, harga jual, dan titik muat.'}
          </p>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          <pre className="whitespace-pre-wrap rounded-xl bg-[#0D0D0D] border border-[#332C1E] p-4 font-sans text-xs leading-relaxed text-[#F5F5F0] tabular-nums">
            {message}
          </pre>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-[#332C1E] px-5 py-4 pb-safe">
          <button
            type="button"
            onClick={handleCopy}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#332C1E] bg-[#222222] px-4 text-sm font-semibold text-[#F5F5F0] hover:border-[#D4AF37]/60 transition-colors"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#D4AF37]" />
                Tersalin
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Salin Teks
              </>
            )}
          </button>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-4 text-sm font-bold text-[#0D0D0D] hover:bg-[#E0C15A] transition-colors"
          >
            <ExternalLink className="h-4 w-4" />
            Buka WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
};
