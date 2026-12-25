import assert from "node:assert/strict";
import test from "node:test";
import { evaluateCompatibility } from "../lib/ecosystem/matching-engine";
import { estimateProductManufacturingCost } from "../lib/ecosystem/cost-calculator";
import {
  computeDefectRatePct,
  validateCapacityAvailability,
} from "../lib/ecosystem/capacity-check";

test("Collective matching: exact compatible hoodies score >= 85", () => {
  const res = evaluateCompatibility(
    {
      id: "1",
      productCategory: "Hoodies",
      productModel: "Heavyweight Hoodie",
      fabricType: "Cotton Fleece",
      fabricComposition: "80% Cotton 20% Polyester",
      fabricWeightGsm: 380,
      colors: "Black, Navy",
      sizes: "M, L, XL",
      manufacturingTechnique: "Cut and Sew",
      printingEmbroidery: "Embroidery",
      requiredDeliveryDate: "2026-06-15",
    },
    {
      id: "2",
      productCategory: "Hoodies",
      productModel: "Heavyweight Hoodie",
      fabricType: "Cotton Fleece",
      fabricComposition: "80% Cotton 20% Polyester",
      fabricWeightGsm: 390,
      colors: "Black, Navy",
      sizes: "M, L, XL",
      manufacturingTechnique: "Cut and Sew",
      printingEmbroidery: "Embroidery",
      requiredDeliveryDate: "2026-06-20",
    },
  );
  assert.ok(res.score >= 85, `Expected >= 85, got ${res.score}`);
  assert.equal(res.level, "EXACT");
});

test("Collective matching: different categories are strictly INCOMPATIBLE", () => {
  const res = evaluateCompatibility(
    { id: "1", productCategory: "Hoodies", productModel: "Zip Hoodie" },
    { id: "2", productCategory: "Shorts", productModel: "Zip Shorts" },
  );
  assert.equal(res.score, 0);
  assert.equal(res.level, "INCOMPATIBLE");
});

test("Product cost estimator uses exact BigInt math with waste allowance", () => {
  const breakdown = estimateProductManufacturingCost({
    plannedQuantity: 100,
    fabricConsumptionPerUnit: "1.50",
    fabricUnitPrice: "100.00", // 150.00 per unit => 15000.00 total
    cuttingCostPerUnit: "10.00", // 1000.00
    sewingCostPerUnit: "40.00",  // 4000.00
    wasteAllowancePct: 10,       // +2000.00 => 22000.00 total => 220.00/unit
  });
  assert.equal(breakdown.fabricCostTotal, "15000.00");
  assert.equal(breakdown.laborAndProcessTotal, "5000.00");
  assert.equal(breakdown.wasteAllowanceAmount, "2000.00");
  assert.equal(breakdown.totalEstimatedCost, "22000.00");
  assert.equal(breakdown.estimatedUnitCost, "220.00");
});

test("Capacity validation prevents double booking and blocked slots", () => {
  const ok = validateCapacityAvailability({
    slotType: "AVAILABLE",
    totalCapacity: 500,
    bookedCapacity: 200,
    reservedCapacity: 100,
    requestedQuantity: 150,
  });
  assert.equal(ok.ok, true);
  if (ok.ok) assert.equal(ok.remainingAfter, 50);

  const over = validateCapacityAvailability({
    slotType: "AVAILABLE",
    totalCapacity: 500,
    bookedCapacity: 400,
    reservedCapacity: 50,
    requestedQuantity: 100,
  });
  assert.equal(over.ok, false);

  const blocked = validateCapacityAvailability({
    slotType: "MAINTENANCE",
    totalCapacity: 500,
    bookedCapacity: 0,
    reservedCapacity: 0,
    requestedQuantity: 10,
  });
  assert.equal(blocked.ok, false);
});

test("QaaS defect rate calculation handles exact percentages", () => {
  assert.equal(computeDefectRatePct(3, 100), "3.00");
  assert.equal(computeDefectRatePct(0, 50), "0.00");
  assert.equal(computeDefectRatePct(5, 0), "0.00");
});
