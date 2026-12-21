import { z } from "zod";

const POSITIVE_DECIMAL_PATTERN = /^(?:0|[1-9]\d{0,15})(?:\.\d{1,2})?$/;

export const positiveMoneySchema = z
  .string()
  .trim()
  .regex(POSITIVE_DECIMAL_PATTERN, "صيغة المبلغ غير صحيحة (حتى خانتين عشريتين)")
  .refine((val) => {
    const normalized = val.replace(".", "");
    return /^0+$/.test(normalized) === false;
  }, "المبلغ يجب أن يكون أكبر من 0.00");

export const loginSchema = z.object({
  email: z.string().trim().min(1, "البريد الإلكتروني أو اسم المستخدم مطلوب").toLowerCase(),
  password: z.string().min(1, "كلمة المرور مطلوبة"),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "الاسم يجب أن لا يقل عن حرفين").max(100),
  email: z.string().trim().email("البريد الإلكتروني غير صحيح").toLowerCase(),
  phone: z
    .string()
    .trim()
    .max(30)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  password: z.string().min(8, "كلمة المرور يجب أن لا تقل عن 8 أحرف").max(128),
});

export const orderStatusFilterSchema = z.enum([
  "ALL",
  "DRAFT",
  "OPEN",
  "IN_PRODUCTION",
  "QUALITY_CHECK",
  "READY",
  "COMPLETED",
  "CANCELLED",
]);

export const createOrderSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3)
    .max(40)
    .regex(/^[A-Za-z0-9_-]+$/, "الكود يقبل حروف إنجليزية وأرقام و - _ فقط"),
  titleAr: z.string().trim().min(3).max(160),
  titleEn: z.string().trim().min(3).max(160),
  descriptionAr: z.string().trim().min(5).max(2000),
  descriptionEn: z.string().trim().min(5).max(2000),
  factoryName: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2).max(80),
  targetQuantity: z.coerce.number().int().min(1).max(10000000),
  unitPrice: positiveMoneySchema,
  startDate: z.string().trim().optional(),
  expectedEndDate: z.string().trim().optional(),
});

export const updateOrderStatusSchema = z.object({
  orderId: z.string().trim().min(1),
  status: z.enum([
    "DRAFT",
    "OPEN",
    "IN_PRODUCTION",
    "QUALITY_CHECK",
    "READY",
    "COMPLETED",
    "CANCELLED",
  ]),
});

export const createStageSchema = z.object({
  orderId: z.string().trim().min(1),
  sortOrder: z.coerce.number().int().min(1).max(100),
  titleAr: z.string().trim().min(2).max(120),
  titleEn: z.string().trim().min(2).max(120),
  descriptionAr: z.string().trim().min(2).max(500),
  descriptionEn: z.string().trim().min(2).max(500),
  plannedDate: z.string().trim().optional(),
});

export const updateStageStatusSchema = z.object({
  stageId: z.string().trim().min(1),
  orderId: z.string().trim().min(1),
  status: z.enum(["PENDING", "IN_PROGRESS", "COMPLETED", "SKIPPED"]),
});

export const createParticipationSchema = z.object({
  orderId: z.string().trim().min(1),
  quantity: z.coerce.number().int().min(1).max(10000000),
  notes: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

export const reviewParticipationSchema = z.object({
  participationId: z.string().trim().min(1),
  orderId: z.string().trim().min(1),
  status: z.enum(["APPROVED", "REJECTED", "CANCELLED"]),
});

export const createAttendanceRequestSchema = z.object({
  orderId: z.string().trim().min(1),
  requestedDate: z
    .string()
    .trim()
    .min(1, "تاريخ الحضور مطلوب")
    .refine((value) => !Number.isNaN(Date.parse(value)), "تاريخ غير صالح"),
  attendeesCount: z.coerce.number().int().min(1).max(20),
  purpose: z.string().trim().min(5, "اكتب سبب الزيارة بوضوح (5 أحرف على الأقل)").max(500),
});

export const cancelAttendanceRequestSchema = z.object({
  requestId: z.string().trim().min(1),
});

export const reviewAttendanceRequestSchema = z.object({
  requestId: z.string().trim().min(1),
  orderId: z.string().trim().min(1),
  status: z.enum(["APPROVED", "REJECTED", "ATTENDED", "CANCELLED"]),
  adminNote: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});
