import React, { useMemo, useRef, useState } from 'react';
import {
  Copy,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  TransactionRecord,
  TransactionStatus,
} from '../types/trading';
import { STATUS_OPTIONS } from '../types/trading';
import {
  formatDateID,
  formatNumberID,
  formatRupiah,
} from '../lib/formatters';

interface TransactionListViewProps {
  records: TransactionRecord[];
  loading: boolean;
  autoFocusSearch?: boolean;
  onNewTransaction: () => void;
  onEdit: (record: TransactionRecord) => void;
  onDuplicate: (record: TransactionRecord) => void;
  onRequestDelete: (record: TransactionRecord) => void;
}

const FILTER_OPTIONS: ('Semua' | TransactionStatus)[] = [
  'Semua',
  ...STATUS_OPTIONS,
];

export const TransactionListView: React.FC<TransactionListViewProps> = ({
  records,
  loading,
  autoFocusSearch = false,
  onNewTransaction,
  onEdit,
  onDuplicate,
  onRequestDelete,
}) => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | TransactionStatus>(
    'Semua'
  );
  const searchRef = useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (autoFocusSearch) {
      searchRef.current?.focus();
    }
  }, [autoFocusSearch]);

  const kpis = useMemo(() => {
    const activeCount = records.filter(
      (r) => r.status === 'Transaksi Aktif'
    ).length;
    const totalRevenue = records
      .filter((r) => r.status !== 'Batal')
      .reduce((acc, r) => acc + (r.summary?.totalSell ?? 0), 0);
    const totalNetMargin = records
      .filter((r) => r.status !== 'Batal')
      .reduce((acc, r) => acc + (r.summary?.yourNetMargin ?? 0), 0);
    return { activeCount, totalRevenue, totalNetMargin };
  }, [records]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((r) => {
      if (statusFilter !== 'Semua' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.source.toLowerCase().includes(q) ||
        r.partner.name.toLowerCase().includes(q)
      );
    });
  }, [records, query, statusFilter]);

  return (
    <div className="flex flex-col pb-24">
      <header className="sticky top-0 z-30 bg-[#0D0D0D]/95 backdrop-blur-md border-b border-[#332C1E]/80 pt-safe px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-extrabold uppercase leading-none tracking-wide text-[#FFFFFF]">
              Daftar Transaksi
            </h1>
            <p className="mt-0.5 text-xs text-[#A9A59B]">
              {records.length} catatan tersimpan
            </p>
          </div>
          <button
            type="button"
            onClick={onNewTransaction}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#D4AF37] px-3.5 text-xs font-bold text-[#0D0D0D] hover:bg-[#E0C15A] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Transaksi Baru
          </button>
        </div>
      </header>

      <main className="px-4 pt-4 space-y-4">
        {/* Summary KPI Strip */}
        <section className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[#171717] border border-[#332C1E] p-3.5">
            <div className="text-[11px] font-medium text-[#A9A59B]">
              Transaksi Aktif
            </div>
            <div className="mt-1 font-display text-3xl font-extrabold text-[#FFFFFF] tabular-nums">
              {kpis.activeCount}
            </div>
          </div>
          <div className="rounded-2xl bg-[#171717] border border-[#332C1E] p-3.5">
            <div className="text-[11px] font-medium text-[#A9A59B]">
              Total Omzet
            </div>
            <div className="mt-1.5 text-sm font-bold text-[#F5F5F0] tabular-nums truncate">
              {formatRupiah(kpis.totalRevenue)}
            </div>
          </div>
          <div className="col-span-2 rounded-2xl bg-[#D4AF37]/12 border border-[#D4AF37]/50 p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-[#E0C15A]">
                Total Net Margin Anda
              </div>
              <div className="text-[11px] text-[#A9A59B]">
                Tidak termasuk transaksi dibatalkan
              </div>
            </div>
            <div
              className={`font-display text-2xl sm:text-3xl font-extrabold tabular-nums ${
                kpis.totalNetMargin < 0 ? 'text-[#D96B6B]' : 'text-[#D4AF37]'
              }`}
            >
              {formatRupiah(kpis.totalNetMargin)}
            </div>
          </div>
        </section>

        {/* Search Input */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A9A59B]" />
          <input
            ref={searchRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama transaksi, supplier, atau partner..."
            className="min-h-[46px] w-full rounded-xl bg-[#171717] border border-[#332C1E] pl-10 pr-10 text-sm text-[#F5F5F0] placeholder:text-[#A9A59B]/60 focus:border-[#D4AF37] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Hapus pencarian"
              className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-[#A9A59B] hover:text-[#F5F5F0]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Status Filter Pills */}
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4">
          {FILTER_OPTIONS.map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`min-h-[38px] rounded-full border px-3.5 text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#D4AF37] border-[#D4AF37] text-[#0D0D0D]'
                    : 'bg-[#171717] border-[#332C1E] text-[#A9A59B] hover:text-[#F5F5F0]'
                }`}
              >
                {status}
              </button>
            );
          })}
        </div>

        {/* Transaction Cards */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-32 rounded-2xl bg-[#171717] border border-[#332C1E] animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl bg-[#171717] border border-[#332C1E] p-8 text-center">
            <h3 className="font-display text-xl font-bold uppercase text-[#FFFFFF]">
              Belum Ada Transaksi Cocok
            </h3>
            <p className="mt-1.5 text-xs text-[#A9A59B]">
              {records.length === 0
                ? 'Mulai catat pembelian, biaya operasional, dan estimasi margin pertama Anda.'
                : 'Ubah kata kunci pencarian atau pilih filter status lain.'}
            </p>
            <button
              type="button"
              onClick={onNewTransaction}
              className="mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-5 text-sm font-bold text-[#0D0D0D] hover:bg-[#E0C15A]"
            >
              <Plus className="h-4 w-4" />
              Buat Transaksi Baru
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => {
              const neg = (item.summary?.yourNetMargin ?? 0) < 0;
              return (
                <article
                  key={item.id}
                  className="rounded-2xl bg-[#171717] border border-[#332C1E] p-4 space-y-3 transition-colors hover:border-[#D4AF37]/40"
                >
                  <button
                    type="button"
                    onClick={() => onEdit(item)}
                    className="w-full text-left"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-xl font-bold leading-tight text-[#FFFFFF]">
                        {item.name}
                      </h3>
                      <span
                        className={`shrink-0 text-[11px] font-bold ${
                          item.status === 'Batal'
                            ? 'text-[#D96B6B]'
                            : item.status === 'Selesai'
                              ? 'text-[#E0C15A]'
                              : 'text-[#D4AF37]'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#A9A59B]">
                      <span>{item.source || 'Tanpa sumber'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDateID(item.updatedAtMs)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {formatNumberID(item.quantity)} {item.primaryUnit}
                      </span>
                    </div>

                    <div className="mt-3 pt-3 border-t border-[#332C1E]/70 flex items-baseline justify-between gap-2">
                      <span className="text-xs font-medium text-[#A9A59B]">
                        Net Margin Anda
                        {item.partner.enabled && item.partner.name
                          ? ` (${item.partner.name})`
                          : ''}
                      </span>
                      <span
                        className={`font-display text-2xl font-extrabold tabular-nums ${
                          neg ? 'text-[#D96B6B]' : 'text-[#D4AF37]'
                        }`}
                      >
                        {formatRupiah(item.summary?.yourNetMargin ?? 0)}
                      </span>
                    </div>
                  </button>

                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onEdit(item)}
                      className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#222222] border border-[#332C1E] text-xs font-semibold text-[#F5F5F0] hover:border-[#D4AF37]/50"
                    >
                      <Pencil className="h-3.5 w-3.5 text-[#D4AF37]" />
                      Buka
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicate(item)}
                      className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#222222] border border-[#332C1E] text-xs font-semibold text-[#F5F5F0] hover:border-[#D4AF37]/50"
                    >
                      <Copy className="h-3.5 w-3.5 text-[#E0C15A]" />
                      Duplikat
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDelete(item)}
                      className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#222222] border border-[#332C1E] text-xs font-semibold text-[#D96B6B] hover:bg-[#D96B6B]/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
