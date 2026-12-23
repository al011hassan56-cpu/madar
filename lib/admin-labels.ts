import type {
  CustomerType,
  DeliveryStatus,
  DocumentCategory,
  ExpenseCategory,
  OrderStatus,
  QualityStatus,
} from "@prisma/client";
import type { Locale } from "@/lib/i18n/config";
import type { PermissionKey } from "@/lib/permissions";

export const ORDER_STATUS_LABELS: Record<OrderStatus, { ar: string; en: string }> = {
  DRAFT: { ar: "مسودة", en: "Draft" },
  PENDING_REVIEW: { ar: "قيد المراجعة", en: "Under Review" },
  APPROVED: { ar: "معتمد", en: "Approved" },
  PRODUCTION_PLANNING: { ar: "تخطيط الإنتاج", en: "Production Planning" },
  RAW_MATERIALS_PREPARATION: { ar: "تجهيز الخامات", en: "Raw Materials Preparation" },
  OPEN: { ar: "مفتوح للمشاركة", en: "Open" },
  IN_PRODUCTION: { ar: "قيد التنفيذ", en: "In Progress" },
  QUALITY_CHECK: { ar: "فحص الجودة", en: "Quality Check" },
  QUALITY_CONTROL: { ar: "مراقبة الجودة", en: "Quality Control" },
  READY: { ar: "جاهز للتسليم", en: "Ready" },
  READY_FOR_DELIVERY: { ar: "جاهز للتسليم", en: "Ready for Delivery" },
  DELIVERED: { ar: "تم التسليم", en: "Delivered" },
  COMPLETED: { ar: "مكتمل", en: "Completed" },
  ON_HOLD: { ar: "متوقف مؤقتاً (Paused)", en: "Paused / On Hold" },
  CANCELLED: { ar: "ملغى", en: "Cancelled" },
};

export const CUSTOMER_TYPE_LABELS: Record<CustomerType, { ar: string; en: string }> = {
  ECOMMERCE: { ar: "شركة تجارة إلكترونية", en: "E-commerce Company" },
  LOCAL_BRAND: { ar: "براند محلي", en: "Local Brand" },
  MANUFACTURER: { ar: "مصنع ملابس", en: "Clothing Manufacturer" },
  WHOLESALER: { ar: "تاجر جملة", en: "Wholesaler" },
  RETAILER: { ar: "تاجر تجزئة", en: "Retailer" },
  OTHER: { ar: "أخرى", en: "Other" },
};

export const QUALITY_STATUS_LABELS: Record<QualityStatus, { ar: string; en: string }> = {
  PENDING: { ar: "قيد الفحص", en: "Pending" },
  PASSED: { ar: "مقبول", en: "Passed" },
  FAILED: { ar: "مرفوض", en: "Failed" },
  CONDITIONAL: { ar: "قبول مشروط", en: "Conditional" },
};

export const DELIVERY_STATUS_LABELS: Record<DeliveryStatus, { ar: string; en: string }> = {
  SCHEDULED: { ar: "مجدول", en: "Scheduled" },
  PARTIAL: { ar: "تسليم جزئي", en: "Partial" },
  DELIVERED: { ar: "تم التسليم", en: "Delivered" },
  DELAYED: { ar: "متأخر", en: "Delayed" },
  CANCELLED: { ar: "ملغى", en: "Cancelled" },
};

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, { ar: string; en: string }> = {
  RAW_MATERIALS: { ar: "خامات ومواد أولية", en: "Raw Materials" },
  MANUFACTURING: { ar: "مصروفات تصنيع", en: "Manufacturing" },
  TRANSPORTATION: { ar: "نقل وشحن", en: "Transportation" },
  OTHER: { ar: "مصروفات أخرى", en: "Other Expenses" },
};

export const DOCUMENT_CATEGORY_LABELS: Record<DocumentCategory, { ar: string; en: string }> = {
  PRODUCT_IMAGE: { ar: "صورة منتج", en: "Product Image" },
  DESIGN_FILE: { ar: "ملف تصميم", en: "Design File" },
  TECH_PACK: { ar: "المواصفات الفنية (Tech Pack)", en: "Tech Pack" },
  QUOTATION: { ar: "عرض سعر", en: "Quotation" },
  MANUFACTURING_ORDER: { ar: "أمر تصنيع", en: "Manufacturing Order" },
  PRODUCTION_PHOTO: { ar: "صورة إنتاج", en: "Production Photo" },
  QC_ATTACHMENT: { ar: "مرفق جودة", en: "QC Attachment" },
  DELIVERY_DOCUMENT: { ar: "مستند تسليم", en: "Delivery Document" },
  PROOF_OF_DELIVERY: { ar: "إثبات تسليم", en: "Proof of Delivery" },
  FINANCIAL_DOCUMENT: { ar: "مستند مالي", en: "Financial Document" },
  OTHER: { ar: "أخرى", en: "Other" },
};

export const PERMISSION_LABELS: Record<PermissionKey, { ar: string; en: string }> = {
  canView: { ar: "عرض", en: "View" },
  canCreate: { ar: "إنشاء", en: "Create" },
  canEdit: { ar: "تعديل", en: "Edit" },
  canDelete: { ar: "حذف / أرشفة", en: "Delete / Archive" },
  canApprove: { ar: "اعتماد", en: "Approve" },
  canExport: { ar: "تصدير", en: "Export" },
  canViewMoney: { ar: "البيانات المالية", en: "Financial Data" },
  canManageUser: { ar: "إدارة المستخدمين", en: "Manage Users" },
  canChangeStat: { ar: "تغيير الحالة", en: "Change Status" },
};

export function orderStatusLabel(status: OrderStatus, locale: Locale): string {
  return ORDER_STATUS_LABELS[status]?.[locale] ?? status;
}

export function orderStatusToneClass(status: OrderStatus): string {
  switch (status) {
    case "COMPLETED":
    case "DELIVERED":
    case "APPROVED":
    case "READY":
    case "READY_FOR_DELIVERY":
    case "OPEN":
      return "bg-lime text-navy";
    case "IN_PRODUCTION":
    case "PRODUCTION_PLANNING":
    case "RAW_MATERIALS_PREPARATION":
    case "QUALITY_CHECK":
    case "QUALITY_CONTROL":
      return "bg-navy text-mist";
    case "PENDING_REVIEW":
    case "ON_HOLD":
      return "bg-amber-100 text-amber-900 border border-amber-200";
    case "CANCELLED":
      return "bg-red-100 text-red-900 border border-red-200";
    default:
      return "bg-navy/10 text-navy";
  }
}
