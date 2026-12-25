import type {
  DecisionStatus,
  DecisionType,
  SupportTicketStatus,
  WorkLogActivityType,
  WorkLogStatus,
} from "@prisma/client";

export const WORK_LOG_TYPE_LABELS: Record<WorkLogActivityType, { ar: string; en: string }> = {
  FACTORY_SOURCING: { ar: "البحث عن مصانع وترشيحها", en: "Factory Sourcing" },
  FACTORY_EVALUATION: { ar: "تقييم المصنع والقدرات", en: "Factory Evaluation" },
  SUPPLIER_COORDINATION: { ar: "تنسيق الموردين", en: "Supplier Coordination" },
  PRICE_NEGOTIATION: { ar: "تفاوض الأسعار", en: "Price Negotiation" },
  MATERIAL_PROCUREMENT: { ar: "تنسيق شراء وتوفير الخامات", en: "Material Procurement" },
  PRODUCTION_MANAGEMENT: { ar: "إدارة ومتابعة الإنتاج", en: "Production Management" },
  QUALITY_MONITORING: { ar: "مراقبة الجودة", en: "Quality Monitoring" },
  PROBLEM_RESOLUTION: { ar: "حل المشكلات التشغيلية", en: "Problem Resolution" },
  DELIVERY_COORDINATION: { ar: "تنسيق الشحن والتسليم", en: "Delivery Coordination" },
};

export const WORK_LOG_STATUS_LABELS: Record<WorkLogStatus, { ar: string; en: string; cls: string }> = {
  PLANNED: { ar: "مخطط", en: "Planned", cls: "bg-slate-100 text-slate-800" },
  IN_PROGRESS: { ar: "جارٍ التنفيذ", en: "In Progress", cls: "bg-amber-100 text-amber-900" },
  COMPLETED: { ar: "مكتمل وموثق", en: "Completed", cls: "bg-lime text-navy" },
};

export const DECISION_TYPE_LABELS: Record<DecisionType, { ar: string; en: string }> = {
  MATERIAL_REPLACEMENT: { ar: "استبدال خامة", en: "Material Replacement" },
  FABRIC_CHANGE: { ar: "تغيير نوع القماش", en: "Fabric Change" },
  COLOR_CHANGE: { ar: "تغيير اللون", en: "Color Change" },
  SIZE_CHANGE: { ar: "تعديل المقاسات", en: "Size Change" },
  QUANTITY_CHANGE: { ar: "تعديل الكمية", en: "Quantity Change" },
  SAMPLE_APPROVAL: { ar: "اعتماد العينة", en: "Sample Approval" },
  PRICE_CHANGE: { ar: "تعديل السعر", en: "Price Change" },
  SCHEDULE_CHANGE: { ar: "تعديل موعد التسليم", en: "Schedule Change" },
  EXTRA_EXPENSE: { ar: "مصروف إضافي معتمد", en: "Additional Expense" },
};

export const DECISION_STATUS_LABELS: Record<DecisionStatus, { ar: string; en: string; cls: string }> = {
  PENDING: { ar: "بانتظار قرارك", en: "Pending Decision", cls: "bg-amber-100 text-amber-900" },
  APPROVED: { ar: "موافق عليه", en: "Approved", cls: "bg-lime text-navy" },
  REJECTED: { ar: "مرفوض", en: "Rejected", cls: "bg-red-100 text-red-900" },
  CLARIFICATION_REQUESTED: { ar: "مطلوب توضيح", en: "Clarification Requested", cls: "bg-sky-100 text-sky-900" },
};

export const TICKET_STATUS_LABELS: Record<SupportTicketStatus, { ar: string; en: string; cls: string }> = {
  OPEN: { ar: "مفتوحة", en: "Open", cls: "bg-sky-100 text-sky-900" },
  PENDING_RESPONSE: { ar: "بانتظار الرد", en: "Pending Response", cls: "bg-amber-100 text-amber-900" },
  ESCALATED: { ar: "مُصعّدة للإدارة", en: "Escalated", cls: "bg-red-100 text-red-900" },
  RESOLVED: { ar: "تم الحل", en: "Resolved", cls: "bg-lime text-navy" },
};

export const WHY_MADAR_COMPARISON = [
  {
    ar: "البحث عن المصانع وتقييم قدراتها وجودتها",
    en: "Finding and evaluating qualified factories",
  },
  {
    ar: "إدارة علاقات الموردين وتنسيق الخامات",
    en: "Managing supplier relationships & materials",
  },
  {
    ar: "إدارة مراحل الإنتاج والجدول الزمني",
    en: "Managing production stages & schedules",
  },
  {
    ar: "مراقبة التصنيع وتوثيق التقدم بالصور والتقارير",
    en: "Monitoring manufacturing with visual evidence",
  },
  {
    ar: "تنسيق فحص الجودة وتصحيح العيوب",
    en: "Coordinating QC inspection & rework",
  },
  {
    ar: "حل المشكلات التشغيلية وإدارة التعديلات بموافقة العميل",
    en: "Resolving issues & managing approved decisions",
  },
  {
    ar: "تنسيق التسليم وتوثيق الاستلام النهائي",
    en: "Managing final delivery & confirmation",
  },
] as const;

const CODE39_MAP: Record<string, string> = {
  "0": "nnnwwnwnn", "1": "wnnwnnnnw", "2": "nnwwnnnnw", "3": "wnwwnnnnn",
  "4": "nnnwwnnnw", "5": "wnnwwnnnn", "6": "nnwwwnnnn", "7": "nnnwnnwnw",
  "8": "wnnwnnwnn", "9": "nnwwnnwnn", A: "wnnnnwnnw", B: "nnwnnwnnw",
  C: "wnwnnwnnn", D: "nnnnwwnnw", E: "wnnnwwnnn", F: "nnwnwwnnn",
  G: "nnnnnwwnw", H: "wnnnnwwnn", I: "nnwnnwwnn", J: "nnnnwwwnn",
  K: "wnnnnnnww", L: "nnwnnnnww", M: "wnwnnnnwn", N: "nnnnwnnww",
  O: "wnnnwnnwn", P: "nnwnwnnwn", Q: "nnnnnnwww", R: "wnnnnnwwn",
  S: "nnwnnnwwn", T: "nnnnwnwwn", U: "wwnnnnnnw", V: "nwwnnnnnw",
  W: "wwwnnnnnn", X: "nwnnwnnnw", Y: "wwnnwnnnn", Z: "nwwnwnnnn",
  "-": "nwnnnnwnw", ".": "wwnnnnwnn", " ": "nwwnnnwnn", "*": "nwnnwnwnn",
};

/**
 * Generates a real scannable Code-39 SVG barcode (zero external dependencies)
 * for the Digital Order Passport.
 */
export function buildPassportBarcodeSvg(code: string): string {
  const cleanLabel = code.toUpperCase().replace(/[^0-9A-Z\-._ ]/g, "");
  const safe = `*${cleanLabel.replace(/[^0-9A-Z\-. ]/g, "-")}*`;
  const narrow = 2;
  const wide = 5;
  const height = 42;
  let x = 4;
  const rects: string[] = [];

  for (const ch of safe) {
    const pattern = CODE39_MAP[ch] ?? CODE39_MAP["-"]!;
    for (let i = 0; i < 9; i++) {
      const w = pattern[i] === "w" ? wide : narrow;
      if (i % 2 === 0) {
        rects.push(`<rect x="${x}" y="0" width="${w}" height="${height}" fill="#14233A"/>`);
      }
      x += w;
    }
    x += narrow;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${x + 4} ${height}" class="h-10 w-auto max-w-full" role="img" aria-label="Order barcode ${cleanLabel}">${rects.join("")}</svg>`;
}
