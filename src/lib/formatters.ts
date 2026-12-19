export function formatRupiah(value: number, showSign = false): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  const absFormatted = new Intl.NumberFormat('id-ID').format(Math.abs(safe));
  if (safe < 0) return `-Rp ${absFormatted}`;
  if (showSign && safe > 0) return `+Rp ${absFormatted}`;
  return `Rp ${absFormatted}`;
}

export function formatNumberID(value: number, maxDecimals = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  }).format(safe);
}

export function parseIndonesianNumber(input: string): number {
  if (!input) return 0;
  const cleaned = input.replace(/[^\d.,-]/g, '');
  // If user enters Indonesian thousands dots with optional decimal comma
  const hasComma = cleaned.includes(',');
  let normalized = cleaned;
  if (hasComma) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else {
    normalized = cleaned.replace(/\./g, '');
  }
  const num = Number(normalized);
  return Number.isFinite(num) && num >= 0 ? num : 0;
}

export function formatInputInteger(value: number): string {
  if (!Number.isFinite(value) || value === 0) return '';
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

export function formatInputDecimal(value: number, maxDecimals = 3): string {
  if (!Number.isFinite(value) || value === 0) return '';
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  }).format(value);
}

export function formatDateID(timestampMs: number): string {
  if (!Number.isFinite(timestampMs) || timestampMs <= 0) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(timestampMs));
}

export function formatDateTimeID(timestampMs: number): string {
  if (!Number.isFinite(timestampMs) || timestampMs <= 0) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestampMs));
}

export function generateId(prefix = 'id'): string {
  const randomPart = Math.random().toString(36).slice(2, 10);
  const timePart = Date.now().toString(36);
  return `${prefix}_${timePart}_${randomPart}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function buildGoogleMapsUrl(coords: string): string | null {
  const trimmed = coords.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return `https://www.google.com/maps?q=${lat},${lng}`;
}
