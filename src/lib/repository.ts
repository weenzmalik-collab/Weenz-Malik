import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreError';
import { calculateTransactionMargins } from './calculations';
import { createSeedTemplates, createSeedTransactions } from './seedData';
import type {
  ExpenseItem,
  ExpenseTemplate,
  TransactionFormData,
  TransactionRecord,
} from '../types/trading';
import { FIELD_LIMITS } from '../types/trading';
import { generateId } from './formatters';

const LOCAL_TX_KEY = 'transaksi_dagang_local_tx_v1';
const LOCAL_TPL_KEY = 'transaksi_dagang_local_tpl_v1';
const LOCAL_SEEDED_KEY = 'transaksi_dagang_local_seeded_v1';

export function sanitizeFormData(form: TransactionFormData): TransactionFormData {
  const safeExpenses: ExpenseItem[] = form.expenses
    .slice(0, FIELD_LIMITS.MAX_EXPENSE_ROWS)
    .map((e) => ({
      id: (e.id || generateId('exp')).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64),
      name: e.name.trim().slice(0, FIELD_LIMITS.EXPENSE_NAME_MAX),
      basis: e.basis,
      rate: Number.isFinite(e.rate) && e.rate >= 0 ? e.rate : 0,
    }));

  const shrinkage =
    form.conversionEnabled && Number.isFinite(form.shrinkagePercent)
      ? Math.min(100, Math.max(0, form.shrinkagePercent))
      : 0;

  return {
    name: form.name.trim().slice(0, FIELD_LIMITS.NAME_MAX),
    source: form.source.trim().slice(0, FIELD_LIMITS.SOURCE_MAX),
    coordinates: form.coordinates.trim().slice(0, FIELD_LIMITS.COORDS_MAX),
    status: form.status,
    primaryUnit: form.primaryUnit,
    quantity: Number.isFinite(form.quantity) && form.quantity >= 0 ? form.quantity : 0,
    buyPricePerUnit:
      Number.isFinite(form.buyPricePerUnit) && form.buyPricePerUnit >= 0
        ? form.buyPricePerUnit
        : 0,
    sellPricePerUnit:
      Number.isFinite(form.sellPricePerUnit) && form.sellPricePerUnit >= 0
        ? form.sellPricePerUnit
        : 0,
    conversionEnabled: Boolean(form.conversionEnabled),
    avgWeightKgPerPcs:
      form.conversionEnabled &&
      Number.isFinite(form.avgWeightKgPerPcs) &&
      form.avgWeightKgPerPcs >= 0
        ? form.avgWeightKgPerPcs
        : 0,
    shrinkagePercent: shrinkage,
    expenses: safeExpenses,
    partner: {
      enabled: Boolean(form.partner.enabled),
      name: form.partner.name.trim().slice(0, FIELD_LIMITS.PARTNER_NAME_MAX),
      scheme: form.partner.scheme,
      percentage: Math.min(
        100,
        Math.max(0, Number.isFinite(form.partner.percentage) ? form.partner.percentage : 0)
      ),
      unitAmount:
        Number.isFinite(form.partner.unitAmount) && form.partner.unitAmount >= 0
          ? form.partner.unitAmount
          : 0,
      lumpSumAmount:
        Number.isFinite(form.partner.lumpSumAmount) &&
        form.partner.lumpSumAmount >= 0
          ? form.partner.lumpSumAmount
          : 0,
    },
    notes: form.notes.trim().slice(0, FIELD_LIMITS.NOTES_MAX),
  };
}

function toMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (val && typeof val === 'object' && 'seconds' in val) {
    const secs = (val as { seconds: number }).seconds;
    if (Number.isFinite(secs)) return secs * 1000;
  }
  return Date.now();
}

// --- Local Storage Repository (Preview / Offline Fallback) ---
export function loadLocalTransactions(): TransactionRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_TX_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as TransactionRecord[];
      if (Array.isArray(parsed)) return parsed;
    }
    const alreadySeeded = localStorage.getItem(LOCAL_SEEDED_KEY) === 'true';
    if (!alreadySeeded) {
      const seeds = createSeedTransactions('local_preview');
      localStorage.setItem(LOCAL_TX_KEY, JSON.stringify(seeds));
      localStorage.setItem(LOCAL_TPL_KEY, JSON.stringify(createSeedTemplates('local_preview')));
      localStorage.setItem(LOCAL_SEEDED_KEY, 'true');
      return seeds;
    }
    return [];
  } catch {
    return createSeedTransactions('local_preview');
  }
}

export function saveLocalTransactions(records: TransactionRecord[]): void {
  try {
    localStorage.setItem(LOCAL_TX_KEY, JSON.stringify(records));
    localStorage.setItem(LOCAL_SEEDED_KEY, 'true');
  } catch {
    // ignore storage quota errors
  }
}

export function loadLocalTemplates(): ExpenseTemplate[] {
  try {
    const raw = localStorage.getItem(LOCAL_TPL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ExpenseTemplate[];
      if (Array.isArray(parsed)) return parsed;
    }
    const seeds = createSeedTemplates('local_preview');
    localStorage.setItem(LOCAL_TPL_KEY, JSON.stringify(seeds));
    return seeds;
  } catch {
    return createSeedTemplates('local_preview');
  }
}

export function saveLocalTemplates(templates: ExpenseTemplate[]): void {
  try {
    localStorage.setItem(LOCAL_TPL_KEY, JSON.stringify(templates));
  } catch {
    // ignore storage quota errors
  }
}

// --- Cloud Firestore Repository ---
export async function fetchCloudTransactions(
  uid: string
): Promise<TransactionRecord[]> {
  if (!db) return [];
  const path = 'transactions';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    const list: TransactionRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? uid),
        name: String(data.name ?? ''),
        source: String(data.source ?? ''),
        coordinates: String(data.coordinates ?? ''),
        status: data.status ?? 'Survei',
        primaryUnit: data.primaryUnit ?? 'Pcs',
        quantity: Number(data.quantity ?? 0),
        buyPricePerUnit: Number(data.buyPricePerUnit ?? 0),
        sellPricePerUnit: Number(data.sellPricePerUnit ?? 0),
        conversionEnabled: Boolean(data.conversionEnabled),
        avgWeightKgPerPcs: Number(data.avgWeightKgPerPcs ?? 0),
        shrinkagePercent: Number(data.shrinkagePercent ?? 0),
        expenses: Array.isArray(data.expenses) ? data.expenses : [],
        partner: data.partner ?? {
          enabled: false,
          name: '',
          scheme: 'Persentase',
          percentage: 40,
          unitAmount: 0,
          lumpSumAmount: 0,
        },
        summary: data.summary,
        notes: String(data.notes ?? ''),
        createdAtMs: toMs(data.createdAt),
        updatedAtMs: toMs(data.updatedAt),
      };
    });
    return list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCloudTransaction(
  uid: string,
  form: TransactionFormData,
  customId?: string
): Promise<TransactionRecord> {
  if (!db) throw new Error('Firestore belum siap.');
  const id = (customId || generateId('trx')).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const path = `transactions/${id}`;
  const clean = sanitizeFormData(form);
  const { summary } = calculateTransactionMargins(clean);
  const now = Date.now();

  try {
    await setDoc(doc(db, 'transactions', id), {
      ownerId: uid,
      ...clean,
      summary,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      ...clean,
      id,
      ownerId: uid,
      summary,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudTransaction(
  uid: string,
  id: string,
  form: TransactionFormData
): Promise<TransactionRecord> {
  if (!db) throw new Error('Firestore belum siap.');
  const path = `transactions/${id}`;
  const clean = sanitizeFormData(form);
  const { summary } = calculateTransactionMargins(clean);
  const now = Date.now();

  try {
    await updateDoc(doc(db, 'transactions', id), {
      ...clean,
      summary,
      updatedAt: serverTimestamp(),
    });
    return {
      ...clean,
      id,
      ownerId: uid,
      summary,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudTransaction(id: string): Promise<void> {
  if (!db) throw new Error('Firestore belum siap.');
  const path = `transactions/${id}`;
  try {
    await deleteDoc(doc(db, 'transactions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchCloudTemplates(
  uid: string
): Promise<ExpenseTemplate[]> {
  if (!db) return [];
  const path = 'expenseTemplates';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId ?? uid),
          name: String(data.name ?? ''),
          commodityType: String(data.commodityType ?? ''),
          items: Array.isArray(data.items) ? data.items : [],
          createdAtMs: toMs(data.createdAt),
          updatedAtMs: toMs(data.updatedAt),
        };
      })
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCloudTemplate(
  uid: string,
  name: string,
  commodityType: string,
  items: ExpenseItem[],
  existingId?: string
): Promise<ExpenseTemplate> {
  if (!db) throw new Error('Firestore belum siap.');
  const id = (existingId || generateId('tpl'))
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 128);
  const path = `expenseTemplates/${id}`;
  const cleanItems = items
    .slice(0, FIELD_LIMITS.MAX_EXPENSE_ROWS)
    .map((e) => ({
      id: (e.id || generateId('exp')).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64),
      name: e.name.trim().slice(0, FIELD_LIMITS.EXPENSE_NAME_MAX),
      basis: e.basis,
      rate: Number.isFinite(e.rate) && e.rate >= 0 ? e.rate : 0,
    }));
  const cleanName = name.trim().slice(0, FIELD_LIMITS.TEMPLATE_NAME_MAX) || 'Template Biaya';
  const cleanType = commodityType.trim().slice(0, FIELD_LIMITS.COMMODITY_TYPE_MAX);
  const now = Date.now();

  try {
    if (existingId) {
      await updateDoc(doc(db, 'expenseTemplates', id), {
        name: cleanName,
        commodityType: cleanType,
        items: cleanItems,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'expenseTemplates', id), {
        ownerId: uid,
        name: cleanName,
        commodityType: cleanType,
        items: cleanItems,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {
      id,
      ownerId: uid,
      name: cleanName,
      commodityType: cleanType,
      items: cleanItems,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(
      error,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function deleteCloudTemplate(id: string): Promise<void> {
  if (!db) throw new Error('Firestore belum siap.');
  const path = `expenseTemplates/${id}`;
  try {
    await deleteDoc(doc(db, 'expenseTemplates', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedCloudIfEmpty(
  uid: string
): Promise<{ transactions: TransactionRecord[]; templates: ExpenseTemplate[] }> {
  const seedTxs = createSeedTransactions(uid);
  const seedTpls = createSeedTemplates(uid);

  const savedTxs: TransactionRecord[] = [];
  for (const tx of seedTxs) {
    const saved = await createCloudTransaction(uid, tx, tx.id);
    savedTxs.push(saved);
  }
  const savedTpls: ExpenseTemplate[] = [];
  for (const tpl of seedTpls) {
    const saved = await saveCloudTemplate(
      uid,
      tpl.name,
      tpl.commodityType,
      tpl.items
    );
    savedTpls.push(saved);
  }
  return { transactions: savedTxs, templates: savedTpls };
}
