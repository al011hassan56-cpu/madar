import type {
  AssignmentStatus,
  LedgerPartyType,
  LedgerStatus,
  QuoteStatus,
  TradeStage,
} from "@prisma/client";

export const TRADE_STAGES: readonly TradeStage[] = [
  "NEW_REQUEST",
  "UNDER_REVIEW",
  "QUOTING",
  "AWAITING_APPROVAL",
  "AWAITING_DEPOSIT",
  "CONFIRMED",
  "IN_PRODUCTION",
  "QUALITY_CHECK",
  "READY_FOR_DELIVERY",
  "DELIVERED",
  "FINANCIAL_SETTLED",
] as const;

export const TRADE_STAGE_LABELS: Record<TradeStage, { ar: string; en: string; cls: string }> = {
  NEW_REQUEST: { ar: "طلب جديد", en: "New Request", cls: "bg-slate-100 text-slate-800" },
  UNDER_REVIEW: { ar: "مراجعة الطلب", en: "Under Review", cls: "bg-sky-100 text-sky-900" },
  QUOTING: { ar: "إعداد عرض السعر", en: "Quoting", cls: "bg-indigo-100 text-indigo-900" },
  AWAITING_APPROVAL: { ar: "انتظار موافقة العميل", en: "Awaiting Approval", cls: "bg-amber-100 text-amber-900" },
  AWAITING_DEPOSIT: { ar: "انتظار العربون", en: "Awaiting Deposit", cls: "bg-orange-100 text-orange-900" },
  CONFIRMED: { ar: "تأكيد الأوردر", en: "Order Confirmed", cls: "bg-lime/50 text-navy" },
  IN_PRODUCTION: { ar: "جاري التصنيع", en: "In Production", cls: "bg-navy text-lime" },
  QUALITY_CHECK: { ar: "فحص الجودة", en: "Quality Check", cls: "bg-purple-100 text-purple-900" },
  READY_FOR_DELIVERY: { ar: "جاهز للتسليم", en: "Ready for Delivery", cls: "bg-teal-100 text-teal-900" },
  DELIVERED: { ar: "تم التسليم", en: "Delivered", cls: "bg-emerald-100 text-emerald-900" },
  FINANCIAL_SETTLED: { ar: "تمت التسوية المالية", en: "Financially Settled", cls: "bg-lime text-navy" },
};

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, { ar: string; en: string; cls: string }> = {
  DRAFT: { ar: "مسودة", en: "Draft", cls: "bg-slate-100 text-slate-800" },
  SENT: { ar: "تم الإرسال", en: "Sent", cls: "bg-sky-100 text-sky-900" },
  NEGOTIATING: { ar: "قيد التفاوض", en: "Negotiating", cls: "bg-amber-100 text-amber-900" },
  APPROVED: { ar: "معتمد", en: "Approved", cls: "bg-lime text-navy" },
  REJECTED: { ar: "مرفوض", en: "Rejected", cls: "bg-red-100 text-red-900" },
};

export const ASSIGNMENT_STATUS_LABELS: Record<AssignmentStatus, { ar: string; en: string }> = {
  ASSIGNED: { ar: "تم الإسناد", en: "Assigned" },
  IN_PROGRESS: { ar: "قيد التنفيذ", en: "In Progress" },
  COMPLETED: { ar: "مكتمل", en: "Completed" },
  CANCELLED: { ar: "ملغى", en: "Cancelled" },
};

export const LEDGER_PARTY_LABELS: Record<LedgerPartyType, { ar: string; en: string }> = {
  CUSTOMER_RECEIVABLE: { ar: "مستحقات عميل", en: "Customer Receivable" },
  FACTORY_PAYABLE: { ar: "مستحقات مصنع/ورشة", en: "Factory Payable" },
  DEPOSIT: { ar: "عربون عميل", en: "Customer Deposit" },
};

export const LEDGER_STATUS_LABELS: Record<LedgerStatus, { ar: string; en: string }> = {
  PENDING: { ar: "معلّق", en: "Pending" },
  SETTLED: { ar: "مسوّى", en: "Settled" },
};

export const CUSTOMER_STATUS_OPTIONS = [
  { value: "ACTIVE", ar: "نشط", en: "Active" },
  { value: "PROSPECT", ar: "محتمل", en: "Prospect" },
  { value: "VIP", ar: "مميز (VIP)", en: "VIP" },
  { value: "INACTIVE", ar: "غير نشط", en: "Inactive" },
] as const;

export const FACTORY_AVAILABILITY_OPTIONS = [
  { value: "AVAILABLE", ar: "متاح", en: "Available" },
  { value: "BUSY", ar: "مشغول جزئياً", en: "Partially Busy" },
  { value: "UNAVAILABLE", ar: "غير متاح", en: "Unavailable" },
] as const;

export const SEVEN_PRODUCTION_STAGES = [
  {
    sortOrder: 1,
    titleAr: "تجهيز الخامات",
    titleEn: "Materials Preparation",
    descriptionAr: "حصر الخامات المطلوبة وتأكيد توافرها وتسجيل الكميات المستلمة والمورد والتكلفة.",
    descriptionEn: "Inventory, confirm, and receive required raw materials with supplier and cost.",
  },
  {
    sortOrder: 2,
    titleAr: "القص",
    titleEn: "Cutting",
    descriptionAr: "قص الكمية المطلوبة وتوثيق بداية ونهاية المرحلة وصور وملاحظات الجودة.",
    descriptionEn: "Cut target quantities with dates, progress photos, and quality notes.",
  },
  {
    sortOrder: 3,
    titleAr: "الخياطة",
    titleEn: "Sewing",
    descriptionAr: "تشغيل خطوط الخياطة وتسجيل الكميات الداخلة والمنفذة ونسبة الإنجاز والمشاكل.",
    descriptionEn: "Run sewing lines, log input/completed quantities, progress, and issues.",
  },
  {
    sortOrder: 4,
    titleAr: "التشطيب",
    titleEn: "Finishing",
    descriptionAr: "مراجعة التشطيب والطباعة والتطريز والمقاسات وتسجيل المقبول والمرفوض.",
    descriptionEn: "Inspect finishing, printing/embroidery, measurements, and accepted/rejected units.",
  },
  {
    sortOrder: 5,
    titleAr: "فحص الجودة",
    titleEn: "Quality Control",
    descriptionAr: "فحص المنتج النهائي وتوثيق العيوب وإعادة التشغيل واعتماد الجودة قبل التغليف.",
    descriptionEn: "Final QC inspection, defect logs, rework quantities, and release approval.",
  },
  {
    sortOrder: 6,
    titleAr: "التغليف",
    titleEn: "Packaging",
    descriptionAr: "مراجعة المقاسات والألوان وتغليف المنتجات وتجهيز الشحنة.",
    descriptionEn: "Verify assortment, pack finished goods, and stage shipment.",
  },
  {
    sortOrder: 7,
    titleAr: "التسليم",
    titleEn: "Delivery",
    descriptionAr: "تأكيد الكمية النهائية وبيانات الشحن وإثبات الاستلام وإغلاق التصنيع.",
    descriptionEn: "Confirm final quantity, shipping details, proof of receipt, and closeout.",
  },
] as const;
