"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { authorizeAction } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SEVEN_PRODUCTION_STAGES } from "@/lib/trade-production";
import { createNotification, logActivity } from "@/server/services/audit.service";

export type ProductionActionState = {
  ok: boolean;
  error?: string;
  success?: string;
};

const optStr = (max = 500) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null));

const optInt = z
  .string()
  .trim()
  .optional()
  .transform((v) => {
    if (!v) return null;
    const n = parseInt(v, 10);
    return Number.isInteger(n) && n >= 0 ? n : null;
  });

const factorySchema = z.object({
  id: optStr(80),
  name: z.string().trim().min(2, "اسم المصنع مطلوب").max(160),
  city: z.string().trim().min(2, "المدينة مطلوبة").max(100),
  contactName: optStr(120),
  contactPhone: optStr(40),
  contactEmail: optStr(120),
  address: optStr(300),
  specialties: optStr(300),
  productTypes: optStr(300),
  monthlyCapacity: optInt,
  minOrderQty: optInt,
  avgLeadDays: optInt,
  machinesInfo: optStr(500),
  availabilityStatus: z.enum(["AVAILABLE", "BUSY", "UNAVAILABLE"]).default("AVAILABLE"),
  notes: optStr(1000),
});

export async function saveFactoryAction(
  _prev: ProductionActionState,
  formData: FormData,
): Promise<ProductionActionState> {
  const actor = await authorizeAction("canCreate");
  if (!actor) return { ok: false, error: "ليس لديك صلاحية إدارة المصانع والورش." };

  const parsed = factorySchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    city: formData.get("city"),
    contactName: formData.get("contactName") || undefined,
    contactPhone: formData.get("contactPhone") || undefined,
    contactEmail: formData.get("contactEmail") || undefined,
    address: formData.get("address") || undefined,
    specialties: formData.get("specialties") || undefined,
    productTypes: formData.get("productTypes") || undefined,
    monthlyCapacity: formData.get("monthlyCapacity") || undefined,
    minOrderQty: formData.get("minOrderQty") || undefined,
    avgLeadDays: formData.get("avgLeadDays") || undefined,
    machinesInfo: formData.get("machinesInfo") || undefined,
    availabilityStatus: formData.get("availabilityStatus") || "AVAILABLE",
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "بيانات المصنع غير صالحة." };
  }

  const d = parsed.data;
  try {
    if (d.id) {
      await prisma.factory.update({
        where: { id: d.id },
        data: {
          name: d.name,
          city: d.city,
          contactName: d.contactName,
          contactPhone: d.contactPhone,
          contactEmail: d.contactEmail,
          address: d.address,
          specialties: d.specialties,
          productTypes: d.productTypes,
          monthlyCapacity: d.monthlyCapacity,
          minOrderQty: d.minOrderQty,
          avgLeadDays: d.avgLeadDays,
          machinesInfo: d.machinesInfo,
          availabilityStatus: d.availabilityStatus,
          notes: d.notes,
        },
      });
      await logActivity({
        userId: actor.id,
        action: "FACTORY_UPDATED",
        entityType: "Factory",
        entityId: d.id,
        newValue: { name: d.name, availabilityStatus: d.availabilityStatus },
      });
    } else {
      const created = await prisma.factory.create({
        data: {
          name: d.name,
          city: d.city,
          contactName: d.contactName,
          contactPhone: d.contactPhone,
          contactEmail: d.contactEmail,
          address: d.address,
          specialties: d.specialties,
          productTypes: d.productTypes,
          monthlyCapacity: d.monthlyCapacity,
          minOrderQty: d.minOrderQty,
          avgLeadDays: d.avgLeadDays,
          machinesInfo: d.machinesInfo,
          availabilityStatus: d.availabilityStatus,
          notes: d.notes,
        },
        select: { id: true },
      });
      await logActivity({
        userId: actor.id,
        action: "FACTORY_CREATED",
        entityType: "Factory",
        entityId: created.id,
        newValue: { name: d.name, city: d.city },
      });
    }
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { ok: false, error: "اسم المصنع مسجل بالفعل." };
    }
    return { ok: false, error: "تعذر حفظ بيانات المصنع." };
  }

  revalidatePath("/admin/production");
  revalidatePath("/admin/production/factories");
  revalidatePath("/admin/users");
  return { ok: true, success: "تم حفظ بيانات المصنع/الورشة بنجاح." };
}

const assignSchema = z.object({
  orderId: z.string().trim().min(1),
  factoryId: z.string().trim().min(1, "يرجى اختيار المصنع"),
  assignedQuantity: z.coerce.number().int().min(1, "الكمية يجب أن تكون 1 على الأقل"),
  agreedManufacturingCost: z
    .string()
    .trim()
    .default("0.00")
    .transform((v) => (v === "" ? "0.00" : v.replace(/,/g, "")))
    .refine((v) => /^(?:0|[1-9]\d{0,15})(?:\.\d{1,2})?$/.test(v), "صيغة التكلفة غير صالحة"),
  selectionReason: optStr(500),
  plannedStartDate: optStr(25),
  plannedEndDate: optStr(25),
});

export async function assignFactoryToOrderAction(
  _prev: ProductionActionState,
  formData: FormData,
): Promise<ProductionActionState> {
  const actor = await authorizeAction("canApprove");
  if (!actor) return { ok: false, error: "ليس لديك صلاحية إسناد الأوردرات للمصانع." };

  const parsed = assignSchema.safeParse({
    orderId: formData.get("orderId"),
    factoryId: formData.get("factoryId"),
    assignedQuantity: formData.get("assignedQuantity"),
    agreedManufacturingCost: formData.get("agreedManufacturingCost") ?? "0.00",
    selectionReason: formData.get("selectionReason") || undefined,
    plannedStartDate: formData.get("plannedStartDate") || undefined,
    plannedEndDate: formData.get("plannedEndDate") || undefined,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "بيانات الإسناد غير صالحة." };
  }

  const d = parsed.data;
  const [order, factory] = await Promise.all([
    prisma.order.findUnique({ where: { id: d.orderId } }),
    prisma.factory.findUnique({ where: { id: d.factoryId } }),
  ]);
  if (!order || !factory) return { ok: false, error: "الأوردر أو المصنع غير موجود." };

  const parseDate = (s: string | null) => {
    if (!s) return null;
    const dt = new Date(s);
    return Number.isNaN(dt.getTime()) ? null : dt;
  };
  const startDt = parseDate(d.plannedStartDate);
  const endDt = parseDate(d.plannedEndDate);

  await prisma.$transaction(async (tx) => {
    await tx.productionAssignment.create({
      data: {
        orderId: order.id,
        factoryId: factory.id,
        assignedQuantity: d.assignedQuantity,
        agreedManufacturingCost: new Prisma.Decimal(d.agreedManufacturingCost),
        selectionReason: d.selectionReason,
        plannedStartDate: startDt,
        plannedEndDate: endDt,
        status: "ASSIGNED",
        assignedById: actor.id,
      },
    });

    await tx.order.update({
      where: { id: order.id },
      data: {
        factoryId: factory.id,
        factoryName: factory.name,
        status: order.status === "APPROVED" ? "PRODUCTION_PLANNING" : order.status,
        tradeStage: order.tradeStage === "CONFIRMED" ? "IN_PRODUCTION" : order.tradeStage,
        ...(startDt ? { startDate: startDt } : {}),
        ...(endDt ? { expectedEndDate: endDt } : {}),
      },
    });
  });

  await Promise.all([
    logActivity({
      userId: actor.id,
      action: "FACTORY_ASSIGNED",
      entityType: "Order",
      entityId: order.id,
      newValue: {
        factoryName: factory.name,
        assignedQuantity: d.assignedQuantity,
        agreedManufacturingCost: d.agreedManufacturingCost,
        selectionReason: d.selectionReason,
      },
    }),
    createNotification({
      role: "FACTORY_MANAGER",
      type: "STATUS_CHANGED",
      titleAr: `تم إسناد أوردر ${order.code} لمصنع ${factory.name}`,
      titleEn: `Order ${order.code} assigned to ${factory.name}`,
      bodyAr: `الكمية المسندة: ${d.assignedQuantity} قطعة.`,
      bodyEn: `Assigned qty: ${d.assignedQuantity} units.`,
      orderId: order.id,
    }),
  ]);

  revalidatePath("/admin/production");
  revalidatePath("/admin/production/factories");
  revalidatePath("/admin/factory");
  revalidatePath(`/admin/orders/${order.id}`);
  revalidatePath("/admin/control-center");
  return { ok: true, success: `تم إسناد الأوردر ${order.code} إلى ${factory.name} بنجاح.` };
}

export async function applySevenStageWorkflowAction(formData: FormData): Promise<void> {
  const actor = await authorizeAction("canEdit");
  if (!actor) return;
  const orderId = String(formData.get("orderId") ?? "").trim();
  if (!orderId) return;

  const existing = await prisma.orderStage.findMany({
    where: { orderId },
    select: { sortOrder: true },
  });
  const used = new Set(existing.map((e) => e.sortOrder));
  const missing = SEVEN_PRODUCTION_STAGES.filter((s) => !used.has(s.sortOrder));
  if (missing.length > 0) {
    await prisma.orderStage.createMany({
      data: missing.map((s) => ({ orderId, ...s, status: "PENDING" })),
    });
  }
  revalidatePath("/admin/production");
  revalidatePath(`/admin/orders/${orderId}`);
}
