import type {
  CapacityBookingStatus,
  CollectiveBatchStatus,
  ContractStatus,
  QaasReportResult,
  QaasRequestStatus,
  QaasServiceType,
  WholesaleOpportunityStatus,
} from "@prisma/client";

export const DEFAULT_PRODUCT_CATEGORIES = [
  { slug: "t-shirts", nameAr: "تيشيرتات", nameEn: "T-Shirts", sortOrder: 1 },
  { slug: "oversized-t-shirts", nameAr: "تيشيرتات أوفر سايز", nameEn: "Oversized T-Shirts", sortOrder: 2 },
  { slug: "hoodies", nameAr: "هوديز", nameEn: "Hoodies", sortOrder: 3 },
  { slug: "sweatshirts", nameAr: "سويت شيرت", nameEn: "Sweatshirts", sortOrder: 4 },
  { slug: "crewnecks", nameAr: "كرو نيك", nameEn: "Crewnecks", sortOrder: 5 },
  { slug: "joggers", nameAr: "جوجرز", nameEn: "Joggers", sortOrder: 6 },
  { slug: "sweatpants", nameAr: "بنطلون سويت", nameEn: "Sweatpants", sortOrder: 7 },
  { slug: "shorts", nameAr: "شورتات", nameEn: "Shorts", sortOrder: 8 },
  { slug: "jackets", nameAr: "جواكت", nameEn: "Jackets", sortOrder: 9 },
  { slug: "shirts", nameAr: "قمصان", nameEn: "Shirts", sortOrder: 10 },
  { slug: "polo-shirts", nameAr: "بولو شيرت", nameEn: "Polo Shirts", sortOrder: 11 },
  { slug: "custom-apparel", nameAr: "ملابس مخصصة", nameEn: "Custom Apparel", sortOrder: 12 },
] as const;

export const BATCH_STATUS_LABELS: Record<CollectiveBatchStatus, { ar: string; en: string; cls: string }> = {
  DRAFT: { ar: "مسودة", en: "Draft", cls: "bg-slate-100 text-slate-800" },
  MATCHING: { ar: "مطابقة الطلبات", en: "Matching", cls: "bg-sky-100 text-sky-900" },
  PROPOSED: { ar: "مقترح", en: "Proposed", cls: "bg-indigo-100 text-indigo-900" },
  WAITING_FOR_CUSTOMERS: { ar: "انتظار موافقة العملاء", en: "Waiting Customers", cls: "bg-amber-100 text-amber-900" },
  WAITING_FOR_APPROVAL: { ar: "انتظار اعتماد الإدارة", en: "Waiting Approval", cls: "bg-orange-100 text-orange-900" },
  READY_FOR_PRODUCTION: { ar: "جاهز للإنتاج", en: "Ready for Production", cls: "bg-lime/60 text-navy" },
  IN_PRODUCTION: { ar: "قيد التصنيع", en: "In Production", cls: "bg-navy text-lime" },
  QUALITY_CONTROL: { ar: "فحص الجودة", en: "Quality Control", cls: "bg-purple-100 text-purple-900" },
  COMPLETED: { ar: "مكتمل", en: "Completed", cls: "bg-lime text-navy" },
  CANCELLED: { ar: "ملغى", en: "Cancelled", cls: "bg-red-100 text-red-900" },
};

export const BOOKING_STATUS_LABELS: Record<CapacityBookingStatus, { ar: string; en: string; cls: string }> = {
  REQUESTED: { ar: "مطلوب", en: "Requested", cls: "bg-slate-100 text-slate-800" },
  UNDER_REVIEW: { ar: "قيد المراجعة", en: "Under Review", cls: "bg-sky-100 text-sky-900" },
  QUOTATION_SENT: { ar: "أُرسل عرض سعر", en: "Quotation Sent", cls: "bg-indigo-100 text-indigo-900" },
  WAITING_FOR_CUSTOMER: { ar: "انتظار العميل", en: "Waiting Customer", cls: "bg-amber-100 text-amber-900" },
  APPROVED: { ar: "معتمد", en: "Approved", cls: "bg-lime/60 text-navy" },
  RESERVED: { ar: "حجز مؤقت", en: "Reserved", cls: "bg-orange-100 text-orange-900" },
  CONFIRMED: { ar: "حجز مؤكد", en: "Confirmed", cls: "bg-navy text-lime" },
  IN_PRODUCTION: { ar: "قيد التنفيذ", en: "In Production", cls: "bg-navy text-mist" },
  COMPLETED: { ar: "مكتمل", en: "Completed", cls: "bg-lime text-navy" },
  CANCELLED: { ar: "ملغى", en: "Cancelled", cls: "bg-red-100 text-red-900" },
  EXPIRED: { ar: "منتهي الصلاحية", en: "Expired", cls: "bg-slate-200 text-slate-700" },
};

export const QAAS_SERVICE_LABELS: Record<QaasServiceType, { ar: string; en: string }> = {
  RAW_MATERIAL: { ar: "فحص خامات أولية", en: "Raw Material Inspection" },
  FABRIC: { ar: "فحص أقمشة", en: "Fabric Inspection" },
  PRE_PRODUCTION: { ar: "فحص ما قبل الإنتاج", en: "Pre-Production Inspection" },
  IN_LINE: { ar: "فحص أثناء التشغيل", en: "In-Line Production Inspection" },
  FINAL_RANDOM: { ar: "فحص عشوائي نهائي", en: "Final Random Inspection" },
  QUANTITY_VERIFICATION: { ar: "التحقق من الكميات", en: "Quantity Verification" },
  MEASUREMENT: { ar: "فحص المقاسات", en: "Measurement Inspection" },
  PACKAGING: { ar: "فحص التعبئة والتغليف", en: "Packaging Inspection" },
  SHIPMENT_READINESS: { ar: "فحص جاهزية الشحن", en: "Shipment Readiness Inspection" },
};

export const QAAS_STATUS_LABELS: Record<QaasRequestStatus, { ar: string; en: string; cls: string }> = {
  REQUESTED: { ar: "طلب جديد", en: "Requested", cls: "bg-slate-100 text-slate-800" },
  UNDER_REVIEW: { ar: "قيد المراجعة", en: "Under Review", cls: "bg-sky-100 text-sky-900" },
  QUOTATION_SENT: { ar: "أُرسل عرض سعر", en: "Quotation Sent", cls: "bg-indigo-100 text-indigo-900" },
  PAYMENT_PENDING: { ar: "انتظار السداد", en: "Payment Pending", cls: "bg-amber-100 text-amber-900" },
  SCHEDULED: { ar: "مجدول", en: "Scheduled", cls: "bg-teal-100 text-teal-900" },
  INSPECTION_IN_PROGRESS: { ar: "جارٍ الفحص", en: "In Progress", cls: "bg-navy text-lime" },
  REPORT_PENDING: { ar: "بانتظار التقرير", en: "Report Pending", cls: "bg-orange-100 text-orange-900" },
  REPORT_SUBMITTED: { ar: "تم رفع التقرير", en: "Report Submitted", cls: "bg-purple-100 text-purple-900" },
  CUSTOMER_REVIEW: { ar: "مراجعة العميل", en: "Customer Review", cls: "bg-sky-100 text-sky-900" },
  COMPLETED: { ar: "مكتمل", en: "Completed", cls: "bg-lime text-navy" },
  DISPUTED: { ar: "متنازع عليه", en: "Disputed", cls: "bg-red-100 text-red-900" },
  CANCELLED: { ar: "ملغى", en: "Cancelled", cls: "bg-slate-200 text-slate-700" },
};

export const QAAS_RESULT_LABELS: Record<QaasReportResult, { ar: string; en: string; cls: string }> = {
  PASS: { ar: "مقبول (PASS)", en: "Pass", cls: "bg-lime text-navy" },
  PASS_WITH_REMARKS: { ar: "مقبول بملاحظات", en: "Pass with Remarks", cls: "bg-amber-100 text-amber-900" },
  FAIL: { ar: "مرفوض (FAIL)", en: "Fail", cls: "bg-red-100 text-red-900" },
  REQUIRES_REINSPECTION: { ar: "يحتاج إعادة فحص", en: "Requires Reinspection", cls: "bg-orange-100 text-orange-900" },
};

export const WHOLESALE_STATUS_LABELS: Record<WholesaleOpportunityStatus, { ar: string; en: string; cls: string }> = {
  OPEN: { ar: "مفتوح للتجميع", en: "Open", cls: "bg-sky-100 text-sky-900" },
  THRESHOLD_REACHED: { ar: "تم بلوغ الحد الأدنى", en: "Threshold Reached", cls: "bg-lime/60 text-navy" },
  PROPOSAL_READY: { ar: "جاهز للتحويل للإنتاج", en: "Proposal Ready", cls: "bg-indigo-100 text-indigo-900" },
  CONVERTED: { ar: "تم التحويل لأوردرات", en: "Converted", cls: "bg-lime text-navy" },
  CLOSED: { ar: "مغلق", en: "Closed", cls: "bg-slate-200 text-slate-700" },
  CANCELLED: { ar: "ملغى", en: "Cancelled", cls: "bg-red-100 text-red-900" },
};

export const CONTRACT_STATUS_LABELS: Record<ContractStatus, { ar: string; en: string }> = {
  DRAFT: { ar: "مسودة", en: "Draft" },
  PENDING_APPROVAL: { ar: "بانتظار الاعتماد", en: "Pending Approval" },
  APPROVED: { ar: "معتمد", en: "Approved" },
  CANCELLED: { ar: "ملغى", en: "Cancelled" },
};
