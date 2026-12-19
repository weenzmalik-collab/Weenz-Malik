import type {
  ExpenseBasis,
  ExpenseItem,
  MarginSummary,
  PrimaryUnit,
  TransactionFormData,
} from '../types/trading';

function safeNum(val: number): number {
  return Number.isFinite(val) && val >= 0 ? val : 0;
}

export interface ExpenseCalculationDetail {
  id: string;
  subtotal: number;
  missingWeightConversion: boolean;
  unitMultiplier: number;
  multiplierLabel: string;
}

export function calculateExpenseDetail(
  item: ExpenseItem,
  quantity: number,
  primaryUnit: PrimaryUnit,
  avgWeightKgPerPcs: number
): ExpenseCalculationDetail {
  const qty = safeNum(quantity);
  const rate = safeNum(item.rate);
  const weightPerPcs = safeNum(avgWeightKgPerPcs);

  if (item.basis === 'Lump Sum') {
    return {
      id: item.id,
      subtotal: Math.round(rate),
      missingWeightConversion: false,
      unitMultiplier: 1,
      multiplierLabel: 'Paket tetap',
    };
  }

  const targetUnit = basisToUnit(item.basis);
  const conv = convertQuantity(qty, primaryUnit, targetUnit, weightPerPcs);

  if (conv.missingConversion) {
    return {
      id: item.id,
      subtotal: 0,
      missingWeightConversion: true,
      unitMultiplier: 0,
      multiplierLabel: 'Isi berat/Pcs',
    };
  }

  return {
    id: item.id,
    subtotal: Math.round(rate * conv.value),
    missingWeightConversion: false,
    unitMultiplier: conv.value,
    multiplierLabel: `${trimDecimals(conv.value)} ${targetUnit}`,
  };
}

function basisToUnit(basis: ExpenseBasis): PrimaryUnit {
  switch (basis) {
    case 'Per Pcs':
      return 'Pcs';
    case 'Per Kg':
      return 'Kg';
    case 'Per Ton':
      return 'Ton';
    default:
      return 'Pcs';
  }
}

function trimDecimals(val: number): string {
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 2,
  }).format(val);
}

export function convertQuantity(
  qty: number,
  from: PrimaryUnit,
  to: PrimaryUnit,
  avgWeightKgPerPcs: number
): { value: number; missingConversion: boolean } {
  const safeQty = safeNum(qty);
  if (from === to) return { value: safeQty, missingConversion: false };

  // Weight-to-weight conversions always exact (1 Ton = 1000 Kg)
  if (from === 'Ton' && to === 'Kg') {
    return { value: safeQty * 1000, missingConversion: false };
  }
  if (from === 'Kg' && to === 'Ton') {
    return { value: safeQty / 1000, missingConversion: false };
  }

  // Cross-unit conversions between Pcs and Kg/Ton require avgWeightKgPerPcs
  const kgPerPcs = safeNum(avgWeightKgPerPcs);
  if (kgPerPcs <= 0) {
    return { value: 0, missingConversion: true };
  }

  if (from === 'Pcs' && to === 'Kg') {
    return { value: safeQty * kgPerPcs, missingConversion: false };
  }
  if (from === 'Pcs' && to === 'Ton') {
    return { value: (safeQty * kgPerPcs) / 1000, missingConversion: false };
  }
  if (from === 'Kg' && to === 'Pcs') {
    return { value: safeQty / kgPerPcs, missingConversion: false };
  }
  if (from === 'Ton' && to === 'Pcs') {
    return { value: (safeQty * 1000) / kgPerPcs, missingConversion: false };
  }

  return { value: safeQty, missingConversion: false };
}

export interface FullCalculationResult {
  summary: MarginSummary;
  expenseDetails: Record<string, ExpenseCalculationDetail>;
  hasMissingWeightConversion: boolean;
  partnerFloorsToZero: boolean;
}

export function calculateTransactionMargins(
  form: Pick<
    TransactionFormData,
    | 'primaryUnit'
    | 'quantity'
    | 'buyPricePerUnit'
    | 'sellPricePerUnit'
    | 'conversionEnabled'
    | 'avgWeightKgPerPcs'
    | 'shrinkagePercent'
    | 'expenses'
    | 'partner'
  >
): FullCalculationResult {
  const qtyBeli = safeNum(form.quantity);
  const buyPrice = safeNum(form.buyPricePerUnit);
  const sellPrice = safeNum(form.sellPricePerUnit);
  const rawShrink = form.conversionEnabled ? safeNum(form.shrinkagePercent) : 0;
  const shrinkagePercent = Math.min(100, Math.max(0, rawShrink));
  const avgWeight = form.conversionEnabled ? safeNum(form.avgWeightKgPerPcs) : 0;

  const totalBuy = Math.round(qtyBeli * buyPrice);
  const effectiveSellQty = qtyBeli * (1 - shrinkagePercent / 100);
  const totalSell = Math.round(effectiveSellQty * sellPrice);

  let totalExpenses = 0;
  let hasMissingWeightConversion = false;
  const expenseDetails: Record<string, ExpenseCalculationDetail> = {};

  for (const item of form.expenses) {
    const detail = calculateExpenseDetail(
      item,
      qtyBeli,
      form.primaryUnit,
      avgWeight
    );
    expenseDetails[item.id] = detail;
    totalExpenses += detail.subtotal;
    if (detail.missingWeightConversion) {
      hasMissingWeightConversion = true;
    }
  }

  const grossMargin = totalSell - totalBuy;
  const netMarginTotal = grossMargin - totalExpenses;
  const marginPerUnit =
    effectiveSellQty > 0 ? netMarginTotal / effectiveSellQty : 0;

  let partnerShare = 0;
  let partnerFloorsToZero = false;

  if (form.partner.enabled) {
    if (form.partner.scheme === 'Persentase') {
      const pct = Math.min(100, Math.max(0, safeNum(form.partner.percentage)));
      if (netMarginTotal <= 0) {
        partnerShare = 0;
        partnerFloorsToZero = true;
      } else {
        partnerShare = Math.round(netMarginTotal * (pct / 100));
      }
    } else if (form.partner.scheme === 'Per Unit') {
      partnerShare = Math.round(
        safeNum(form.partner.unitAmount) * effectiveSellQty
      );
    } else {
      partnerShare = Math.round(safeNum(form.partner.lumpSumAmount));
    }
  }

  const yourNetMargin = netMarginTotal - partnerShare;

  return {
    summary: {
      totalBuy,
      effectiveSellQty: Number.isFinite(effectiveSellQty)
        ? Number(effectiveSellQty.toFixed(4))
        : 0,
      totalSell,
      totalExpenses: Math.round(totalExpenses),
      grossMargin: Math.round(grossMargin),
      netMarginTotal: Math.round(netMarginTotal),
      marginPerUnit: Number.isFinite(marginPerUnit)
        ? Number(marginPerUnit.toFixed(2))
        : 0,
      partnerShare: Math.round(partnerShare),
      yourNetMargin: Math.round(yourNetMargin),
    },
    expenseDetails,
    hasMissingWeightConversion,
    partnerFloorsToZero,
  };
}
