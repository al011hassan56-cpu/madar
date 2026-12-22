import type { Locale } from "@/lib/i18n/config";

export const BASE_CURRENCY = "EGP" as const;
export const MONEY_SCALE = 2;
const SCALE_FACTOR = BigInt(100);
const DECIMAL_PATTERN = /^(-)?(0|[1-9]\d{0,15})(?:\.(\d{1,2}))?$/;

/**
 * Parses a decimal string into exact minor units (piasters) using BigInt.
 * No IEEE-754 Float arithmetic is used anywhere in financial calculations.
 */
export function parseMoneyToMinor(raw: string): bigint {
  const trimmed = raw.trim();
  const match = DECIMAL_PATTERN.exec(trimmed);
  if (!match) {
    throw new Error("Invalid Decimal(18,2) money value.");
  }
  const negative = match[1] === "-";
  const integerPart = match[2] ?? "0";
  const fractionPart = (match[3] ?? "").padEnd(MONEY_SCALE, "0");
  const minor = BigInt(integerPart) * SCALE_FACTOR + BigInt(fractionPart);
  return negative ? -minor : minor;
}

export function minorToFixedString(minor: bigint): string {
  const isNegative = minor < BigInt(0);
  const abs = isNegative ? -minor : minor;
  const whole = abs / SCALE_FACTOR;
  const frac = (abs % SCALE_FACTOR).toString().padStart(MONEY_SCALE, "0");
  return `${isNegative ? "-" : ""}${whole.toString()}.${frac}`;
}

export function addMoneyStrings(left: string, right: string): string {
  return minorToFixedString(parseMoneyToMinor(left) + parseMoneyToMinor(right));
}

export function subtractMoneyStrings(left: string, right: string): string {
  return minorToFixedString(parseMoneyToMinor(left) - parseMoneyToMinor(right));
}

export function sumMoneyStrings(values: readonly string[]): string {
  let total = BigInt(0);
  for (const val of values) {
    total += parseMoneyToMinor(val);
  }
  return minorToFixedString(total);
}

export function computeOrderFinancials(input: {
  targetQuantity: number;
  unitPrice: string;
  unitManufacturingCost: string;
  estimatedExpenses: string;
}): {
  totalBudget: string;
  totalEstimatedCost: string;
  estimatedGrossMargin: string;
} {
  const totalBudget = multiplyMoneyByQuantity(
    input.unitPrice,
    input.targetQuantity,
  );
  const unitCostMinor = parseMoneyToMinor(input.unitManufacturingCost);
  const mfgTotalMinor = unitCostMinor * BigInt(input.targetQuantity);
  const expensesMinor = parseMoneyToMinor(input.estimatedExpenses);
  const totalEstimatedCostMinor = mfgTotalMinor + expensesMinor;
  const grossMarginMinor =
    parseMoneyToMinor(totalBudget) - totalEstimatedCostMinor;

  return {
    totalBudget,
    totalEstimatedCost: minorToFixedString(totalEstimatedCostMinor),
    estimatedGrossMargin: minorToFixedString(grossMarginMinor),
  };
}

export function multiplyMoneyByQuantity(unitPrice: string, quantity: number): string {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new Error("Quantity must be a positive integer.");
  }
  return minorToFixedString(parseMoneyToMinor(unitPrice) * BigInt(quantity));
}

export function computePercentFloor(part: string, total: string): number {
  const totalMinor = parseMoneyToMinor(total);
  if (totalMinor <= BigInt(0)) {
    return 0;
  }
  const partMinor = parseMoneyToMinor(part);
  if (partMinor <= BigInt(0)) {
    return 0;
  }
  const pct = (partMinor * BigInt(100)) / totalMinor;
  if (pct >= BigInt(100)) {
    return 100;
  }
  return Number(pct);
}

export function formatMoneyEgp(value: string, locale: Locale): string {
  const fixed = minorToFixedString(parseMoneyToMinor(value));
  const isNegative = fixed.startsWith("-");
  const unsigned = isNegative ? fixed.slice(1) : fixed;
  const parts = unsigned.split(".");
  const integerPart = parts[0] ?? "0";
  const fractionPart = parts[1] ?? "00";
  const grouped = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const signed = `${isNegative ? "-" : ""}${grouped}.${fractionPart}`;
  return locale === "ar" ? `${signed} ج.م` : `${BASE_CURRENCY} ${signed}`;
}

export function decimalLikeToString(value: { toString(): string } | null | undefined): string {
  if (!value) {
    return "0.00";
  }
  return minorToFixedString(parseMoneyToMinor(value.toString()));
}
