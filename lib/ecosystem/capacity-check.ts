export type CapacityAvailabilityInput = {
  slotType: string;
  totalCapacity: number;
  bookedCapacity: number;
  reservedCapacity: number;
  requestedQuantity: number;
};

export type CapacityValidationResult =
  | { ok: true; availableCapacity: number; remainingAfter: number }
  | { ok: false; availableCapacity: number; reason: string };

/**
 * Pure concurrency-safe capacity validation helper.
 * Must be executed inside a PostgreSQL transaction before updating CapacitySlot.
 */
export function validateCapacityAvailability(
  input: CapacityAvailabilityInput,
): CapacityValidationResult {
  const available = Math.max(
    0,
    input.totalCapacity - input.bookedCapacity - input.reservedCapacity,
  );

  if (input.slotType !== "AVAILABLE") {
    return {
      ok: false,
      availableCapacity: 0,
      reason: `الفترة غير متاحة للحجز (${input.slotType}).`,
    };
  }
  if (!Number.isInteger(input.requestedQuantity) || input.requestedQuantity <= 0) {
    return {
      ok: false,
      availableCapacity: available,
      reason: "الكمية المطلوبة يجب أن تكون عدداً صحيحاً موجباً.",
    };
  }
  if (input.requestedQuantity > available) {
    return {
      ok: false,
      availableCapacity: available,
      reason: `الطاقة المتاحة (${available}) غير كافية للكمية المطلوبة (${input.requestedQuantity}).`,
    };
  }

  return {
    ok: true,
    availableCapacity: available,
    remainingAfter: available - input.requestedQuantity,
  };
}

export function computeDefectRatePct(defectsFound: number, sampleSize: number): string {
  if (!Number.isFinite(sampleSize) || sampleSize <= 0 || defectsFound <= 0) {
    return "0.00";
  }
  const scaled = Math.min(10000, Math.round((defectsFound * 10000) / sampleSize));
  const whole = Math.floor(scaled / 100);
  const frac = String(scaled % 100).padStart(2, "0");
  return `${whole}.${frac}`;
}
