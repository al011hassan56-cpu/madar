"use server";

import { revalidatePath } from "next/cache";
import { StageStatus, type NotificationType } from "@prisma/client";
import { z } from "zod";
import { authorizeAction, getCurrentUser } from "@/lib/auth";
import { validateUploadedDocument } from "@/lib/file-upload";
import { prisma } from "@/lib/prisma";
import { TWELVE_APPAREL_STAGES } from "@/lib/production-stages";
import { createNotification, logActivity } from "@/server/services/audit.service";
import type { FormActionState } from "@/server/actions/orders";

async function notifyLinkedCustomers(input: {
  orderId: string;
  type: NotificationType;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
}) {
  const parts = await prisma.orderParticipation.findMany({
    where: {
      orderId: input.orderId,
      status: { in: ["PENDING", "APPROVED"] },
    },
    select: { userId: true },
    distinct: ["userId"],
  });

  await Promise.all(
    parts.map((p) =>
      createNotification({
        userId: p.userId,
        type: input.type,
        titleAr: input.titleAr,
        titleEn: input.titleEn,
        bodyAr: input.bodyAr,
        bodyEn: input.bodyEn,
        orderId: input.orderId,
      }),
    ),
  );
}

async function canFactoryUserAccessOrder(
  userId: string,
  role: string,
  orderId: string,
): Promise<boolean> {
  if (
    role === "SUPER_ADMIN" ||
    role === "ADMIN" ||
    role === "OPERATIONS_MANAGER" ||
    role === "QUALITY_CONTROL"
  ) {
    return true;
  }
  if (role !== "FACTORY_MANAGER") {
    return false;
  }
  const [userRow, orderRow] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { assignedFactoryId: true },
    }),
    prisma.order.findUnique({
      where: { id: orderId },
      select: { factoryId: true, productionManagerId: true },
    }),
  ]);
  if (!orderRow) return false;
  if (orderRow.productionManagerId === userId) return true;
  return Boolean(
    userRow?.assignedFactoryId &&
      orderRow.factoryId === userRow.assignedFactoryId,
  );
}

export async function applyTwelveStagePresetAction(
  formData: FormData,
): Promise<void> {
  const actor = await authorizeAction("canEdit");
  if (!actor) return;
  const orderId = formData.get("orderId");
  if (typeof orderId !== "string" || !orderId.trim()) return;

  const existing = await prisma.orderStage.findMany({
    where: { orderId },
    select: { sortOrder: true },
  });
  const existingSet = new Set(existing.map((s) => s.sortOrder));
  const missing = TWELVE_APPAREL_STAGES.filter(
    (st) => !existingSet.has(st.sortOrder),
  );
  if (missing.length > 0) {
    await prisma.orderStage.createMany({
      data: missing.map((st) => ({
        orderId,
        ...st,
        status: "PENDING",
      })),
    });
    await logActivity({
      userId: actor.id,
      action: "APPLY_12_STAGE_PRESET",
      entityType: "Order",
      entityId: orderId,
      newValue: { addedStages: missing.length },
    });
  }

  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/admin/factory");
  revalidatePath("/dashboard/tracking");
}

const factoryStageSchema = z.object({
  orderId: z.string().trim().min(1),
  stageId: z.string().trim().min(1),
  status: z.enum(["PENDING", "IN_PROGRESS", "COMPLETED", "SKIPPED"]),
  notes: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
});

export async function updateProductionStageDetailedAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const actor = await authorizeAction("canChangeStat");
  if (!actor) {
    return { ok: false, error: "ليس لديك صلاحية تحديث مراحل الإنتاج." };
  }

  const parsed = factoryStageSchema.safeParse({
    orderId: formData.get("orderId"),
    stageId: formData.get("stageId"),
    status: formData.get("status"),
    notes: formData.get("notes"),
  });
  if (!parsed.success) {
    return { ok: false, error: "بيانات المرحلة غير صالحة." };
  }

  const allowed = await canFactoryUserAccessOrder(
    actor.id,
    actor.role,
    parsed.data.orderId,
  );
  if (!allowed) {
    return { ok: false, error: "هذا الأوردر غير مسند إلى مصنعك." };
  }

  const stage = await prisma.orderStage.findUnique({
    where: { id: parsed.data.stageId },
    include: { order: { select: { id: true, code: true } } },
  });
  if (!stage || stage.orderId !== parsed.data.orderId) {
    return { ok: false, error: "المرحلة غير موجودة." };
  }

  const now = new Date();
  await prisma.orderStage.update({
    where: { id: stage.id },
    data: {
      status: parsed.data.status,
      notes: parsed.data.notes ?? stage.notes,
      updatedById: actor.id,
      startedAt:
        parsed.data.status === StageStatus.IN_PROGRESS && !stage.startedAt
          ? now
          : stage.startedAt,
      completedAt:
        parsed.data.status === StageStatus.COMPLETED
          ? now
          : parsed.data.status === StageStatus.PENDING
            ? null
            : stage.completedAt,
    },
  });

  await logActivity({
    userId: actor.id,
    action: "STAGE_UPDATED",
    entityType: "Order",
    entityId: stage.orderId,
    previousValue: { stage: stage.titleAr, status: stage.status },
    newValue: {
      stage: stage.titleAr,
      status: parsed.data.status,
      notes: parsed.data.notes ?? null,
    },
  });

  const isQcPassed =
    stage.titleEn.toLowerCase().includes("quality") &&
    parsed.data.status === "COMPLETED";
  const isReady =
    stage.titleEn.toLowerCase().includes("ready") &&
    (parsed.data.status === "IN_PROGRESS" || parsed.data.status === "COMPLETED");

  const notifAr = isQcPassed
    ? `تم اجتياز فحص الجودة للأوردر ${stage.order.code}.`
    : isReady
      ? `الأوردر ${stage.order.code} جاهز للتسليم.`
      : `انتقل الأوردر ${stage.order.code} إلى مرحلة: ${stage.titleAr} (${parsed.data.status}).`;
  const notifEn = isQcPassed
    ? `Order ${stage.order.code} passed Quality Control.`
    : isReady
      ? `Order ${stage.order.code} is ready for delivery.`
      : `Order ${stage.order.code} stage updated: ${stage.titleEn} (${parsed.data.status}).`;

  await Promise.all([
    createNotification({
      role: "OPERATIONS_MANAGER",
      type: "STATUS_CHANGED",
      titleAr: `تحديث مرحلة ${stage.order.code}`,
      titleEn: `Stage updated: ${stage.order.code}`,
      bodyAr: notifAr,
      bodyEn: notifEn,
      orderId: stage.orderId,
    }),
    notifyLinkedCustomers({
      orderId: stage.orderId,
      type: "STATUS_CHANGED",
      titleAr: `تحديث جديد على أوردر ${stage.order.code}`,
      titleEn: `Update on order ${stage.order.code}`,
      bodyAr: notifAr,
      bodyEn: notifEn,
    }),
  ]);

  revalidatePath("/admin/factory");
  revalidatePath(`/admin/orders/${stage.orderId}`);
  revalidatePath(`/orders/${stage.orderId}`);
  revalidatePath("/dashboard/tracking");
  return { ok: true, success: "تم تحديث المرحلة وإرسال الإشعارات بنجاح." };
}

const factoryProgressSchema = z.object({
  orderId: z.string().trim().min(1),
  producedQuantity: z.coerce.number().int().min(0).max(10000000),
  notes: z.string().trim().max(1000).optional(),
  delayReason: z.string().trim().max(500).optional(),
  issueDescription: z.string().trim().max(500).optional(),
  expectedCompletionDate: z.string().trim().optional(),
  isPublic: z.enum(["true", "false"]).optional().default("true"),
});

export async function factoryRecordProgressAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const actor = await authorizeAction("canEdit");
  if (!actor) {
    return { ok: false, error: "ليس لديك صلاحية تسجيل تقدم الإنتاج." };
  }

  const parsed = factoryProgressSchema.safeParse({
    orderId: formData.get("orderId"),
    producedQuantity: formData.get("producedQuantity"),
    notes: formData.get("notes") || undefined,
    delayReason: formData.get("delayReason") || undefined,
    issueDescription: formData.get("issueDescription") || undefined,
    expectedCompletionDate: formData.get("expectedCompletionDate") || undefined,
    isPublic: formData.get("isPublic") === "on" ? "true" : "false",
  });
  if (!parsed.success) {
    return { ok: false, error: "بيانات التحديث غير صالحة." };
  }

  const d = parsed.data;
  const allowed = await canFactoryUserAccessOrder(actor.id, actor.role, d.orderId);
  if (!allowed) {
    return { ok: false, error: "هذا الأوردر غير مسند إلى مصنعك." };
  }

  const photo = await validateUploadedDocument(formData.get("photo"));
  if (photo && !photo.ok) {
    return { ok: false, error: photo.error };
  }

  const order = await prisma.order.findUnique({ where: { id: d.orderId } });
  if (!order) {
    return { ok: false, error: "الأوردر غير موجود." };
  }

  if (d.producedQuantity > order.targetQuantity && actor.role !== "SUPER_ADMIN") {
    return {
      ok: false,
      error: `الكمية المنفذة (${d.producedQuantity}) لا يمكن أن تتجاوز المستهدف (${order.targetQuantity}).`,
    };
  }

  const progressPercent =
    order.targetQuantity > 0
      ? Math.min(100, Math.floor((d.producedQuantity * 100) / order.targetQuantity))
      : 0;
  const deltaQuantity = d.producedQuantity - order.producedQuantity;
  const isPublic = d.isPublic === "true";
  const parsedDue =
    d.expectedCompletionDate && !Number.isNaN(Date.parse(d.expectedCompletionDate))
      ? new Date(d.expectedCompletionDate)
      : undefined;

  await prisma.$transaction(async (tx) => {
    const upd = await tx.productionUpdate.create({
      data: {
        orderId: order.id,
        producedQuantity: d.producedQuantity,
        deltaQuantity,
        progressPercent,
        notes: d.notes ?? null,
        delayReason: d.delayReason ?? null,
        issueDescription: d.issueDescription ?? null,
        isPublic,
        expectedCompletionDate: parsedDue ?? null,
        recordedById: actor.id,
      },
      select: { id: true },
    });

    await tx.order.update({
      where: { id: order.id },
      data: {
        producedQuantity: d.producedQuantity,
        lastProgressAt: new Date(),
        ...(d.notes ? { productionNotes: d.notes } : {}),
        ...(d.delayReason ? { delayReason: d.delayReason } : {}),
        ...(parsedDue ? { expectedEndDate: parsedDue } : {}),
      },
    });

    if (photo && photo.ok) {
      await tx.orderDocument.create({
        data: {
          orderId: order.id,
          category: "PRODUCTION_PHOTO",
          fileName: photo.fileName,
          mimeType: photo.mime,
          sizeBytes: photo.sizeBytes,
          data: photo.data,
          entityType: "ProductionUpdate",
          entityId: upd.id,
          isPublic,
          uploadedById: actor.id,
        },
      });
    }
  });

  await logActivity({
    userId: actor.id,
    action: "FACTORY_PROGRESS_UPDATE",
    entityType: "Order",
    entityId: order.id,
    previousValue: { producedQuantity: order.producedQuantity },
    newValue: {
      producedQuantity: d.producedQuantity,
      progressPercent,
      isPublic,
      delayReason: d.delayReason ?? null,
      issueDescription: d.issueDescription ?? null,
    },
  });

  if (d.delayReason || d.issueDescription) {
    const msg = [d.delayReason, d.issueDescription].filter(Boolean).join(" — ");
    await createNotification({
      role: "OPERATIONS_MANAGER",
      type: d.delayReason ? "PRODUCTION_DELAYED" : "QUALITY_ISSUE",
      titleAr: `تنبيه من المصنع: ${order.code}`,
      titleEn: `Factory alert: ${order.code}`,
      bodyAr: msg,
      bodyEn: msg,
      orderId: order.id,
    });
  } else if (isPublic) {
    await notifyLinkedCustomers({
      orderId: order.id,
      type: "STATUS_CHANGED",
      titleAr: `تحديث تصنيع على ${order.code} (${progressPercent}%)`,
      titleEn: `Production update on ${order.code} (${progressPercent}%)`,
      bodyAr: d.notes ?? `تم تحديث الكمية المنفذة إلى ${d.producedQuantity} من ${order.targetQuantity}.`,
      bodyEn: d.notes ?? `Produced quantity updated to ${d.producedQuantity} of ${order.targetQuantity}.`,
    });
  }

  revalidatePath("/admin/factory");
  revalidatePath(`/admin/orders/${order.id}`);
  revalidatePath(`/orders/${order.id}`);
  revalidatePath("/orders");
  revalidatePath("/");
  revalidatePath("/dashboard/tracking");
  return { ok: true, success: `تم تسجيل تحديث الإنتاج (${progressPercent}%) بنجاح.` };
}

export async function assignFactoryToUserAction(formData: FormData): Promise<void> {
  const actor = await authorizeAction("canManageUser");
  if (!actor) return;
  const userId = formData.get("userId");
  const factoryId = formData.get("assignedFactoryId");
  if (typeof userId !== "string" || !userId.trim()) return;

  await prisma.user.update({
    where: { id: userId },
    data: {
      assignedFactoryId:
        typeof factoryId === "string" && factoryId.trim().length > 0
          ? factoryId.trim()
          : null,
    },
  });
  revalidatePath("/admin/users");
  revalidatePath("/admin/factory");
}

export async function markCustomerNotificationReadAction(
  formData: FormData,
): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const id = formData.get("notificationId");
  if (typeof id === "string" && id === "ALL") {
    await prisma.notification.updateMany({
      where: { userId: user.id, isRead: false },
      data: { isRead: true },
    });
  } else if (typeof id === "string" && id.trim()) {
    await prisma.notification.updateMany({
      where: { id, userId: user.id },
      data: { isRead: true },
    });
  }
  revalidatePath("/dashboard/tracking");
}
