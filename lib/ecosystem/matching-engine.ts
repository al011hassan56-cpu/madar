export type MatchableRequest = {
  id: string;
  productCategory: string;
  productModel: string;
  fabricType?: string | null;
  fabricComposition?: string | null;
  fabricWeightGsm?: number | null;
  colors?: string | null;
  sizes?: string | null;
  manufacturingTechnique?: string | null;
  printingEmbroidery?: string | null;
  requiredDeliveryDate?: Date | string | null;
  allowsSubstitutions?: boolean;
};

export type MatchingWeights = {
  category: number;
  model: number;
  fabricType: number;
  composition: number;
  gsm: number;
  color: number;
  sizes: number;
  technique: number;
  customization: number;
  schedule: number;
};

export const DEFAULT_MATCHING_WEIGHTS: MatchingWeights = {
  category: 22,
  model: 18,
  fabricType: 15,
  composition: 10,
  gsm: 10,
  color: 6,
  sizes: 5,
  technique: 5,
  customization: 4,
  schedule: 5,
};

export type CompatibilityLevel =
  | "EXACT"
  | "COMPATIBLE_SUBSTITUTION"
  | "INCOMPATIBLE";

export type MatchResult = {
  score: number;
  level: CompatibilityLevel;
  matchedFactors: string[];
  mismatchedFactors: string[];
};

function norm(s: string | null | undefined): string {
  return (s ?? "").trim().toLowerCase();
}

function tokenOverlap(a: string | null | undefined, b: string | null | undefined): number {
  const tokensA = norm(a).split(/[,/|،\s]+/).filter(Boolean);
  const tokensB = norm(b).split(/[,/|،\s]+/).filter(Boolean);
  if (tokensA.length === 0 || tokensB.length === 0) return 0;
  const setB = new Set(tokensB);
  const common = tokensA.filter((t) => setB.has(t)).length;
  return common / Math.max(tokensA.length, tokensB.length);
}

/**
 * Weighted compatibility scoring engine (0-100) for MADAR Collective Production.
 * Distinguishes EXACT, COMPATIBLE_SUBSTITUTION, and INCOMPATIBLE requests.
 * Never auto-merges legal or financial obligations.
 */
export function evaluateCompatibility(
  a: MatchableRequest,
  b: MatchableRequest,
  weights: MatchingWeights = DEFAULT_MATCHING_WEIGHTS,
): MatchResult {
  const matched: string[] = [];
  const mismatched: string[] = [];

  // Hard gate: completely different categories are incompatible.
  if (norm(a.productCategory) !== norm(b.productCategory)) {
    return {
      score: 0,
      level: "INCOMPATIBLE",
      matchedFactors: [],
      mismatchedFactors: ["productCategory"],
    };
  }

  let score = weights.category;
  matched.push("productCategory");

  // Model match
  if (norm(a.productModel) === norm(b.productModel)) {
    score += weights.model;
    matched.push("productModel");
  } else if (tokenOverlap(a.productModel, b.productModel) >= 0.4) {
    score += Math.round(weights.model * 0.6);
    matched.push("productModel~similar");
  } else {
    mismatched.push("productModel");
  }

  // Fabric type
  if (norm(a.fabricType) && norm(a.fabricType) === norm(b.fabricType)) {
    score += weights.fabricType;
    matched.push("fabricType");
  } else if (!norm(a.fabricType) || !norm(b.fabricType)) {
    score += Math.round(weights.fabricType * 0.4);
  } else {
    mismatched.push("fabricType");
  }

  // Composition
  if (norm(a.fabricComposition) && norm(a.fabricComposition) === norm(b.fabricComposition)) {
    score += weights.composition;
    matched.push("fabricComposition");
  } else if (tokenOverlap(a.fabricComposition, b.fabricComposition) >= 0.5) {
    score += Math.round(weights.composition * 0.6);
    matched.push("fabricComposition~partial");
  } else if (norm(a.fabricComposition) && norm(b.fabricComposition)) {
    mismatched.push("fabricComposition");
  }

  // GSM tolerance (±15 GSM compatible, ±30 substitution)
  if (a.fabricWeightGsm && b.fabricWeightGsm) {
    const diff = Math.abs(a.fabricWeightGsm - b.fabricWeightGsm);
    if (diff <= 15) {
      score += weights.gsm;
      matched.push("gsm");
    } else if (diff <= 30) {
      score += Math.round(weights.gsm * 0.6);
      matched.push("gsm~tolerance");
    } else {
      mismatched.push("gsm");
    }
  }

  // Color overlap
  const colorOverlap = tokenOverlap(a.colors, b.colors);
  if (colorOverlap >= 0.99) {
    score += weights.color;
    matched.push("colors");
  } else if (colorOverlap > 0) {
    score += Math.round(weights.color * 0.6);
    matched.push("colors~partial");
  }

  // Sizes overlap
  const sizeOverlap = tokenOverlap(a.sizes, b.sizes);
  if (sizeOverlap > 0) {
    score += Math.round(weights.sizes * Math.max(0.5, sizeOverlap));
    matched.push("sizes");
  }

  // Technique
  if (norm(a.manufacturingTechnique) && norm(a.manufacturingTechnique) === norm(b.manufacturingTechnique)) {
    score += weights.technique;
    matched.push("technique");
  } else if (!norm(a.manufacturingTechnique) || !norm(b.manufacturingTechnique)) {
    score += Math.round(weights.technique * 0.5);
  }

  // Printing/Embroidery
  if (norm(a.printingEmbroidery) === norm(b.printingEmbroidery)) {
    score += weights.customization;
    matched.push("customization");
  }

  // Schedule alignment (within 14 days = full, 30 days = partial)
  if (a.requiredDeliveryDate && b.requiredDeliveryDate) {
    const tA = new Date(a.requiredDeliveryDate).getTime();
    const tB = new Date(b.requiredDeliveryDate).getTime();
    if (!Number.isNaN(tA) && !Number.isNaN(tB)) {
      const daysDiff = Math.abs(tA - tB) / (1000 * 60 * 60 * 24);
      if (daysDiff <= 14) {
        score += weights.schedule;
        matched.push("schedule");
      } else if (daysDiff <= 30) {
        score += Math.round(weights.schedule * 0.5);
        matched.push("schedule~flexible");
      } else {
        mismatched.push("schedule");
      }
    }
  }

  const finalScore = Math.max(0, Math.min(100, score));
  let level: CompatibilityLevel = "INCOMPATIBLE";
  if (finalScore >= 85 && mismatched.length === 0) {
    level = "EXACT";
  } else if (finalScore >= 60 && (a.allowsSubstitutions || b.allowsSubstitutions || !mismatched.includes("fabricType"))) {
    level = "COMPATIBLE_SUBSTITUTION";
  }

  return {
    score: finalScore,
    level,
    matchedFactors: matched,
    mismatchedFactors: mismatched,
  };
}
