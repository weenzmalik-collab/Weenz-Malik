import type { ExpenseTemplate, TransactionRecord } from '../types/trading';

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value ?? '');
  if (str.includes('"') || str.includes(',') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportTransactionsToCSV(records: TransactionRecord[]): void {
  const headers = [
    'ID',
    'Tanggal Dibuat',
    'Nama Transaksi',
    'Sumber Barang',
    'Koordinat',
    'Status',
    'Satuan',
    'Jumlah Beli',
    'Susut (%)',
    'Jumlah Efektif Jual',
    'Harga Beli / Unit',
    'Total Beli',
    'Harga Jual / Unit',
    'Total Jual',
    'Total Biaya Lain',
    'Margin Kotor',
    'Margin Bersih Total',
    'Margin / Unit',
    'Pakai Partner',
    'Nama Partner',
    'Skema Partner',
    'Bagian Partner',
    'Net Margin Anda',
    'Catatan',
  ];

  const rows = records.map((r) => [
    r.id,
    new Date(r.createdAtMs).toISOString(),
    r.name,
    r.source,
    r.coordinates,
    r.status,
    r.primaryUnit,
    r.quantity,
    r.conversionEnabled ? r.shrinkagePercent : 0,
    r.summary.effectiveSellQty,
    r.buyPricePerUnit,
    r.summary.totalBuy,
    r.sellPricePerUnit,
    r.summary.totalSell,
    r.summary.totalExpenses,
    r.summary.grossMargin,
    r.summary.netMarginTotal,
    r.summary.marginPerUnit,
    r.partner.enabled ? 'Ya' : 'Tidak',
    r.partner.name,
    r.partner.scheme,
    r.summary.partnerShare,
    r.summary.yourNetMargin,
    r.notes,
  ]);

  const bom = '\uFEFF';
  const csv = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\r\n');

  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerDownload(
    bom + csv,
    `transaksi-dagang-${dateStamp}.csv`,
    'text/csv;charset=utf-8;'
  );
}

export function exportAllToJSON(
  records: TransactionRecord[],
  templates: ExpenseTemplate[]
): void {
  const payload = {
    app: 'Transaksi Dagang',
    exportedAt: new Date().toISOString(),
    transactions: records,
    expenseTemplates: templates,
  };
  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerDownload(
    JSON.stringify(payload, null, 2),
    `backup-transaksi-dagang-${dateStamp}.json`,
    'application/json;charset=utf-8;'
  );
}
