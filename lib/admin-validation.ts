import { z } from "zod";
import { positiveMoneySchema } from "@/lib/validation";

const NON_NEGATIVE_DECIMAL = /^(?:0|[1-9]\d{0,15})(?:\.\d{1,2})?$/;

export const nonNegativeMoneySchema = z
  .string()
  .trim()
  .default("0.00")
  .transform((v) => (v === "" ? "0.00" : v))
  .refine(
    (v) => NON_NEGATIVE_DECIMAL.test(v),
    "صيغة المبلغ غير صحيحة (حتى خانتين عشريتين)",
  );

function optionalString(max = 500) {
  return z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined));
}

function optionalDate() {
  return z
    .string()
    .trim()
    .optional()
    .transform((v) => {
      if (!v) return undefined;
      const d = new Date(v);
      return Number.isNaN(d.getTime()) ? undefined : d;
    });
}

function optionalPositiveInt(max = 1000000) {
  return z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => {
      if (v === null || v === undefined || String(v).trim() === "") return undefined;
      const n = Number(v);
      return Number.isInteger(n) && n >= 0 && n <= max ? n : NaN;
    })
    .refine((v) => v === undefined || !Number.isNaN(v), "قيمة رقمية غير صالحة");
}

export const ALL_ORDER_STATUS_ENUM = z.enum([
  "DRAFT",
  "PENDING_REVIEW",
  "APPROVED",
  "PRODUCTION_PLANNING",
  "RAW_MATERIALS_PREPARATION",
  "OPEN",
  "IN_PRODUCTION",
  "QUALITY_CHECK",
  "QUALITY_CONTROL",
  "READY",
  "READY_FOR_DELIVERY",
  "DELIVERED",
  "COMPLETED",
  "ON_HOLD",
  "CANCELLED",
]);

export const CUSTOMER_TYPE_ENUM = z.enum([
  "ECOMMERCE",
  "LOCAL_BRAND",
  "MANUFACTURER",
  "WHOLESALER",
  "RETAILER",
  "OTHER",
]);

export const advancedOrderSchema = z.object({
  code: optionalString(40),
  titleAr: z.string().trim().min(2, "الاسم العربي مطلوب").max(160),
  titleEn: z.string().trim().min(2, "الاسم الإنجليزي مطلوب").max(160),
  descriptionAr: z.string().trim().min(3, "الوصف العربي مطلوب").max(3000),
  descriptionEn: z.string().trim().min(3, "الوصف الإنجليزي مطلوب").max(3000),
  customerName: optionalString(160),
  customerType: CUSTOMER_TYPE_ENUM.default("OTHER"),
  customerContact: optionalString(200),
  factoryName: z.string().trim().min(2, "اسم المصنع مطلوب").max(160),
  suppliers: optionalString(500),
  city: z.string().trim().min(2, "المدينة مطلوبة").max(100),
  factoryContact: optionalString(200),
  productCategory: optionalString(120),
  productType: optionalString(120),
  fabricType: optionalString(120),
  fabricComposition: optionalString(200),
  fabricWeightGsm: optionalPositiveInt(5000),
  fabricColor: optionalString(120),
  productColors: optionalString(300),
  availableSizes: optionalString(200),
  sizeDistribution: optionalString(500),
  manufacturingSpecs: optionalString(2000),
  requiredAccessories: optionalString(1000),
  additionalNotes: optionalString(2000),
  targetQuantity: z.coerce.number().int().min(1, "الكمية المستهدفة يجب أن تكون 1 على الأقل").max(10000000),
  minimumQuantity: optionalPositiveInt(10000000),
  unitPrice: positiveMoneySchema,
  unitManufacturingCost: nonNegativeMoneySchema,
  estimatedExpenses: nonNegativeMoneySchema,
  startDate: optionalDate(),
  expectedEndDate: optionalDate(),
  finalDeliveryDate: optionalDate(),
  productionManagerId: optionalString(80),
});

export const updateOrderDetailsSchema = advancedOrderSchema.extend({
  orderId: z.string().trim().min(1),
});

export const changeOrderStatusSchema = z.object({
  orderId: z.string().trim().min(1),
  status: ALL_ORDER_STATUS_ENUM,
  note: optionalString(500),
});

export const archiveOrderSchema = z.object({
  orderId: z.string().trim().min(1),
  archive: z.enum(["true", "false"]).transform((v) => v === "true"),
});

export const productionUpdateSchema = z.object({
  orderId: z.string().trim().min(1),
  producedQuantity: z.coerce.number().int().min(0).max(10000000),
  notes: optionalString(1000),
  delayReason: optionalString(500),
  actualCompletionDate: optionalDate(),
});

export const qualityInspectionSchema = z.object({
  orderId: z.string().trim().min(1),
  inspectionDate: z
    .string()
    .trim()
    .min(1)
    .refine((v) => !Number.isNaN(Date.parse(v)), "تاريخ الفحص غير صالح"),
  inspectedQuantity: z.coerce.number().int().min(1).max(10000000),
  acceptedQuantity: z.coerce.number().int().min(0).max(10000000),
  rejectedQuantity: z.coerce.number().int().min(0).max(10000000),
  status: z.enum(["PENDING", "PASSED", "FAILED", "CONDITIONAL"]),
  defectNotes: optionalString(1500),
  inspectorName: z.string().trim().min(2).max(120),
}).refine(
  (d) => d.acceptedQuantity + d.rejectedQuantity <= d.inspectedQuantity,
  {
    message: "مجموع المقبول والمرفوض لا يمكن أن يتجاوز الكمية المفحوصة",
    path: ["acceptedQuantity"],
  },
);

export const deliverySchema = z.object({
  orderId: z.string().trim().min(1),
  deliveryDate: z
    .string()
    .trim()
    .min(1)
    .refine((v) => !Number.isNaN(Date.parse(v)), "تاريخ التسليم غير صالح"),
  location: z.string().trim().min(2).max(200),
  deliveredQuantity: z.coerce.number().int().min(1).max(10000000),
  receiverName: z.string().trim().min(2).max(120),
  status: z.enum(["SCHEDULED", "PARTIAL", "DELIVERED", "DELAYED", "CANCELLED"]),
  notes: optionalString(1000),
});

export const expenseSchema = z.object({
  orderId: z.string().trim().min(1),
  category: z.enum(["RAW_MATERIALS", "MANUFACTURING", "TRANSPORTATION", "OTHER"]),
  amount: positiveMoneySchema,
  expenseDate: z
    .string()
    .trim()
    .min(1)
    .refine((v) => !Number.isNaN(Date.parse(v)), "تاريخ المصروف غير صالح"),
  description: z.string().trim().min(2).max(500),
  reference: optionalString(120),
});

export const createUserAdminSchema = z.object({
  name: z.string().trim().min(2).max(120),
  username: optionalString(60),
  email: z.string().trim().email().toLowerCase(),
  phone: optionalString(30),
  password: z.string().min(8).max(128),
  role: z.enum([
    "SUPER_ADMIN",
    "TRADE_MANAGER",
    "SALES",
    "PRODUCTION_MANAGER",
    "PRODUCTION_SUPERVISOR",
    "OPERATIONS_MANAGER",
    "ORDER_MANAGER",
    "FACTORY_MANAGER",
    "QUALITY_CONTROL",
    "ACCOUNTANT",
    "VIEWER",
    "USER",
  ]),
});

export const updateUserRoleSchema = z.object({
  userId: z.string().trim().min(1),
  role: z.enum([
    "SUPER_ADMIN",
    "TRADE_MANAGER",
    "SALES",
    "PRODUCTION_MANAGER",
    "PRODUCTION_SUPERVISOR",
    "OPERATIONS_MANAGER",
    "ORDER_MANAGER",
    "FACTORY_MANAGER",
    "QUALITY_CONTROL",
    "ACCOUNTANT",
    "VIEWER",
    "USER",
  ]),
  isActive: z.enum(["true", "false"]).transform((v) => v === "true"),
});

export const documentUploadMetaSchema = z.object({
  orderId: z.string().trim().min(1),
  category: z.enum([
    "PRODUCT_IMAGE",
    "DESIGN_FILE",
    "TECH_PACK",
    "QUOTATION",
    "MANUFACTURING_ORDER",
    "PRODUCTION_PHOTO",
    "QC_ATTACHMENT",
    "DELIVERY_DOCUMENT",
    "PROOF_OF_DELIVERY",
    "FINANCIAL_DOCUMENT",
    "OTHER",
  ]),
  entityType: optionalString(60),
  entityId: optionalString(80),
});
