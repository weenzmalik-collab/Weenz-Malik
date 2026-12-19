import React, { useState } from 'react';
import {
  Cloud,
  CloudOff,
  Database,
  Download,
  FileJson,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Smartphone,
  Trash2,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { ExpenseTemplate, SyncMode } from '../types/trading';
import {
  activeFirebaseProjectId,
  activeFirestoreDatabaseId,
  isFirebaseConfigured,
} from '../lib/firebase';
import { formatRupiah } from '../lib/formatters';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  user: User | null;
  syncMode: SyncMode;
  isOnline: boolean;
  syncing: boolean;
  firestoreReachable: boolean | null;
  templates: ExpenseTemplate[];
  txCount: number;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onRefreshSync: () => void;
  onSeedCloud: () => void;
  onDeleteTemplate: (tpl: ExpenseTemplate) => void;
  onOpenNewTemplate: () => void;
  onExportCSV: () => void;
  onExportJSON: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  syncMode,
  isOnline,
  syncing,
  firestoreReachable,
  templates,
  txCount,
  onSignInGoogle,
  onSignOut,
  onRefreshSync,
  onSeedCloud,
  onDeleteTemplate,
  onOpenNewTemplate,
  onExportCSV,
  onExportJSON,
}) => {
  const [showApkGuide, setShowApkGuide] = useState(false);

  const connectionLabel = syncing
    ? 'Menyinkronkan...'
    : !isOnline
      ? 'Offline (Cache Lokal Aktif)'
      : syncMode === 'cloud' && firestoreReachable !== false
        ? 'Online · Tersinkron Cloud'
        : 'Mode Lokal (Preview)';

  return (
    <div className="flex flex-col pb-24">
      <header className="sticky top-0 z-30 bg-[#0D0D0D]/95 backdrop-blur-md border-b border-[#332C1E]/80 pt-safe px-4 py-3">
        <h1 className="font-display text-2xl font-extrabold uppercase leading-none tracking-wide text-[#FFFFFF]">
          Pengaturan &amp; Sinkronisasi
        </h1>
        <p className="mt-0.5 text-xs text-[#A9A59B]">
          Cloud Firestore, template biaya, ekspor data &amp; APK
        </p>
      </header>

      <main className="px-4 pt-4 space-y-4">
        {/* Cloud Connection & Account */}
        <section className="rounded-2xl bg-[#171717] border border-[#332C1E] p-4 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                  isOnline && syncMode === 'cloud'
                    ? 'bg-[#D4AF37]/15 text-[#D4AF37]'
                    : 'bg-[#222222] text-[#A9A59B]'
                }`}
              >
                {isOnline && syncMode === 'cloud' ? (
                  <Cloud className="h-5 w-5" />
                ) : (
                  <CloudOff className="h-5 w-5" />
                )}
              </div>
              <div>
                <div className="text-sm font-bold text-[#F5F5F0]">
                  {connectionLabel}
                </div>
                <div className="text-xs text-[#A9A59B]">
                  {isFirebaseConfigured
                    ? `Proyek: ${activeFirebaseProjectId}`
                    : 'Firebase belum dikonfigurasi'}
                </div>
              </div>
            </div>
            {syncMode === 'cloud' && (
              <button
                type="button"
                disabled={syncing}
                onClick={onRefreshSync}
                aria-label="Sinkron ulang"
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#222222] border border-[#332C1E] text-[#E0C15A] hover:border-[#D4AF37] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`}
                />
              </button>
            )}
          </div>

          {user ? (
            <div className="rounded-xl bg-[#222222] border border-[#332C1E] p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#F5F5F0] truncate">
                    {user.displayName || 'Pengguna Google'}
                  </div>
                  <div className="text-xs text-[#A9A59B] truncate">
                    {user.email}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-[#332C1E] bg-[#171717] px-3 text-xs font-semibold text-[#D96B6B] hover:bg-[#D96B6B]/10"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Keluar
                </button>
              </div>
              <div className="text-[11px] text-[#A9A59B]">
                Database: <span className="text-[#F5F5F0]">{activeFirestoreDatabaseId}</span> · Persistence offline aktif.
              </div>
              {txCount === 0 && (
                <button
                  type="button"
                  disabled={syncing}
                  onClick={onSeedCloud}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/10 text-xs font-bold text-[#E0C15A]"
                >
                  <Database className="h-4 w-4" />
                  Muat Contoh Data (Batubata &amp; Ban Bekas)
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-[#A9A59B]">
                Masuk dengan akun Google untuk menyinkronkan seluruh transaksi dan template biaya antar perangkat melalui Cloud Firestore. Saat belum masuk, data disimpan sementara di perangkat ini (Mode Lokal).
              </p>
              <button
                type="button"
                disabled={!isFirebaseConfigured}
                onClick={onSignInGoogle}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-4 text-sm font-bold text-[#0D0D0D] hover:bg-[#E0C15A] disabled:opacity-50"
              >
                <LogIn className="h-4 w-4" />
                Masuk dengan Google (Sinkron Cloud)
              </button>
            </div>
          )}
        </section>

        {/* Expense Templates */}
        <section className="rounded-2xl bg-[#171717] border border-[#332C1E] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold uppercase tracking-wider text-[#FFFFFF]">
                Template Biaya Operasional
              </h2>
              <p className="text-xs text-[#A9A59B]">
                {templates.length} template siap pakai
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenNewTemplate}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-[#222222] border border-[#332C1E] px-3 text-xs font-bold text-[#E0C15A] hover:border-[#D4AF37]"
            >
              <Plus className="h-3.5 w-3.5" />
              Baru
            </button>
          </div>

          {templates.length === 0 ? (
            <div className="py-3 text-center text-xs text-[#A9A59B]">
              Belum ada template tersimpan.
            </div>
          ) : (
            <div className="divide-y divide-[#332C1E]/70">
              {templates.map((tpl) => {
                const totalSample = tpl.items.reduce(
                  (sum, it) => sum + (it.basis === 'Lump Sum' ? it.rate : 0),
                  0
                );
                return (
                  <div
                    key={tpl.id}
                    className="py-3 first:pt-1 last:pb-1 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#F5F5F0] truncate">
                        {tpl.name}
                      </div>
                      <div className="text-xs text-[#A9A59B]">
                        {tpl.commodityType} · {tpl.items.length} baris biaya
                        {totalSample > 0
                          ? ` · Lump sum ${formatRupiah(totalSample)}`
                          : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteTemplate(tpl)}
                      aria-label={`Hapus template ${tpl.name}`}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#D96B6B] hover:bg-[#D96B6B]/15"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Export Data */}
        <section className="rounded-2xl bg-[#171717] border border-[#332C1E] p-4 space-y-3">
          <h2 className="font-display text-lg font-bold uppercase tracking-wider text-[#FFFFFF]">
            Ekspor &amp; Cadangan Data
          </h2>
          <p className="text-xs text-[#A9A59B]">
            Unduh seluruh riwayat transaksi untuk arsip Excel atau cadangan JSON.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onExportCSV}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#222222] border border-[#332C1E] px-3 text-xs font-bold text-[#F5F5F0] hover:border-[#D4AF37]"
            >
              <Download className="h-4 w-4 text-[#D4AF37]" />
              Ekspor CSV
            </button>
            <button
              type="button"
              onClick={onExportJSON}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#222222] border border-[#332C1E] px-3 text-xs font-bold text-[#F5F5F0] hover:border-[#D4AF37]"
            >
              <FileJson className="h-4 w-4 text-[#E0C15A]" />
              Backup JSON
            </button>
          </div>
        </section>

        {/* PWA Install & Android APK */}
        <section className="rounded-2xl bg-[#171717] border border-[#332C1E] p-4 space-y-3">
          <div className="flex items-center gap-2.5">
            <Smartphone className="h-5 w-5 text-[#D4AF37]" />
            <h2 className="font-display text-lg font-bold uppercase tracking-wider text-[#FFFFFF]">
              Pasang PWA &amp; Paket APK Android
            </h2>
          </div>

          <PWAInstallButton />

          <button
            type="button"
            onClick={() => setShowApkGuide((v) => !v)}
            className="w-full text-left text-xs font-bold text-[#E0C15A] hover:underline pt-1"
          >
            {showApkGuide
              ? 'Sembunyikan Panduan Build APK & Firebase'
              : 'Lihat Panduan Koneksi Firebase & Build APK Android'}
          </button>

          {showApkGuide && (
            <div className="rounded-xl bg-[#0D0D0D] border border-[#332C1E] p-3.5 text-xs leading-relaxed text-[#A9A59B] space-y-2">
              <div className="font-bold text-[#F5F5F0]">
                1. Koneksi Firebase Pribadi (opsional)
              </div>
              <p>
                Ganti isi file <code className="text-[#E0C15A]">firebase-applet-config.json</code> atau variabel environment <code className="text-[#E0C15A]">VITE_FIREBASE_*</code> dengan kredensial dari Firebase Console Anda, lalu deploy file <code className="text-[#E0C15A]">firestore.rules</code>.
              </p>
              <div className="font-bold text-[#F5F5F0] pt-1">
                2. Bungkus Menjadi Android APK (Siap Build)
              </div>
              <p>
                Folder <code className="text-[#E0C15A]">android/</code> dan workflow GitHub Actions (<code className="text-[#E0C15A]">.github/workflows/build-android-apk.yml</code>) sudah dibuat. Anda bisa langsung build APK lewat cloud (GitHub Actions) atau lokal:
              </p>
              <pre className="overflow-x-auto rounded-lg bg-[#171717] border border-[#332C1E] p-2.5 text-[11px] text-[#F5F5F0]">
{`npm run cap:sync
npm run cap:open
# atau langsung via terminal (butuh Java/Android SDK):
npm run apk:debug`}
              </pre>
              <p>
                Dari Android Studio, pilih menu <strong>Build → Build Bundle(s) / APK(s) → Build APK(s)</strong>.
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
