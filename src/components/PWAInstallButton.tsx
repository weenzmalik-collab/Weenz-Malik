import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    if (compact) return null;
    return (
      <div className="flex items-center gap-2.5 rounded-xl bg-[#222222] border border-[#332C1E] px-4 py-3 text-sm text-[#A9A59B]">
        <Smartphone className="h-4 w-4 text-[#D4AF37]" />
        <span>Aplikasi sudah terpasang di perangkat ini.</span>
      </div>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          compact
            ? 'inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/40 px-3 text-xs font-semibold text-[#E0C15A] whitespace-nowrap shrink-0 hover:bg-[#D4AF37]/25 transition-colors'
            : 'flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-3 text-sm font-bold text-[#0D0D0D] hover:bg-[#E0C15A] transition-colors'
        }
      >
        <Download className="h-4 w-4" />
        {compact ? 'Pasang' : 'Pasang Aplikasi ke Layar Utama (PWA)'}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            compact
              ? 'inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/40 px-3 text-xs font-semibold text-[#E0C15A] whitespace-nowrap shrink-0'
              : 'flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-4 py-2.5 text-sm font-semibold text-[#E0C15A]'
          }
        >
          <Download className="h-4 w-4" />
          Cara Pasang di iPhone / iPad
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl bg-[#171717] border border-[#332C1E] p-6 animate-sheet-up">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold uppercase tracking-wide text-[#FFFFFF]">
                  Pasang di iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-[#A9A59B] hover:bg-[#222222]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm text-[#F5F5F0]/90">
                <li>
                  1. Ketuk tombol <strong className="text-[#E0C15A]">Bagikan</strong> di bilah bawah Safari.
                </li>
                <li>
                  2. Gulir ke bawah lalu pilih{' '}
                  <strong className="text-[#E0C15A]">Tambah ke Layar Utama</strong>.
                </li>
                <li>
                  3. Ketuk <strong className="text-[#E0C15A]">Tambah</strong> di pojok kanan atas.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 min-h-[46px] w-full rounded-xl bg-[#D4AF37] text-sm font-bold text-[#0D0D0D]"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  if (compact) return null;

  return (
    <div className="rounded-xl bg-[#222222] border border-[#332C1E] px-4 py-3 text-xs leading-relaxed text-[#A9A59B]">
      Untuk memasang sebagai aplikasi di Android, buka menu browser Chrome (⋮) lalu pilih{' '}
      <strong className="text-[#F5F5F0]">Instal aplikasi</strong> atau{' '}
      <strong className="text-[#F5F5F0]">Tambahkan ke layar utama</strong>.
    </div>
  );
};
