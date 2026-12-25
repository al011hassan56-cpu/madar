import { minorToFixedString, parseMoneyToMinor } from "@/lib/money";

export type ProductCostInputs = {
  plannedQuantity: number;
  fabricConsumptionPerUnit?: string; // meters or kg per unit
  fabricUnitPrice?: string;          // EGP per meter or kg
  cuttingCostPerUnit?: string;
  sewingCostPerUnit?: string;
  printingCostPerUnit?: string;
  embroideryCostPerUnit?: string;
  trimsCostPerUnit?: string;
  labelsCostPerUnit?: string;
  packagingCostPerUnit?: string;
  finishingCostPerUnit?: string;
  transportTotal?: string;
  otherExpensesTotal?: string;
  wasteAllowancePct?: number; // e.g. 5 for 5%
};

export type ProductCostBreakdown = {
  plannedQuantity: number;
  fabricCostTotal: string;
  laborAndProcessTotal: string;
  trimsAndPackagingTotal: string;
  logisticsAndOtherTotal: string;
  wasteAllowanceAmount: string;
  totalEstimatedCost: string;
  estimatedUnitCost: string;
};

function safeMinor(raw: string | undefined): bigint {
  if (!raw) return BigInt(0);
  const cleaned = raw.trim().replace(/,/g, "");
  if (!cleaned) return BigInt(0);
  try {
    const val = parseMoneyToMinor(cleaned);
    return val > BigInt(0) ? val : BigInt(0);
  } catch {
    return BigInt(0);
  }
}

/**
 * Pure BigInt dynamic cost estimation engine for Standardized Product Library.
 * Distinguishes configured estimated costs from confirmed quotes & actuals.
 * Zero IEEE-754 Float arithmetic is used for any monetary amount.
 */
export function estimateProductManufacturingCost(
  input: ProductCostInputs,
): ProductCostBreakdown {
  const qty = Number.isInteger(input.plannedQuantity) && input.plannedQuantity > 0
    ? input.plannedQuantity
    : 0;
  const qtyBig = BigInt(qty);

  // fabricConsumptionPerUnit (2 decimals) * fabricUnitPrice (2 decimals) = 4 decimals -> divide by 100
  const fabricConsMinor = safeMinor(input.fabricConsumptionPerUnit);
  const fabricPriceMinor = safeMinor(input.fabricUnitPrice);
  const fabricPerUnitMinor = (fabricConsMinor * fabricPriceMinor) / BigInt(100);
  const fabricTotalMinor = fabricPerUnitMinor * qtyBig;

  const processPerUnitMinor =
    safeMinor(input.cuttingCostPerUnit) +
    safeMinor(input.sewingCostPerUnit) +
    safeMinor(input.printingCostPerUnit) +
    safeMinor(input.embroideryCostPerUnit) +
    safeMinor(input.finishingCostPerUnit);
  const processTotalMinor = processPerUnitMinor * qtyBig;

  const trimsPerUnitMinor =
    safeMinor(input.trimsCostPerUnit) +
    safeMinor(input.labelsCostPerUnit) +
    safeMinor(input.packagingCostPerUnit);
  const trimsTotalMinor = trimsPerUnitMinor * qtyBig;

  const logisticsTotalMinor =
    safeMinor(input.transportTotal) + safeMinor(input.otherExpensesTotal);

  const subtotalMinor =
    fabricTotalMinor + processTotalMinor + trimsTotalMinor + logisticsTotalMinor;

  const wastePct =
    typeof input.wasteAllowancePct === "number" &&
    Number.isFinite(input.wasteAllowancePct) &&
    input.wasteAllowancePct > 0
      ? Math.min(50, input.wasteAllowancePct)
      : 0;
  const wasteBps = BigInt(Math.round(wastePct * 100));
  const wasteMinor = (subtotalMinor * wasteBps) / BigInt(10000);

  const totalMinor = subtotalMinor + wasteMinor;
  const unitMinor = qty > 0 ? totalMinor / qtyBig : BigInt(0);

  return {
    plannedQuantity: qty,
    fabricCostTotal: minorToFixedString(fabricTotalMinor),
    laborAndProcessTotal: minorToFixedString(processTotalMinor),
    trimsAndPackagingTotal: minorToFixedString(trimsTotalMinor),
    logisticsAndOtherTotal: minorToFixedString(logisticsTotalMinor),
    wasteAllowanceAmount: minorToFixedString(wasteMinor),
    totalEstimatedCost: minorToFixedString(totalMinor),
    estimatedUnitCost: minorToFixedString(unitMinor),
  };
}
