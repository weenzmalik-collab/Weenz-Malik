import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  FolderOpen,
  LocateFixed,
  Lock,
  MoreVertical,
  Plus,
  Save,
  Search,
  Settings,
  Share2,
  Trash2,
} from 'lucide-react';
import type {
  ExpenseBasis,
  ExpenseItem,
  ExpenseTemplate,
  PrimaryUnit,
  SyncMode,
  TransactionFormData,
  TransactionStatus,
} from '../types/trading';
import {
  EXPENSE_BASES,
  FIELD_LIMITS,
  PARTNER_SCHEMES,
  PRIMARY_UNITS,
  TERMINAL_STATUSES,
} from '../types/trading';
import { calculateTransactionMargins } from '../lib/calculations';
import {
  buildGoogleMapsUrl,
  formatNumberID,
  formatRupiah,
  generateId,
} from '../lib/formatters';
import { FormattedNumberInput } from './FormattedNumberInput';
import { StatusPickerModal } from './StatusPickerModal';

interface TransactionFormViewProps {
  form: TransactionFormData;
  editingId: string | null;
  originalStatus: TransactionStatus | null;
  templates: ExpenseTemplate[];
  saving: boolean;
  syncMode: SyncMode;
  onChange: (next: TransactionFormData) => void;
  onSave: () => void;
  onBackToHistory: () => void;
  onOpenSearch: () => void;
  onOpenSettings: () => void;
  onDuplicate: () => void;
  onOpenSaveTemplate: () => void;
  onOpenShareSheet: () => void;
  onExportCSV: () => void;
  onExportJSON: () => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const TransactionFormView: React.FC<TransactionFormViewProps> = ({
  form,
  editingId,
  originalStatus,
  templates,
  saving,
  syncMode,
  onChange,
  onSave,
  onBackToHistory,
  onOpenSearch,
  onOpenSettings,
  onDuplicate,
  onOpenSaveTemplate,
  onOpenShareSheet,
  onExportCSV,
  onExportJSON,
  onNotify,
}) => {
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [templateMenuOpen, setTemplateMenuOpen] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const calc = useMemo(() => calculateTransactionMargins(form), [form]);
  const { summary, expenseDetails, hasMissingWeightConversion, partnerFloorsToZero } = calc;

  const isLockedTerminal =
    syncMode === 'cloud' &&
    editingId !== null &&
    originalStatus !== null &&
    TERMINAL_STATUSES.includes(originalStatus);

  const mapsUrl = buildGoogleMapsUrl(form.coordinates);
  const isNegativeMargin = summary.yourNetMargin < 0;

  const updateField = <K extends keyof TransactionFormData>(
    key: K,
    value: TransactionFormData[K]
  ) => {
    if (validationError && key === 'name') setValidationError(null);
    onChange({ ...form, [key]: value });
  };

  const handleGrabGPS = () => {
    if (!navigator.geolocation) {
      onNotify('error', 'Perangkat ini tidak mendukung deteksi lokasi GPS.');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        updateField('coordinates', `${lat}, ${lng}`);
        setGpsLoading(false);
        onNotify('success', 'Koordinat GPS berhasil diambil.');
      },
      () => {
        setGpsLoading(false);
        onNotify(
          'error',
          'Gagal mengambil GPS. Pastikan izin lokasi aktif atau isi koordinat manual.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const addExpenseRow = () => {
    if (form.expenses.length >= FIELD_LIMITS.MAX_EXPENSE_ROWS) {
      onNotify('info', `Maksimal ${FIELD_LIMITS.MAX_EXPENSE_ROWS} baris biaya.`);
      return;
    }
    const next: ExpenseItem = {
      id: generateId('exp'),
      name: '',
      basis: 'Lump Sum',
      rate: 0,
    };
    updateField('expenses', [...form.expenses, next]);
  };

  const updateExpenseRow = (
    id: string,
    patch: Partial<Omit<ExpenseItem, 'id'>>
  ) => {
    updateField(
      'expenses',
      form.expenses.map((row) => (row.id === id ? { ...row, ...patch } : row))
    );
  };

  const removeExpenseRow = (id: string) => {
    updateField(
      'expenses',
      form.expenses.filter((row) => row.id !== id)
    );
  };

  const applyTemplate = (tpl: ExpenseTemplate) => {
    const cloned = tpl.items.map((item) => ({
      ...item,
      id: generateId('exp'),
    }));
    updateField('expenses', cloned);
    setTemplateMenuOpen(false);
    onNotify('success', `Template "${tpl.name}" diterapkan.`);
  };

  const handleSaveClick = () => {
    if (isLockedTerminal) {
      onNotify(
        'info',
        'Transaksi sudah berstatus final. Gunakan Duplikat untuk membuat revisi.'
      );
      return;
    }
    if (!form.name.trim()) {
      setValidationError('Nama transaksi wajib diisi.');
      nameInputRef.current?.focus();
      onNotify('error', 'Isi Nama Transaksi terlebih dahulu.');
      return;
    }
    if (form.quantity <= 0) {
      onNotify('error', 'Jumlah barang harus lebih dari 0.');
      return;
    }
    setValidationError(null);
    onSave();
  };

  const statusTone =
    form.status === 'Batal'
      ? 'bg-[#D96B6B]/15 text-[#D96B6B] border-[#D96B6B]/40'
      : form.status === 'Selesai'
        ? 'bg-[#D4AF37]/20 text-[#E0C15A] border-[#D4AF37]/60'
        : 'bg-[#D4AF37]/14 text-[#E0C15A] border-[#D4AF37]/40';

  const sliderPct = Math.min(100, Math.max(0, form.partner.percentage));
  const youPct = 100 - sliderPct;

  return (
    <div className="flex flex-col pb-10">
      {/* Compact Sticky Top App Bar */}
      <header className="sticky top-0 z-30 bg-[#0D0D0D]/95 backdrop-blur-md border-b border-[#332C1E]/80 pt-safe">
        <div className="flex h-14 items-center justify-between px-3 gap-2">
          <div className="flex items-center gap-1 min-w-0">
            <button
              type="button"
              onClick={onBackToHistory}
              aria-label="Kembali ke riwayat transaksi"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#F5F5F0] hover:bg-[#222222] transition-colors"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="font-display text-lg font-extrabold uppercase leading-none tracking-wide text-[#FFFFFF] truncate">
                Aplikasi Transaksi Dagang
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-[#A9A59B] truncate">
                {editingId ? 'Edit Transaksi' : 'Input Transaksi Baru'}
              </div>
            </div>
          </div>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Cari transaksi"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-[#F5F5F0] hover:bg-[#222222] transition-colors"
            >
              <Search className="h-5 w-5" />
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="Menu lainnya"
                className="flex h-11 w-11 items-center justify-center rounded-xl text-[#F5F5F0] hover:bg-[#222222] transition-colors"
              >
                <MoreVertical className="h-5 w-5" />
              </button>
              {menuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setMenuOpen(false)}
                  />
                  <div className="absolute right-0 top-12 z-50 w-60 rounded-2xl bg-[#171717] border border-[#332C1E] p-1.5 shadow-2xl shadow-black/70">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onDuplicate();
                      }}
                      className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-[#F5F5F0] hover:bg-[#222222]"
                    >
                      <Copy className="h-4 w-4 text-[#D4AF37]" />
                      Duplikat Transaksi
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenSaveTemplate();
                      }}
                      className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-[#F5F5F0] hover:bg-[#222222]"
                    >
                      <BookmarkPlus className="h-4 w-4 text-[#D4AF37]" />
                      Simpan sbg Template Biaya
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenSettings();
                      }}
                      className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-[#F5F5F0] hover:bg-[#222222]"
                    >
                      <Settings className="h-4 w-4 text-[#A9A59B]" />
                      Pengaturan &amp; Cloud
                    </button>
                    <div className="my-1 border-t border-[#332C1E]" />
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onExportCSV();
                      }}
                      className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-[#F5F5F0] hover:bg-[#222222]"
                    >
                      <Download className="h-4 w-4 text-[#A9A59B]" />
                      Ekspor CSV (Excel)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onExportJSON();
                      }}
                      className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-[#F5F5F0] hover:bg-[#222222]"
                    >
                      <FileJson className="h-4 w-4 text-[#A9A59B]" />
                      Cadangan JSON
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Scrollable Body */}
      <main className="px-4 pt-4 space-y-4">
        {/* Title & Interactive Status Selector Row */}
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-display text-[26px] font-extrabold uppercase leading-tight tracking-wide text-[#FFFFFF]">
            {editingId ? 'Edit Transaksi' : 'Input Transaksi Baru'}
          </h1>
          <button
            type="button"
            disabled={isLockedTerminal}
            onClick={() => setStatusModalOpen(true)}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${statusTone} ${isLockedTerminal ? 'opacity-80 cursor-default' : 'hover:brightness-110'}`}
          >
            <span>{form.status}</span>
            {!isLockedTerminal && <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>

        {/* Locked Terminal Notice */}
        {isLockedTerminal && (
          <div className="flex items-start gap-3 rounded-2xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 p-4">
            <Lock className="h-5 w-5 shrink-0 text-[#D4AF37] mt-0.5" />
            <div className="flex-1 text-xs leading-relaxed text-[#F5F5F0]">
              Transaksi ini berstatus <strong>{originalStatus}</strong> dan terkunci untuk menjaga integritas arsip cloud.
              <button
                type="button"
                onClick={onDuplicate}
                className="mt-2 block font-bold text-[#E0C15A] underline underline-offset-4"
              >
                Duplikat untuk Membuat Revisi Baru
              </button>
            </div>
          </div>
        )}

        {/* CARD 1: INFORMASI TRANSAKSI */}
        <section className="rounded-2xl bg-[#171717] border border-[#332C1E] p-4 space-y-3.5">
          <h2 className="font-display text-lg font-bold uppercase tracking-wider text-[#FFFFFF]">
            Informasi Transaksi
          </h2>

          <div>
            <label
              htmlFor="tx-name"
              className="mb-1.5 block text-xs font-medium text-[#A9A59B]"
            >
              Nama Transaksi
            </label>
            <input
              ref={nameInputRef}
              id="tx-name"
              type="text"
              disabled={isLockedTerminal}
              maxLength={FIELD_LIMITS.NAME_MAX}
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="Contoh: Pengadaan Batubata Press - 10.000 Pcs"
              className={`min-h-[46px] w-full rounded-xl bg-[#222222] border px-3.5 text-base font-medium text-[#F5F5F0] placeholder:text-[#A9A59B]/50 focus:outline-none transition-colors disabled:opacity-60 ${
                validationError
                  ? 'border-[#D96B6B]'
                  : 'border-[#332C1E] focus:border-[#D4AF37]'
              }`}
            />
            {validationError && (
              <p className="mt-1 text-xs font-medium text-[#D96B6B]">
                {validationError}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="tx-source"
              className="mb-1.5 block text-xs font-medium text-[#A9A59B]"
            >
              Sumber Barang
            </label>
            <input
              id="tx-source"
              type="text"
              disabled={isLockedTerminal}
              maxLength={FIELD_LIMITS.SOURCE_MAX}
              value={form.source}
              onChange={(e) => updateField('source', e.target.value)}
              placeholder="Contoh: Lio Bata H. Jajang, Garut"
              className="min-h-[46px] w-full rounded-xl bg-[#222222] border border-[#332C1E] px-3.5 text-base font-medium text-[#F5F5F0] placeholder:text-[#A9A59B]/50 focus:border-[#D4AF37] focus:outline-none transition-colors disabled:opacity-60"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="tx-coords"
                className="text-xs font-medium text-[#A9A59B]"
              >
                Koordinat Lokasi
              </label>
              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#D4AF37] hover:text-[#E0C15A] transition-colors"
                >
                  <span>Buka Peta</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
            <div className="flex gap-2">
              <input
                id="tx-coords"
                type="text"
                disabled={isLockedTerminal}
                maxLength={FIELD_LIMITS.COORDS_MAX}
                value={form.coordinates}
                onChange={(e) => updateField('coordinates', e.target.value)}
                placeholder="-7.2278, 107.9086"
                className="min-h-[46px] flex-1 min-w-0 rounded-xl bg-[#222222] border border-[#332C1E] px-3.5 text-base font-medium text-[#F5F5F0] placeholder:text-[#A9A59B]/50 focus:border-[#D4AF37] focus:outline-none tabular-nums disabled:opacity-60"
              />
              <button
                type="button"
                disabled={isLockedTerminal || gpsLoading}
                onClick={handleGrabGPS}
                aria-label="Ambil koordinat GPS saat ini"
                className="inline-flex min-h-[46px] min-w-[48px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#222222] border border-[#332C1E] px-3 text-xs font-semibold text-[#E0C15A] hover:border-[#D4AF37] transition-colors disabled:opacity-50"
              >
                <LocateFixed className="h-4 w-4" />
                <span className="hidden xs:inline">
                  {gpsLoading ? '...' : 'GPS'}
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* CARD 2: VOLUME & HARGA */}
        <section className="rounded-2xl bg-[#171717] border border-[#332C1E] p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold uppercase tracking-wider text-[#FFFFFF]">
              Volume &amp; Harga
            </h2>
            <span className="text-xs font-medium text-[#A9A59B]">
              Satuan Utama
            </span>
          </div>

          {/* Primary Unit Pill Selector */}
          <div className="grid grid-cols-3 gap-2">
            {PRIMARY_UNITS.map((unit: PrimaryUnit) => {
              const active = form.primaryUnit === unit;
              return (
                <button
                  key={unit}
                  type="button"
                  disabled={isLockedTerminal}
                  onClick={() => updateField('primaryUnit', unit)}
                  className={`min-h-[44px] rounded-xl border text-sm font-bold transition-colors ${
                    active
                      ? 'bg-[#D4AF37]/14 border-[#D4AF37] text-[#E0C15A]'
                      : 'bg-[#222222] border-[#332C1E] text-[#A9A59B] hover:text-[#F5F5F0]'
                  }`}
                >
                  {unit}
                </button>
              );
            })}
          </div>

          {/* Quantity */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#A9A59B]">
              Jumlah ({form.primaryUnit})
            </label>
            <FormattedNumberInput
              value={form.quantity}
              onChange={(val) => updateField('quantity', val)}
              allowDecimal={form.primaryUnit !== 'Pcs'}
              maxDecimals={3}
              suffix={form.primaryUnit}
              ariaLabel="Jumlah barang"
              placeholder="Contoh: 10.000"
              disabled={isLockedTerminal}
              inputClassName="text-right"
            />
          </div>

          {/* Collapsible Toggle: Konversi & Susut */}
          <div className="rounded-xl bg-[#0D0D0D]/60 border border-[#332C1E]/80 overflow-hidden">
            <button
              type="button"
              disabled={isLockedTerminal}
              onClick={() =>
                updateField('conversionEnabled', !form.conversionEnabled)
              }
              className="flex min-h-[46px] w-full items-center justify-between px-3.5 text-left hover:bg-[#222222]/50 transition-colors"
            >
              <div>
                <div className="text-sm font-semibold text-[#F5F5F0]">
                  Konversi &amp; Susut
                </div>
                <div className="text-[11px] text-[#A9A59B]">
                  {form.conversionEnabled
                    ? `Efektif jual: ${formatNumberID(summary.effectiveSellQty)} ${form.primaryUnit}`
                    : 'Aktifkan untuk berat per Pcs & persentase susut'}
                </div>
              </div>
              {form.conversionEnabled ? (
                <ChevronUp className="h-4 w-4 text-[#D4AF37]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#A9A59B]" />
              )}
            </button>

            {form.conversionEnabled && (
              <div className="border-t border-[#332C1E]/80 p-3.5 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#A9A59B]">
                      Berat Rata-rata / Pcs (Kg)
                    </label>
                    <FormattedNumberInput
                      value={form.avgWeightKgPerPcs}
                      onChange={(val) => updateField('avgWeightKgPerPcs', val)}
                      allowDecimal
                      maxDecimals={3}
                      suffix="Kg"
                      ariaLabel="Berat rata-rata per Pcs"
                      placeholder="1,8"
                      disabled={isLockedTerminal}
                      inputClassName="text-right"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#A9A59B]">
                      Susut / Reject (%)
                    </label>
                    <FormattedNumberInput
                      value={form.shrinkagePercent}
                      onChange={(val) => updateField('shrinkagePercent', val)}
                      allowDecimal
                      maxDecimals={2}
                      max={100}
                      suffix="%"
                      ariaLabel="Persentase susut"
                      placeholder="0"
                      disabled={isLockedTerminal}
                      inputClassName="text-right"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#332C1E]/60 text-xs">
                  <span className="text-[#A9A59B]">Volume Efektif Jual</span>
                  <span className="font-bold text-[#E0C15A] tabular-nums">
                    {formatNumberID(summary.effectiveSellQty)} {form.primaryUnit}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Buy & Sell Prices with Live Totals */}
          <div className="space-y-3 pt-1">
            <div>
              <div className="mb-1.5 flex items-baseline justify-between gap-2">
                <label className="text-xs font-medium text-[#A9A59B]">
                  Harga Beli / {form.primaryUnit}
                </label>
                <span className="text-xs font-semibold text-[#F5F5F0] tabular-nums">
                  Total: {formatRupiah(summary.totalBuy)}
                </span>
              </div>
              <FormattedNumberInput
                value={form.buyPricePerUnit}
                onChange={(val) => updateField('buyPricePerUnit', val)}
                prefix="Rp"
                ariaLabel="Harga beli per satuan"
                placeholder="450"
                disabled={isLockedTerminal}
                inputClassName="text-right"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-baseline justify-between gap-2">
                <label className="text-xs font-medium text-[#A9A59B]">
                  Harga Jual / {form.primaryUnit}
                </label>
                <span className="text-xs font-semibold text-[#E0C15A] tabular-nums">
                  Total: {formatRupiah(summary.totalSell)}
                </span>
              </div>
              <FormattedNumberInput
                value={form.sellPricePerUnit}
                onChange={(val) => updateField('sellPricePerUnit', val)}
                prefix="Rp"
                ariaLabel="Harga jual per satuan"
                placeholder="750"
                disabled={isLockedTerminal}
                inputClassName="text-right"
              />
            </div>
          </div>
        </section>

        {/* CARD 3: BIAYA LAIN-LAIN (CUSTOM) */}
        <section className="rounded-2xl bg-[#171717] border border-[#332C1E] p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold uppercase tracking-wider text-[#FFFFFF]">
              Biaya Lain-Lain (Custom)
            </h2>
            <div className="relative">
              <button
                type="button"
                disabled={isLockedTerminal}
                onClick={() => setTemplateMenuOpen((v) => !v)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#222222] border border-[#332C1E] px-2.5 text-xs font-semibold text-[#E0C15A] hover:border-[#D4AF37] transition-colors disabled:opacity-50"
              >
                <FolderOpen className="h-3.5 w-3.5" />
                Template
              </button>
              {templateMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setTemplateMenuOpen(false)}
                  />
                  <div className="absolute right-0 top-10 z-50 w-64 rounded-2xl bg-[#171717] border border-[#332C1E] p-1.5 shadow-2xl shadow-black/70">
                    {templates.length === 0 ? (
                      <div className="px-3 py-3 text-xs text-[#A9A59B]">
                        Belum ada template tersimpan.
                      </div>
                    ) : (
                      templates.map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => applyTemplate(tpl)}
                          className="flex w-full flex-col items-start rounded-xl px-3 py-2.5 text-left hover:bg-[#222222] transition-colors"
                        >
                          <span className="text-xs font-bold text-[#F5F5F0]">
                            {tpl.name}
                          </span>
                          <span className="text-[11px] text-[#A9A59B]">
                            {tpl.commodityType} · {tpl.items.length} baris biaya
                          </span>
                        </button>
                      ))
                    )}
                    <div className="my-1 border-t border-[#332C1E]" />
                    <button
                      type="button"
                      onClick={() => {
                        setTemplateMenuOpen(false);
                        onOpenSaveTemplate();
                      }}
                      className="flex min-h-[40px] w-full items-center gap-2 rounded-xl px-3 text-xs font-bold text-[#D4AF37] hover:bg-[#222222]"
                    >
                      <BookmarkPlus className="h-3.5 w-3.5" />
                      Simpan Biaya Ini sbg Template
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {hasMissingWeightConversion && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3 py-2.5 text-xs text-[#F5F5F0]">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#D4AF37] mt-0.5" />
              <span>
                Anda mencampur satuan <strong>Pcs</strong> dan{' '}
                <strong>Kg/Ton</strong>. Buka <strong>Konversi &amp; Susut</strong>{' '}
                di atas lalu isi <em>Berat Rata-rata / Pcs</em> agar biaya terhitung akurat.
              </span>
            </div>
          )}

          <div className="space-y-3">
            {form.expenses.length === 0 ? (
              <div className="py-4 text-center text-xs text-[#A9A59B]">
                Belum ada biaya operasional tambahan.
              </div>
            ) : (
              form.expenses.map((row, idx) => {
                const detail = expenseDetails[row.id];
                return (
                  <div
                    key={row.id}
                    className={`space-y-2.5 ${idx > 0 ? 'pt-3 border-t border-[#332C1E]/70' : ''}`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        disabled={isLockedTerminal}
                        maxLength={FIELD_LIMITS.EXPENSE_NAME_MAX}
                        value={row.name}
                        onChange={(e) =>
                          updateExpenseRow(row.id, { name: e.target.value })
                        }
                        placeholder="Nama biaya (mis. Angkut Truk)"
                        className="min-h-[44px] flex-1 min-w-0 rounded-xl bg-[#222222] border border-[#332C1E] px-3 text-sm font-medium text-[#F5F5F0] placeholder:text-[#A9A59B]/50 focus:border-[#D4AF37] focus:outline-none disabled:opacity-60"
                      />
                      <button
                        type="button"
                        disabled={isLockedTerminal}
                        onClick={() => removeExpenseRow(row.id)}
                        aria-label="Hapus baris biaya"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#222222] border border-[#332C1E] text-[#D96B6B] hover:bg-[#D96B6B]/15 transition-colors disabled:opacity-40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-5">
                        <select
                          aria-label="Basis perhitungan biaya"
                          disabled={isLockedTerminal}
                          value={row.basis}
                          onChange={(e) =>
                            updateExpenseRow(row.id, {
                              basis: e.target.value as ExpenseBasis,
                            })
                          }
                          className="min-h-[44px] w-full rounded-xl bg-[#222222] border border-[#332C1E] px-2.5 text-xs font-semibold text-[#F5F5F0] focus:border-[#D4AF37] focus:outline-none disabled:opacity-60"
                        >
                          {EXPENSE_BASES.map((basis) => (
                            <option
                              key={basis}
                              value={basis}
                              className="bg-[#171717] text-[#F5F5F0]"
                            >
                              {basis}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="col-span-7">
                        <FormattedNumberInput
                          value={row.rate}
                          onChange={(val) =>
                            updateExpenseRow(row.id, { rate: val })
                          }
                          prefix="Rp"
                          ariaLabel="Nominal biaya"
                          disabled={isLockedTerminal}
                          className="min-h-[44px] px-3"
                          inputClassName="text-right text-sm"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs px-0.5">
                      <span
                        className={
                          detail?.missingWeightConversion
                            ? 'text-[#D4AF37]'
                            : 'text-[#A9A59B]'
                        }
                      >
                        {detail?.multiplierLabel ?? '-'}
                      </span>
                      <span className="font-semibold text-[#F5F5F0] tabular-nums">
                        {formatRupiah(detail?.subtotal ?? 0)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <button
            type="button"
            disabled={isLockedTerminal}
            onClick={addExpenseRow}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#D4AF37]/50 bg-[#D4AF37]/5 text-xs font-bold text-[#E0C15A] hover:bg-[#D4AF37]/12 transition-colors disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            Tambah Biaya Kustom
          </button>

          <div className="flex items-center justify-between pt-3 border-t border-[#332C1E]">
            <span className="text-sm font-medium text-[#A9A59B]">
              Total Biaya Lain
            </span>
            <span className="text-base font-bold text-[#F5F5F0] tabular-nums">
              {formatRupiah(summary.totalExpenses)}
            </span>
          </div>
        </section>

        {/* CARD 4: PROFIT SHARING PARTNER */}
        <section className="rounded-2xl bg-[#171717] border border-[#332C1E] p-4 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold uppercase tracking-wider text-[#FFFFFF]">
                Profit Sharing Partner
              </h2>
              <p className="text-xs text-[#A9A59B]">
                Gunakan Partner (Profit Sharing)
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={form.partner.enabled}
              aria-label="Gunakan Partner Profit Sharing"
              disabled={isLockedTerminal}
              onClick={() =>
                updateField('partner', {
                  ...form.partner,
                  enabled: !form.partner.enabled,
                })
              }
              className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-colors disabled:opacity-50 ${
                form.partner.enabled
                  ? 'bg-[#D4AF37] border-[#E0C15A]'
                  : 'bg-[#222222] border-[#332C1E]'
              }`}
            >
              <span
                className={`inline-block h-6 w-6 rounded-full transition-transform ${
                  form.partner.enabled
                    ? 'translate-x-7 bg-[#0D0D0D]'
                    : 'translate-x-1 bg-[#A9A59B]'
                }`}
              />
            </button>
          </div>

          {form.partner.enabled && (
            <div className="space-y-4 pt-3 border-t border-[#332C1E]/70">
              <div>
                <label
                  htmlFor="partner-name"
                  className="mb-1.5 block text-xs font-medium text-[#A9A59B]"
                >
                  Nama Partner
                </label>
                <input
                  id="partner-name"
                  type="text"
                  disabled={isLockedTerminal}
                  maxLength={FIELD_LIMITS.PARTNER_NAME_MAX}
                  value={form.partner.name}
                  onChange={(e) =>
                    updateField('partner', {
                      ...form.partner,
                      name: e.target.value,
                    })
                  }
                  placeholder="Contoh: CV. Jaya Mandiri"
                  className="min-h-[46px] w-full rounded-xl bg-[#222222] border border-[#332C1E] px-3.5 text-base font-medium text-[#F5F5F0] placeholder:text-[#A9A59B]/50 focus:border-[#D4AF37] focus:outline-none disabled:opacity-60"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-[#A9A59B]">
                  Skema Sharing
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {PARTNER_SCHEMES.map((scheme) => {
                    const active = form.partner.scheme === scheme;
                    return (
                      <button
                        key={scheme}
                        type="button"
                        disabled={isLockedTerminal}
                        onClick={() =>
                          updateField('partner', {
                            ...form.partner,
                            scheme,
                          })
                        }
                        className={`min-h-[44px] rounded-xl border px-1 text-xs font-bold whitespace-nowrap transition-colors ${
                          active
                            ? 'bg-[#D4AF37]/14 border-[#D4AF37] text-[#E0C15A]'
                            : 'bg-[#222222] border-[#332C1E] text-[#A9A59B] hover:text-[#F5F5F0]'
                        }`}
                      >
                        {scheme === 'Persentase' ? 'Persentase (%)' : scheme}
                      </button>
                    );
                  })}
                </div>
              </div>

              {form.partner.scheme === 'Persentase' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#E0C15A] tabular-nums">
                      {formatNumberID(sliderPct)}% Partner
                    </span>
                    <span className="text-[#F5F5F0] tabular-nums">
                      {formatNumberID(youPct)}% Anda
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    disabled={isLockedTerminal}
                    value={sliderPct}
                    onChange={(e) =>
                      updateField('partner', {
                        ...form.partner,
                        percentage: Number(e.target.value),
                      })
                    }
                    className="gold-slider"
                    style={{
                      background: `linear-gradient(to right, #D4AF37 0%, #D4AF37 ${sliderPct}%, #222222 ${sliderPct}%, #222222 100%)`,
                    }}
                  />
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-[#A9A59B] shrink-0">
                      Input Persentase Partner
                    </span>
                    <FormattedNumberInput
                      value={form.partner.percentage}
                      onChange={(val) =>
                        updateField('partner', {
                          ...form.partner,
                          percentage: Math.min(100, val),
                        })
                      }
                      max={100}
                      suffix="%"
                      ariaLabel="Persentase partner"
                      disabled={isLockedTerminal}
                      className="flex-1 min-h-[42px]"
                      inputClassName="text-right text-sm"
                    />
                  </div>
                </div>
              )}

              {form.partner.scheme === 'Per Unit' && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#A9A59B]">
                    Nominal Partner per {form.primaryUnit} Efektif
                  </label>
                  <FormattedNumberInput
                    value={form.partner.unitAmount}
                    onChange={(val) =>
                      updateField('partner', {
                        ...form.partner,
                        unitAmount: val,
                      })
                    }
                    prefix="Rp"
                    ariaLabel="Nominal partner per unit"
                    disabled={isLockedTerminal}
                    inputClassName="text-right"
                  />
                </div>
              )}

              {form.partner.scheme === 'Lump Sum' && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#A9A59B]">
                    Nominal Tetap Partner (Lump Sum)
                  </label>
                  <FormattedNumberInput
                    value={form.partner.lumpSumAmount}
                    onChange={(val) =>
                      updateField('partner', {
                        ...form.partner,
                        lumpSumAmount: val,
                      })
                    }
                    prefix="Rp"
                    ariaLabel="Nominal lump sum partner"
                    disabled={isLockedTerminal}
                    inputClassName="text-right"
                  />
                </div>
              )}

              {partnerFloorsToZero && (
                <p className="text-xs text-[#D4AF37]">
                  Margin bersih sedang ≤ Rp 0, sehingga bagi hasil persentase otomatis disesuaikan menjadi Rp 0.
                </p>
              )}

              <div className="pt-3 border-t border-[#332C1E]/70 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wide text-[#A9A59B]">
                  Rincian Bagi Hasil
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#A9A59B]">
                    Porsi Partner ({form.partner.name.trim() || 'Partner'})
                  </span>
                  <span className="font-bold text-[#F5F5F0] tabular-nums">
                    {formatRupiah(summary.partnerShare)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#A9A59B]">Porsi Anda</span>
                  <span
                    className={`font-bold tabular-nums ${
                      isNegativeMargin ? 'text-[#D96B6B]' : 'text-[#D4AF37]'
                    }`}
                  >
                    {formatRupiah(summary.yourNetMargin)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* CARD 5: RINGKASAN MARGIN TOTAL */}
        <section className="rounded-2xl bg-[#171717] border border-[#332C1E] p-4 space-y-3">
          <h2 className="font-display text-lg font-bold uppercase tracking-wider text-[#FFFFFF]">
            Ringkasan Margin Total
          </h2>

          <div className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#A9A59B]">Margin Kotor (Jual - Beli)</span>
              <span className="font-semibold text-[#F5F5F0] tabular-nums">
                {formatRupiah(summary.grossMargin)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#A9A59B]">Total Biaya Lain</span>
              <span className="font-semibold text-[#F5F5F0] tabular-nums">
                -{formatRupiah(summary.totalExpenses)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#332C1E]/70">
              <span className="text-[#F5F5F0] font-medium">
                Margin Bersih Total
              </span>
              <span className="font-bold text-[#F5F5F0] tabular-nums">
                {formatRupiah(summary.netMarginTotal)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#A9A59B]">
                Margin per {form.primaryUnit} (Efektif)
              </span>
              <span className="font-semibold text-[#E0C15A] tabular-nums">
                {formatRupiah(summary.marginPerUnit)}
              </span>
            </div>
            {form.partner.enabled && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#A9A59B]">Bagian Partner</span>
                <span className="font-semibold text-[#F5F5F0] tabular-nums">
                  -{formatRupiah(summary.partnerShare)}
                </span>
              </div>
            )}
          </div>

          {/* Highlighted Final Total Row */}
          <div
            className={`mt-2 rounded-xl border px-4 py-3.5 flex items-center justify-between gap-3 ${
              isNegativeMargin
                ? 'bg-[#D96B6B]/12 border-[#D96B6B]/50'
                : 'bg-[#D4AF37]/14 border-[#D4AF37]/60'
            }`}
          >
            <span className="font-display text-lg font-extrabold uppercase tracking-wider text-[#FFFFFF]">
              Net Margin Anda
            </span>
            <span
              className={`font-display text-2xl sm:text-3xl font-extrabold tabular-nums tracking-tight ${
                isNegativeMargin ? 'text-[#D96B6B]' : 'text-[#D4AF37]'
              }`}
            >
              {formatRupiah(summary.yourNetMargin)}
            </span>
          </div>

          {isNegativeMargin && (
            <div className="flex items-start gap-2 rounded-xl bg-[#D96B6B]/10 border border-[#D96B6B]/30 px-3 py-2.5 text-xs text-[#D96B6B]">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Perhatian: Proyeksi margin negatif (rugi). Tinjau ulang harga jual, susut, atau biaya operasional sebelum menyepakati transaksi.
              </span>
            </div>
          )}

          <div className="pt-2">
            <label
              htmlFor="tx-notes"
              className="mb-1.5 block text-xs font-medium text-[#A9A59B]"
            >
              Catatan Tambahan (Opsional)
            </label>
            <textarea
              id="tx-notes"
              rows={2}
              disabled={isLockedTerminal}
              maxLength={FIELD_LIMITS.NOTES_MAX}
              value={form.notes}
              onChange={(e) => updateField('notes', e.target.value)}
              placeholder="Catatan pengiriman, termin pembayaran, atau kontak lapangan..."
              className="w-full rounded-xl bg-[#222222] border border-[#332C1E] px-3.5 py-2.5 text-sm text-[#F5F5F0] placeholder:text-[#A9A59B]/50 focus:border-[#D4AF37] focus:outline-none disabled:opacity-60 resize-none"
            />
          </div>
        </section>

        {/* Bottom Primary & Secondary Actions */}
        <div className="space-y-3 pt-2 pb-safe">
          <button
            type="button"
            disabled={saving || isLockedTerminal}
            onClick={handleSaveClick}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-3 font-display text-lg font-extrabold uppercase tracking-wider text-[#0D0D0D] hover:bg-[#E0C15A] active:scale-[0.99] transition-all disabled:opacity-50"
          >
            <Save className="h-5 w-5" />
            {saving
              ? 'Menyimpan...'
              : editingId
                ? 'Perbarui Transaksi & Hitung Margin'
                : 'Simpan Transaksi & Hitung Margin'}
          </button>

          <button
            type="button"
            onClick={onOpenShareSheet}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/50 bg-[#171717] px-5 py-2.5 text-sm font-bold text-[#E0C15A] hover:bg-[#D4AF37]/10 transition-colors"
          >
            <Share2 className="h-4 w-4" />
            Bagikan Ringkasan via WhatsApp
          </button>
        </div>
      </main>

      <StatusPickerModal
        open={statusModalOpen}
        currentStatus={form.status}
        onSelect={(status) => updateField('status', status)}
        onClose={() => setStatusModalOpen(false)}
      />
    </div>
  );
};
