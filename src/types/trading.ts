export type TransactionStatus =
  | 'Survei'
  | 'Negosiasi'
  | 'Transaksi Aktif'
  | 'Selesai'
  | 'Batal';

export type PrimaryUnit = 'Pcs' | 'Kg' | 'Ton';

export type ExpenseBasis = 'Lump Sum' | 'Per Pcs' | 'Per Kg' | 'Per Ton';

export type PartnerScheme = 'Persentase' | 'Per Unit' | 'Lump Sum';

export interface ExpenseItem {
  id: string;
  name: string;
  basis: ExpenseBasis;
  rate: number;
}

export interface PartnerConfig {
  enabled: boolean;
  name: string;
  scheme: PartnerScheme;
  percentage: number;
  unitAmount: number;
  lumpSumAmount: number;
}

export interface MarginSummary {
  totalBuy: number;
  effectiveSellQty: number;
  totalSell: number;
  totalExpenses: number;
  grossMargin: number;
  netMarginTotal: number;
  marginPerUnit: number;
  partnerShare: number;
  yourNetMargin: number;
}

export interface TransactionFormData {
  name: string;
  source: string;
  coordinates: string;
  status: TransactionStatus;
  primaryUnit: PrimaryUnit;
  quantity: number;
  buyPricePerUnit: number;
  sellPricePerUnit: number;
  conversionEnabled: boolean;
  avgWeightKgPerPcs: number;
  shrinkagePercent: number;
  expenses: ExpenseItem[];
  partner: PartnerConfig;
  notes: string;
}

export interface TransactionRecord extends TransactionFormData {
  id: string;
  ownerId: string;
  summary: MarginSummary;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ExpenseTemplate {
  id: string;
  ownerId: string;
  name: string;
  commodityType: string;
  items: ExpenseItem[];
  createdAtMs: number;
  updatedAtMs: number;
}

export type AppView = 'form' | 'history' | 'settings';

export type SyncMode = 'cloud' | 'local';

export const STATUS_OPTIONS: TransactionStatus[] = [
  'Survei',
  'Negosiasi',
  'Transaksi Aktif',
  'Selesai',
  'Batal',
];

export const PRIMARY_UNITS: PrimaryUnit[] = ['Pcs', 'Kg', 'Ton'];

export const EXPENSE_BASES: ExpenseBasis[] = [
  'Lump Sum',
  'Per Pcs',
  'Per Kg',
  'Per Ton',
];

export const PARTNER_SCHEMES: PartnerScheme[] = [
  'Persentase',
  'Per Unit',
  'Lump Sum',
];

export const TERMINAL_STATUSES: TransactionStatus[] = ['Selesai', 'Batal'];

export const FIELD_LIMITS = {
  NAME_MAX: 160,
  SOURCE_MAX: 160,
  COORDS_MAX: 64,
  NOTES_MAX: 500,
  EXPENSE_NAME_MAX: 100,
  PARTNER_NAME_MAX: 120,
  TEMPLATE_NAME_MAX: 100,
  COMMODITY_TYPE_MAX: 60,
  MAX_EXPENSE_ROWS: 30,
} as const;
