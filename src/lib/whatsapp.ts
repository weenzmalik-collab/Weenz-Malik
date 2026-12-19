import type { TransactionFormData } from '../types/trading';
import { calculateTransactionMargins } from './calculations';
import {
  buildGoogleMapsUrl,
  formatNumberID,
  formatRupiah,
} from './formatters';

export type ShareMode = 'internal' | 'external';

export function buildWhatsAppSummary(
  form: TransactionFormData,
  mode: ShareMode
): string {
  const { summary, expenseDetails } = calculateTransactionMargins(form);
  const mapsUrl = buildGoogleMapsUrl(form.coordinates);
  const title = form.name.trim() || 'Transaksi Komoditas';
  const unit = form.primaryUnit;

  if (mode === 'external') {
    const lines = [
      `*PENAWARAN BARANG — ${title.toUpperCase()}*`,
      '',
      `Volume Tersedia: *${formatNumberID(summary.effectiveSellQty)} ${unit}*`,
      `Harga Satuan: *${formatRupiah(form.sellPricePerUnit)} / ${unit}*`,
      `Total Nilai: *${formatRupiah(summary.totalSell)}*`,
      `Status: ${form.status}`,
    ];
    if (form.coordinates.trim()) {
      lines.push(`Koordinat Muat: ${form.coordinates.trim()}`);
      if (mapsUrl) {
        lines.push(`Peta Lokasi: ${mapsUrl}`);
      }
    }
    if (form.notes.trim()) {
      lines.push('', `Catatan: ${form.notes.trim()}`);
    }
    lines.push('', 'Silakan hubungi kami untuk konfirmasi jadwal muat.');
    return lines.join('\n');
  }

  // Internal summary with full cost, supplier, partner, and net margin breakdown
  const expenseLines = form.expenses
    .filter((e) => e.name.trim() || e.rate > 0)
    .map((e) => {
      const detail = expenseDetails[e.id];
      const sub = detail ? detail.subtotal : 0;
      const label = e.name.trim() || 'Biaya Lain';
      return `- ${label} (${e.basis}): ${formatRupiah(sub)}`;
    });

  const lines = [
    `*RINGKASAN INTERNAL — ${title.toUpperCase()}*`,
    `Status: ${form.status}`,
    `Sumber Barang: ${form.source.trim() || '-'}`,
    `Koordinat: ${form.coordinates.trim() || '-'}`,
  ];

  if (mapsUrl) {
    lines.push(`Peta: ${mapsUrl}`);
  }

  lines.push(
    '',
    '*VOLUME & HARGA*',
    `Jumlah Beli: ${formatNumberID(form.quantity)} ${unit}`,
    ...(form.conversionEnabled && form.shrinkagePercent > 0
      ? [
          `Susut/Reject: ${formatNumberID(form.shrinkagePercent)}%`,
          `Volume Efektif Jual: ${formatNumberID(summary.effectiveSellQty)} ${unit}`,
        ]
      : []),
    `Harga Beli: ${formatRupiah(form.buyPricePerUnit)}/${unit} (Total ${formatRupiah(summary.totalBuy)})`,
    `Harga Jual: ${formatRupiah(form.sellPricePerUnit)}/${unit} (Total ${formatRupiah(summary.totalSell)})`,
    '',
    '*BIAYA LAIN-LAIN*',
    ...(expenseLines.length > 0 ? expenseLines : ['- Tidak ada biaya tambahan']),
    `Total Biaya Lain: ${formatRupiah(summary.totalExpenses)}`,
    '',
    '*RINGKASAN MARGIN*',
    `Margin Kotor: ${formatRupiah(summary.grossMargin)}`,
    `Margin Bersih Total: ${formatRupiah(summary.netMarginTotal)}`,
    `Margin per ${unit}: ${formatRupiah(summary.marginPerUnit)}`
  );

  if (form.partner.enabled) {
    const schemeNote =
      form.partner.scheme === 'Persentase'
        ? `${formatNumberID(form.partner.percentage)}%`
        : form.partner.scheme === 'Per Unit'
          ? `${formatRupiah(form.partner.unitAmount)}/${unit}`
          : 'Lump Sum';
    lines.push(
      `Bagian Partner (${form.partner.name.trim() || 'Partner'} · ${schemeNote}): ${formatRupiah(summary.partnerShare)}`
    );
  }

  lines.push(`*NET MARGIN ANDA: ${formatRupiah(summary.yourNetMargin)}*`);

  if (form.notes.trim()) {
    lines.push('', `Catatan: ${form.notes.trim()}`);
  }

  return lines.join('\n');
}

export function buildWhatsAppHref(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
