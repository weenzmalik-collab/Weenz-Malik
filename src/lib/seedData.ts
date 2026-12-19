import type {
  ExpenseTemplate,
  TransactionFormData,
  TransactionRecord,
} from '../types/trading';
import { calculateTransactionMargins } from './calculations';

export const EMPTY_TRANSACTION_FORM: TransactionFormData = {
  name: '',
  source: '',
  coordinates: '',
  status: 'Survei',
  primaryUnit: 'Pcs',
  quantity: 0,
  buyPricePerUnit: 0,
  sellPricePerUnit: 0,
  conversionEnabled: false,
  avgWeightKgPerPcs: 0,
  shrinkagePercent: 0,
  expenses: [
    {
      id: 'exp_default_1',
      name: 'Angkut Truk',
      basis: 'Lump Sum',
      rate: 0,
    },
  ],
  partner: {
    enabled: false,
    name: '',
    scheme: 'Persentase',
    percentage: 40,
    unitAmount: 0,
    lumpSumAmount: 0,
  },
  notes: '',
};

export function createSeedTransactions(ownerId: string): TransactionRecord[] {
  const now = Date.now();

  const bricksForm: TransactionFormData = {
    name: 'Pengadaan Batubata Press - 10.000 Pcs',
    source: 'Lio Bata H. Jajang, Garut',
    coordinates: '-7.2278, 107.9086',
    status: 'Transaksi Aktif',
    primaryUnit: 'Pcs',
    quantity: 10000,
    buyPricePerUnit: 450,
    sellPricePerUnit: 750,
    conversionEnabled: false,
    avgWeightKgPerPcs: 1.8,
    shrinkagePercent: 0,
    expenses: [
      {
        id: 'exp_bata_1',
        name: 'Angkut Truk',
        basis: 'Lump Sum',
        rate: 750000,
      },
      {
        id: 'exp_bata_2',
        name: 'Bongkar Muat',
        basis: 'Lump Sum',
        rate: 300000,
      },
      {
        id: 'exp_bata_3',
        name: 'Koordinasi Lapangan',
        basis: 'Lump Sum',
        rate: 150000,
      },
    ],
    partner: {
      enabled: true,
      name: 'CV. Jaya Mandiri',
      scheme: 'Persentase',
      percentage: 40,
      unitAmount: 0,
      lumpSumAmount: 0,
    },
    notes: 'Pengiriman tahap 1 ke proyek Bandung Selatan.',
  };

  const tiresForm: TransactionFormData = {
    name: 'Pengadaan Ban Bekas Sortir - 12 Ton',
    source: 'Gudang Limbah Karet, Bekasi',
    coordinates: '-6.2383, 106.9756',
    status: 'Negosiasi',
    primaryUnit: 'Ton',
    quantity: 12,
    buyPricePerUnit: 1350000,
    sellPricePerUnit: 1850000,
    conversionEnabled: true,
    avgWeightKgPerPcs: 0,
    shrinkagePercent: 3,
    expenses: [
      {
        id: 'exp_ban_1',
        name: 'Ongkos Angkut Tronton',
        basis: 'Per Ton',
        rate: 145000,
      },
      {
        id: 'exp_ban_2',
        name: 'Timbang & Sortir',
        basis: 'Per Ton',
        rate: 35000,
      },
      {
        id: 'exp_ban_3',
        name: 'Administrasi Jalan',
        basis: 'Lump Sum',
        rate: 250000,
      },
    ],
    partner: {
      enabled: false,
      name: '',
      scheme: 'Persentase',
      percentage: 0,
      unitAmount: 0,
      lumpSumAmount: 0,
    },
    notes: 'Estimasi susut kotoran & kawat sekitar 3%.',
  };

  return [
    {
      ...bricksForm,
      id: 'seed_batubata_10000',
      ownerId,
      summary: calculateTransactionMargins(bricksForm).summary,
      createdAtMs: now - 1000 * 60 * 60 * 26,
      updatedAtMs: now - 1000 * 60 * 60 * 3,
    },
    {
      ...tiresForm,
      id: 'seed_ban_bekas_12ton',
      ownerId,
      summary: calculateTransactionMargins(tiresForm).summary,
      createdAtMs: now - 1000 * 60 * 60 * 72,
      updatedAtMs: now - 1000 * 60 * 60 * 12,
    },
  ];
}

export function createSeedTemplates(ownerId: string): ExpenseTemplate[] {
  const now = Date.now();
  return [
    {
      id: 'tpl_batubata_standar',
      ownerId,
      name: 'Operasional Batubata Press',
      commodityType: 'Batubata',
      items: [
        { id: 'tpl_b1', name: 'Angkut Truk', basis: 'Lump Sum', rate: 750000 },
        { id: 'tpl_b2', name: 'Bongkar Muat', basis: 'Lump Sum', rate: 300000 },
        {
          id: 'tpl_b3',
          name: 'Koordinasi Lapangan',
          basis: 'Lump Sum',
          rate: 150000,
        },
      ],
      createdAtMs: now - 1000 * 60 * 60 * 96,
      updatedAtMs: now - 1000 * 60 * 60 * 96,
    },
    {
      id: 'tpl_ban_bekas_ton',
      ownerId,
      name: 'Operasional Ban Bekas (Ton)',
      commodityType: 'Ban Bekas',
      items: [
        {
          id: 'tpl_t1',
          name: 'Ongkos Angkut Tronton',
          basis: 'Per Ton',
          rate: 145000,
        },
        { id: 'tpl_t2', name: 'Timbang & Sortir', basis: 'Per Ton', rate: 35000 },
        {
          id: 'tpl_t3',
          name: 'Administrasi Jalan',
          basis: 'Lump Sum',
          rate: 250000,
        },
      ],
      createdAtMs: now - 1000 * 60 * 60 * 90,
      updatedAtMs: now - 1000 * 60 * 60 * 90,
    },
  ];
}
