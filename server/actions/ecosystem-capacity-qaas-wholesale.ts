"use server";

import { revalidatePath } from "next/cache";
import {
  Prisma,
  type CapacityBookingStatus,
  type QaasReportResult,
  type QaasRequestStatus,
  type QaasServiceType,
} from "@prisma/client";
import { z } from "zod";
import { authorizeAction } from "@/lib/auth";
import {
  computeDefectRatePct,
  validateCapacityAvailability,
} from "@/lib/ecosystem/capacity-check";
import { prisma } from "@/lib/prisma";
import { SEVEN_PRODUCTION_STAGES } from "@/lib/trade-production";
import { generateNextOrderCode } from "@/server/services/admin.service";
import { createNotification, logActivity } from "@/server/services/audit.service";
import type { EcoActionState } from "@/server/actions/ecosystem-products-collective";

const optStr = (max = 500) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null));

// --- SYSTEM B: Production Capacity Booking ---

export async function createProductionResourceAction(
  _prev: EcoActionState,
  formData: FormData,
): Promise<EcoActionState> {
  const actor = await authorizeAction("canCreate");
  if (!actor) return { ok: false, error: "ليس لديك صلاحية إدارة خطوط الإنتاج." };

  const factoryId = String(formData.get("factoryId") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const department = String(formData.get("department") ?? "SEWING").trim();
  const dailyCapacity = parseInt(String(formData.get("dailyCapacity") ?? "0"), 10);
  const weeklyCapacity = parseInt(String(formData.get("weeklyCapacity") ?? "0"), 10);
  const monthlyCapacity = parseInt(String(formData.get("monthlyCapacity") ?? "0"), 10);

  if (!factoryId || !name || !Number.isInteger(dailyCapacity) || dailyCapacity <= 0) {
    return { ok: false, error: "أدخل المصنع واسم الخط والطاقة اليومية." };
  }

  await prisma.productionResource.create({
    data: {
      factoryId,
      name,
      department,
      dailyCapacity,
      weeklyCapacity: weeklyCapacity > 0 ? weeklyCapacity : dailyCapacity * 6,
      monthlyCapacity: monthlyCapacity > 0 ? monthlyCapacity : dailyCapacity * 24,
    },
  });

  revalidatePath("/admin/ecosystem/capacity");
  return { ok: true, success: "تمت إضافة مورد/خط الإنتاج بنجاح." };
}

export async function createCapacitySlotAction(
  _prev: EcoActionState,
  formData: FormData,
): Promise<EcoActionState> {
  const actor = await authorizeAction("canCreate");
  if (!actor) return { ok: false, error: "ليس لديك صلاحية نشر فترات الطاقة الإنتاجية." };

  const resourceId = String(formData.get("resourceId") ?? "").trim();
  const startRaw = String(formData.get("startDate") ?? "").trim();
  const endRaw = String(formData.get("endDate") ?? "").trim();
  const totalCapacity = parseInt(String(formData.get("totalCapacity") ?? "0"), 10);
  const slotType = String(formData.get("slotType") ?? "AVAILABLE").trim();

  if (!resourceId || !startRaw || !endRaw || totalCapacity <= 0) {
    return { ok: false, error: "بيانات الفترة الإنتاجية غير مكتملة." };
  }
  const res = await prisma.productionResource.findUnique({ where: { id: resourceId } });
  if (!res) return { ok: false, error: "خط الإنتاج غير موجود." };

  await prisma.capacitySlot.create({
    data: {
      factoryId: res.factoryId,
      resourceId: res.id,
      startDate: new Date(startRaw),
      endDate: new Date(endRaw),
      totalCapacity,
      slotType: ["AVAILABLE", "BLOCKED", "MAINTENANCE"].includes(slotType) ? slotType : "AVAILABLE",
    },
  });

  revalidatePath("/admin/ecosystem/capacity");
  revalidatePath("/admin/ecosystem");
  return { ok: true, success: "تم نشر الفترة الإنتاجية في التقويم." };
}

/**
 * Concurrency-safe capacity booking preventing double booking inside a PostgreSQL transaction.
 */
export async function bookCapacitySlotAction(
  _prev: EcoActionState,
  formData: FormData,
): Promise<EcoActionState> {
  const actor = await authorizeAction("canCreate");
  if (!actor) return { ok: false, error: "ليس لديك صلاحية حجز الطاقة الإنتاجية." };

  const slotId = String(formData.get("slotId") ?? "").trim();
  const quantity = parseInt(String(formData.get("quantity") ?? "0"), 10);
  const productCategory = String(formData.get("productCategory") ?? "").trim() || "General";
  const customerId = String(formData.get("customerId") ?? "").trim() || null;

  if (!slotId || !Number.isInteger(quantity) || quantity <= 0) {
    return { ok: false, error: "يرجى اختيار الفترة وتحديد كمية صحيحة." };
  }

  try {
    const code = `BK-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}`;
    const result = await prisma.$transaction(async (tx) => {
      const slot = await tx.capacitySlot.findUnique({ where: { id: slotId } });
      if (!slot) return { ok: false as const, error: "الفترة غير موجودة." };

      const check = validateCapacityAvailability({
        slotType: slot.slotType,
        totalCapacity: slot.totalCapacity,
        bookedCapacity: slot.bookedCapacity,
        reservedCapacity: slot.reservedCapacity,
        requestedQuantity: quantity,
      });
      if (!check.ok) {
        return { ok: false as const, error: check.reason };
      }

      const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000); // 72h temporary hold
      await tx.capacitySlot.update({
        where: { id: slot.id },
        data: { reservedCapacity: { increment: quantity } },
      });

      const booking = await tx.capacityBooking.create({
        data: {
          bookingCode: code,
          factoryId: slot.factoryId,
          resourceId: slot.resourceId,
          slotId: slot.id,
          customerId,
          productCategory,
          quantity,
          status: "RESERVED",
          reservationExpiresAt: expiresAt,
        },
        select: { id: true, bookingCode: true },
      });

      return { ok: true as const, booking };
    });

    if (!result.ok) return { ok: false, error: result.error };

    await logActivity({
      userId: actor.id,
      action: "CAPACITY_RESERVED",
      entityType: "CapacityBooking",
      entityId: result.booking.id,
      newValue: { bookingCode: result.booking.bookingCode, quantity },
    });

    revalidatePath("/admin/ecosystem/capacity");
    revalidatePath("/admin/ecosystem");
    return { ok: true, success: `تم حجز الطاقة مؤقتاً (${result.booking.bookingCode}) لمدة 72 ساعة.` };
  } catch {
    return { ok: false, error: "تعذر إتمام الحجز بسبب تعارض أو خطأ مؤقت." };
  }
}

export async function transitionBookingStatusAction(formData: FormData): Promise<void> {
  const actor = await authorizeAction("canApprove");
  if (!actor) return;
  const bookingId = String(formData.get("bookingId") ?? "").trim();
  const nextStatus = String(formData.get("status") ?? "").trim() as CapacityBookingStatus;
  if (!bookingId || !["CONFIRMED", "CANCELLED", "EXPIRED", "COMPLETED"].includes(nextStatus)) return;

  await prisma.$transaction(async (tx) => {
    const b = await tx.capacityBooking.findUnique({ where: { id: bookingId } });
    if (!b || b.status === nextStatus) return;

    if (nextStatus === "CONFIRMED" && b.status === "RESERVED") {
      await tx.capacitySlot.update({
        where: { id: b.slotId },
        data: {
          reservedCapacity: { decrement: b.quantity },
          bookedCapacity: { increment: b.quantity },
        },
      });
    } else if ((nextStatus === "CANCELLED" || nextStatus === "EXPIRED") && b.status === "RESERVED") {
      await tx.capacitySlot.update({
        where: { id: b.slotId },
        data: { reservedCapacity: { decrement: b.quantity } },
      });
    } else if (nextStatus === "CANCELLED" && b.status === "CONFIRMED") {
      await tx.capacitySlot.update({
        where: { id: b.slotId },
        data: { bookedCapacity: { decrement: b.quantity } },
      });
    }

    await tx.capacityBooking.update({
      where: { id: b.id },
      data: {
        status: nextStatus,
        ...(nextStatus === "CONFIRMED" ? { reservationExpiresAt: null } : {}),
      },
    });
  });

  revalidatePath("/admin/ecosystem/capacity");
  revalidatePath("/admin/ecosystem");
}

// --- SYSTEM D: Quality as a Service (QaaS) ---

export async function createInspectorAction(
  _prev: EcoActionState,
  formData: FormData,
): Promise<EcoActionState> {
  const actor = await authorizeAction("canApprove");
  if (!actor) return { ok: false, error: "ليس لديك صلاحية إدارة المفتشين." };
  const name = String(formData.get("name") ?? "").trim();
  const specializations = String(formData.get("specializations") ?? "").trim();
  const geographicCoverage = String(formData.get("geographicCoverage") ?? "").trim();
  if (!name || !specializations || !geographicCoverage) {
    return { ok: false, error: "يرجى إدخال اسم المفتش والتخصص والتغطية الجغرافية." };
  }
  await prisma.inspectorProfile.create({
    data: {
      name,
      specializations,
      geographicCoverage,
      isVerified: formData.get("isVerified") === "on",
    },
  });
  revalidatePath("/admin/ecosystem/qaas");
  return { ok: true, success: "تمت إضافة المفتش بنجاح." };
}

export async function createQaasRequestAction(
  _prev: EcoActionState,
  formData: FormData,
): Promise<EcoActionState> {
  const actor = await authorizeAction("canCreate");
  if (!actor) return { ok: false, error: "ليس لديك صلاحية إنشاء طلب فحص." };

  const productCategory = String(formData.get("productCategory") ?? "").trim();
  const factoryOrSupplier = String(formData.get("factoryOrSupplier") ?? "").trim();
  const inspectionLocation = String(formData.get("inspectionLocation") ?? "").trim();
  const quantity = parseInt(String(formData.get("quantity") ?? "0"), 10);
  const serviceType = String(formData.get("serviceType") ?? "FINAL_RANDOM") as QaasServiceType;
  const requestedDateRaw = String(formData.get("requestedDate") ?? "").trim();
  const externalOrderRef = String(formData.get("externalOrderRef") ?? "").trim() || null;

  if (!productCategory || !factoryOrSupplier || !inspectionLocation || quantity <= 0 || !requestedDateRaw) {
    return { ok: false, error: "يرجى استكمال بيانات طلب الفحص المطلوبة." };
  }

  const requestCode = `QAS-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}`;
  const req = await prisma.qaasInspectionRequest.create({
    data: {
      requestCode,
      requesterId: actor.id,
      externalOrderRef,
      productCategory,
      factoryOrSupplier,
      inspectionLocation,
      quantity,
      serviceType,
      requestedDate: new Date(requestedDateRaw),
      qualityStandards: String(formData.get("qualityStandards") ?? "").trim() || null,
      status: "REQUESTED",
    },
    select: { id: true, requestCode: true },
  });

  await createNotification({
    role: "QUALITY_CONTROL",
    type: "QUALITY_ISSUE",
    titleAr: `طلب فحص جودة مستقل: ${req.requestCode}`,
    titleEn: `New QaaS request: ${req.requestCode}`,
    bodyAr: `${factoryOrSupplier} — ${inspectionLocation} (${quantity} قطعة).`,
    bodyEn: `${factoryOrSupplier} — ${inspectionLocation} (${quantity} units).`,
  });

  revalidatePath("/admin/ecosystem/qaas");
  revalidatePath("/admin/ecosystem");
  return { ok: true, success: `تم تسجيل طلب فحص الجودة ${req.requestCode}.` };
}

export async function submitQaasReportAction(
  _prev: EcoActionState,
  formData: FormData,
): Promise<EcoActionState> {
  const actor = await authorizeAction("canApprove");
  if (!actor) return { ok: false, error: "ليس لديك صلاحية اعتماد تقارير الجودة." };

  const requestId = String(formData.get("requestId") ?? "").trim();
  const inspectedQuantity = parseInt(String(formData.get("inspectedQuantity") ?? "0"), 10);
  const sampleSize = parseInt(String(formData.get("sampleSize") ?? "0"), 10);
  const defectsFound = parseInt(String(formData.get("defectsFound") ?? "0"), 10);
  const findingsSummary = String(formData.get("findingsSummary") ?? "").trim();
  const result = String(formData.get("result") ?? "PASS") as QaasReportResult;

  if (!requestId || inspectedQuantity <= 0 || sampleSize <= 0 || !findingsSummary) {
    return { ok: false, error: "بيانات التقرير غير مكتملة." };
  }
  const defectRatePct = computeDefectRatePct(defectsFound, sampleSize);

  await prisma.$transaction([
    prisma.qaasInspectionReport.upsert({
      where: { requestId },
      update: {
        version: { increment: 1 },
        inspectedQuantity,
        sampleSize,
        defectsFound,
        defectRatePct: new Prisma.Decimal(defectRatePct),
        findingsSummary,
        correctiveActions: String(formData.get("correctiveActions") ?? "").trim() || null,
        result,
        approvedByInspectorName: actor.name,
      },
      create: {
        requestId,
        version: 1,
        inspectedQuantity,
        sampleSize,
        defectsFound,
        defectRatePct: new Prisma.Decimal(defectRatePct),
        findingsSummary,
        correctiveActions: String(formData.get("correctiveActions") ?? "").trim() || null,
        result,
        approvedByInspectorName: actor.name,
      },
    }),
    prisma.qaasInspectionRequest.update({
      where: { id: requestId },
      data: { status: "REPORT_SUBMITTED" },
    }),
  ]);

  revalidatePath("/admin/ecosystem/qaas");
  return { ok: true, success: `تم رفع تقرير الفحص بنجاح (نسبة العيوب: ${defectRatePct}%).` };
}

export async function updateQaasStatusAction(formData: FormData): Promise<void> {
  const actor = await authorizeAction("canApprove");
  if (!actor) return;
  const requestId = String(formData.get("requestId") ?? "").trim();
  const status = String(formData.get("status") ?? "").trim() as QaasRequestStatus;
  if (!requestId || !status) return;
  await prisma.qaasInspectionRequest.update({
    where: { id: requestId },
    data: { status },
  });
  revalidatePath("/admin/ecosystem/qaas");
}

// --- SYSTEM E: Wholesale Demand Contracts ---

const oppSchema = z.object({
  title: z.string().trim().min(2).max(160),
  productCategory: z.string().trim().min(2).max(100),
  minViableQty: z.coerce.number().int().min(1).max(10000000),
  specSummary: optStr(1000),
  expectedDeliveryWindow: optStr(120),
});

export async function createWholesaleOpportunityAction(
  _prev: EcoActionState,
  formData: FormData,
): Promise<EcoActionState> {
  const actor = await authorizeAction("canCreate");
  if (!actor) return { ok: false, error: "ليس لديك صلاحية إنشاء فرص جملة." };
  const parsed = oppSchema.safeParse({
    title: formData.get("title"),
    productCategory: formData.get("productCategory"),
    minViableQty: formData.get("minViableQty"),
    specSummary: formData.get("specSummary") || undefined,
    expectedDeliveryWindow: formData.get("expectedDeliveryWindow") || undefined,
  });
  if (!parsed.success) return { ok: false, error: "بيانات الفرصة غير صالحة." };
  const d = parsed.data;
  const code = `WH-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}`;
  await prisma.wholesaleOpportunity.create({
    data: { code, ...d, status: "OPEN" },
  });
  revalidatePath("/admin/ecosystem/wholesale");
  revalidatePath("/admin/ecosystem");
  return { ok: true, success: `تم إنشاء فرصة الطلب الجماعي بالجملة ${code}.` };
}

export async function addWholesaleCommitmentAction(
  _prev: EcoActionState,
  formData: FormData,
): Promise<EcoActionState> {
  const actor = await authorizeAction("canCreate");
  if (!actor) return { ok: false, error: "ليس لديك صلاحية تسجيل التزامات المشترين." };

  const opportunityId = String(formData.get("opportunityId") ?? "").trim();
  const customerId = String(formData.get("customerId") ?? "").trim();
  const quantity = parseInt(String(formData.get("quantity") ?? "0"), 10);
  const deliveryLocation = String(formData.get("deliveryLocation") ?? "").trim();
  const unitPriceRaw = String(formData.get("agreedUnitPrice") ?? "").trim().replace(/,/g, "");

  if (!opportunityId || !customerId || quantity <= 0 || !deliveryLocation) {
    return { ok: false, error: "يرجى استكمال بيانات التزام المشتري." };
  }

  const unitValid = /^(?:0|[1-9]\d{0,15})(?:\.\d{1,2})?$/.test(unitPriceRaw) && Number(unitPriceRaw) > 0;
  if (!unitValid) return { ok: false, error: "يرجى إدخال سعر وحدة صحيح للعقد." };

  await prisma.$transaction(async (tx) => {
    const opp = await tx.wholesaleOpportunity.findUnique({ where: { id: opportunityId } });
    if (!opp) return;

    const unitDec = new Prisma.Decimal(unitPriceRaw);
    const totalDec = unitDec.mul(quantity);
    const commitment = await tx.wholesaleCommitment.create({
      data: {
        opportunityId: opp.id,
        customerId,
        quantity,
        deliveryLocation,
        targetUnitPrice: unitDec,
        status: "CONFIRMED",
      },
      select: { id: true },
    });

    await tx.wholesaleContract.create({
      data: {
        contractCode: `CT-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}`,
        commitmentId: commitment.id,
        quantity,
        agreedUnitPrice: unitDec,
        totalValue: totalDec,
        deliveryTerms: `Delivery to ${deliveryLocation}`,
        status: "DRAFT",
      },
    });

    const newTotal = opp.totalRequestedQty + quantity;
    const newConfirmed = opp.confirmedQty + quantity;
    await tx.wholesaleOpportunity.update({
      where: { id: opp.id },
      data: {
        totalRequestedQty: newTotal,
        confirmedQty: newConfirmed,
        status:
          newConfirmed >= opp.minViableQty && opp.status === "OPEN"
            ? "THRESHOLD_REACHED"
            : opp.status,
      },
    });
  });

  revalidatePath("/admin/ecosystem/wholesale");
  revalidatePath("/admin/ecosystem");
  return { ok: true, success: "تم تسجيل التزام المشتري وإنشاء عقد فردي مستقل (مسودة) بنجاح." };
}

export async function convertWholesaleCommitmentToOrderAction(formData: FormData): Promise<void> {
  const actor = await authorizeAction("canApprove");
  if (!actor) return;
  const commitmentId = String(formData.get("commitmentId") ?? "").trim();
  if (!commitmentId) return;

  const comm = await prisma.wholesaleCommitment.findUnique({
    where: { id: commitmentId },
    include: { opportunity: true, contract: true },
  });
  if (!comm || comm.linkedOrderId || !comm.contract) return;
  if (comm.opportunity.confirmedQty < comm.opportunity.minViableQty) return;

  const code = await generateNextOrderCode();
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        code,
        titleAr: comm.opportunity.title,
        titleEn: comm.opportunity.title,
        descriptionAr: comm.opportunity.specSummary ?? comm.opportunity.title,
        descriptionEn: comm.opportunity.specSummary ?? comm.opportunity.title,
        customerId: comm.customerId,
        factoryName: "بانتظار إسناد مصنع",
        city: comm.deliveryLocation,
        status: "APPROVED",
        tradeStage: "CONFIRMED",
        productCategory: comm.opportunity.productCategory,
        targetQuantity: comm.quantity,
        unitPrice: comm.contract!.agreedUnitPrice,
        totalBudget: comm.contract!.totalValue,
        fundedAmount: new Prisma.Decimal("0.00"),
        currency: "EGP",
        createdById: actor.id,
      },
      select: { id: true },
    });

    await tx.orderStage.createMany({
      data: SEVEN_PRODUCTION_STAGES.map((st) => ({
        orderId: order.id,
        ...st,
        status: "PENDING",
      })),
    });

    await tx.wholesaleCommitment.update({
      where: { id: comm.id },
      data: { linkedOrderId: order.id, status: "CONVERTED" },
    });

    await tx.wholesaleContract.update({
      where: { id: comm.contract!.id },
      data: { status: "APPROVED", approvedAt: new Date() },
    });
  });

  revalidatePath("/admin/ecosystem/wholesale");
  revalidatePath("/admin/production");
  revalidatePath("/admin/orders");
}
