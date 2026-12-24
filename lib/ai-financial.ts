import { minorToFixedString, parseMoneyToMinor } from "@/lib/money";

export type AiFinancialBreakdown = {
  targetQuantity: number;
  unitPrice: string;
  unitManufacturingCost: string;
  estimatedExpenses: string;
  totalManufacturingCost: string;
  totalProductionCost: string;
  totalSalesValue: string;
  expectedTotalProfit: string;
  unitTotalCost: string;
  unitProfit: string;
  marginOnCostPct: string | null;
  marginOnSalesPct: string | null;
};

function safeParseMinor(raw: string): bigint {
  const cleaned = raw.trim().replace(/,/g, "");
  if (!cleaned) return BigInt(0);
  try {
    const val = parseMoneyToMinor(cleaned);
    return val < BigInt(0) ? BigInt(0) : val;
  } catch {
    return BigInt(0);
  }
}

function formatRatioPct(numerator: bigint, denominator: bigint): string | null {
  if (denominator <= BigInt(0)) return null;
  // Exact 2-decimal percentage using BigInt (scaled by 10000).
  const scaled = (numerator * BigInt(10000)) / denominator;
  const isNegative = scaled < BigInt(0);
  const abs = isNegative ? -scaled : scaled;
  const whole = abs / BigInt(100);
  const frac = (abs % BigInt(100)).toString().padStart(2, "0");
  return `${isNegative ? "-" : ""}${whole.toString()}.${frac}`;
}

/**
 * Pure BigInt financial calculator for MADAR AI Order Intelligence.
 * Zero IEEE-754 Float arithmetic is used for any monetary amount.
 */
export function computeAiFinancialBreakdown(input: {
  targetQuantity: number;
  unitPrice: string;
  unitManufacturingCost: string;
  estimatedExpenses: string;
}): AiFinancialBreakdown {
  const qty =
    Number.isInteger(input.targetQuantity) && input.targetQuantity > 0
      ? input.targetQuantity
      : 0;
  const qtyBig = BigInt(qty);

  const unitPriceMinor = safeParseMinor(input.unitPrice);
  const unitMfgCostMinor = safeParseMinor(input.unitManufacturingCost);
  const extraExpMinor = safeParseMinor(input.estimatedExpenses);

  const totalMfgMinor = unitMfgCostMinor * qtyBig;
  const totalProdCostMinor = totalMfgMinor + extraExpMinor;
  const totalSalesMinor = unitPriceMinor * qtyBig;
  const expectedProfitMinor = totalSalesMinor - totalProdCostMinor;

  const unitTotalCostMinor = qty > 0 ? totalProdCostMinor / qtyBig : BigInt(0);
  const unitProfitMinor = qty > 0 ? expectedProfitMinor / qtyBig : BigInt(0);

  return {
    targetQuantity: qty,
    unitPrice: minorToFixedString(unitPriceMinor),
    unitManufacturingCost: minorToFixedString(unitMfgCostMinor),
    estimatedExpenses: minorToFixedString(extraExpMinor),
    totalManufacturingCost: minorToFixedString(totalMfgMinor),
    totalProductionCost: minorToFixedString(totalProdCostMinor),
    totalSalesValue: minorToFixedString(totalSalesMinor),
    expectedTotalProfit: minorToFixedString(expectedProfitMinor),
    unitTotalCost: minorToFixedString(unitTotalCostMinor),
    unitProfit: minorToFixedString(unitProfitMinor),
    marginOnCostPct: formatRatioPct(expectedProfitMinor, totalProdCostMinor),
    marginOnSalesPct: formatRatioPct(expectedProfitMinor, totalSalesMinor),
  };
}
