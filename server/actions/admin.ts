"use server";

import { revalidatePath } from "next/cache";
import { StageStatus } from "@prisma/client";
import { getCurrentUser, isAdminRole } from "@/lib/auth";
import { validateUploadedModelImage } from "@/lib/image-upload";
import { prisma } from "@/lib/prisma";
import {
  createOrderSchema,
  createStageSchema,
  reviewAttendanceRequestSchema,
  reviewParticipationSchema,
  updateOrderStatusSchema,
  updateStageStatusSchema,
} from "@/lib/validation";
import {
  createOrderWithDefaultRoadmap,
  recalculateOrderFundedAmount,
} from "@/server/services/order.service";
import type { FormActionState } from "@/server/actions/orders";

async function requireAdminUser() {
  const user = await getCurrentUser();
  if (!user || !isAdminRole(user.role)) {
    return null;
  }
  return user;
}

export async function createOrderAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const admin = await requireAdminUser();
  if (!admin) {
    return { ok: false, error: "غير مصرح بهذا الإجراء" };
  }

  const parsed = createOrderSchema.safeParse({
    code: formData.get("code"),
    titleAr: formData.get("titleAr"),
    titleEn: formData.get("titleEn"),
    descriptionAr: formData.get("descriptionAr"),
    descriptionEn: formData.get("descriptionEn"),
    factoryName: formData.get("factoryName"),
    city: formData.get("city"),
    targetQuantity: formData.get("targetQuantity"),
    unitPrice: formData.get("unitPrice"),
    startDate: formData.get("startDate") || undefined,
    expectedEndDate: formData.get("expectedEndDate") || undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "بيانات الأوردر غير صالحة",
    };
  }

  try {
    const imageResult = await validateUploadedModelImage(
      formData.get("modelImage"),
    );
    if (imageResult && !imageResult.ok) {
      return { ok: false, error: imageResult.error };
    }

    const startDate =
      parsed.data.startDate && !Number.isNaN(Date.parse(parsed.data.startDate))
        ? new Date(parsed.data.startDate)
        : undefined;
    const expectedEndDate =
      parsed.data.expectedEndDate &&
      !Number.isNaN(Date.parse(parsed.data.expectedEndDate))
        ? new Date(parsed.data.expectedEndDate)
        : undefined;

    await createOrderWithDefaultRoadmap({
      code: parsed.data.code,
      titleAr: parsed.data.titleAr,
      titleEn: parsed.data.titleEn,
      descriptionAr: parsed.data.descriptionAr,
      descriptionEn: parsed.data.descriptionEn,
      factoryName: parsed.data.factoryName,
      city: parsed.data.city,
      targetQuantity: parsed.data.targetQuantity,
      unitPrice: parsed.data.unitPrice,
      imageData: imageResult && imageResult.ok ? imageResult.data : undefined,
      imageMime: imageResult && imageResult.ok ? imageResult.mime : undefined,
      startDate,
      expectedEndDate,
      createdById: admin.id,
    });

    revalidatePath("/orders");
    revalidatePath("/admin");
    return {
      ok: true,
      success: "تم إنشاء الأوردر وخارطة المراحل بنجاح.",
    };
  } catch {
    return {
      ok: false,
      error: "تعذر إنشاء الأوردر. تحقق من عدم تكرار الكود.",
    };
  }
}

export async function updateOrderStatusAction(formData: FormData): Promise<void> {
  const admin = await requireAdminUser();
  if (!admin) {
    return;
  }

  const parsed = updateOrderStatusSchema.safeParse({
    orderId: formData.get("orderId"),
    status: formData.get("status"),
  });
  if (!parsed.success) {
    return;
  }

  await prisma.order.update({
    where: { id: parsed.data.orderId },
    data: { status: parsed.data.status },
  });

  revalidatePath("/orders");
  revalidatePath(`/orders/${parsed.data.orderId}`);
  revalidatePath("/admin");
  revalidatePath(`/admin/orders/${parsed.data.orderId}`);
}

export async function updateStageStatusAction(formData: FormData): Promise<void> {
  const admin = await requireAdminUser();
  if (!admin) {
    return;
  }

  const parsed = updateStageStatusSchema.safeParse({
    stageId: formData.get("stageId"),
    orderId: formData.get("orderId"),
    status: formData.get("status"),
  });
  if (!parsed.success) {
    return;
  }

  await prisma.orderStage.update({
    where: { id: parsed.data.stageId },
    data: {
      status: parsed.data.status,
      completedAt:
        parsed.data.status === StageStatus.COMPLETED ? new Date() : null,
    },
  });

  revalidatePath(`/orders/${parsed.data.orderId}`);
  revalidatePath(`/admin/orders/${parsed.data.orderId}`);
}

export async function createStageAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const admin = await requireAdminUser();
  if (!admin) {
    return { ok: false, error: "غير مصرح بهذا الإجراء" };
  }

  const parsed = createStageSchema.safeParse({
    orderId: formData.get("orderId"),
    sortOrder: formData.get("sortOrder"),
    titleAr: formData.get("titleAr"),
    titleEn: formData.get("titleEn"),
    descriptionAr: formData.get("descriptionAr"),
    descriptionEn: formData.get("descriptionEn"),
    plannedDate: formData.get("plannedDate") || undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "بيانات المرحلة غير صالحة",
    };
  }

  try {
    const plannedDate =
      parsed.data.plannedDate && !Number.isNaN(Date.parse(parsed.data.plannedDate))
        ? new Date(parsed.data.plannedDate)
        : null;

    await prisma.orderStage.create({
      data: {
        orderId: parsed.data.orderId,
        sortOrder: parsed.data.sortOrder,
        titleAr: parsed.data.titleAr,
        titleEn: parsed.data.titleEn,
        descriptionAr: parsed.data.descriptionAr,
        descriptionEn: parsed.data.descriptionEn,
        plannedDate,
        status: StageStatus.PENDING,
      },
    });

    revalidatePath(`/orders/${parsed.data.orderId}`);
    revalidatePath(`/admin/orders/${parsed.data.orderId}`);
    return { ok: true, success: "تمت إضافة المرحلة بنجاح." };
  } catch {
    return {
      ok: false,
      error: "تعذر إضافة المرحلة. تأكد من عدم تكرار رقم الترتيب.",
    };
  }
}

export async function reviewParticipationAction(
  formData: FormData,
): Promise<void> {
  const admin = await requireAdminUser();
  if (!admin) {
    return;
  }

  const parsed = reviewParticipationSchema.safeParse({
    participationId: formData.get("participationId"),
    orderId: formData.get("orderId"),
    status: formData.get("status"),
  });
  if (!parsed.success) {
    return;
  }

  await prisma.$transaction(async (tx) => {
    await tx.orderParticipation.update({
      where: { id: parsed.data.participationId },
      data: { status: parsed.data.status },
    });
    await recalculateOrderFundedAmount(tx, parsed.data.orderId);
  });

  revalidatePath("/orders");
  revalidatePath(`/orders/${parsed.data.orderId}`);
  revalidatePath("/dashboard");
  revalidatePath("/admin");
  revalidatePath(`/admin/orders/${parsed.data.orderId}`);
}

export async function reviewAttendanceRequestAction(
  formData: FormData,
): Promise<void> {
  const admin = await requireAdminUser();
  if (!admin) {
    return;
  }

  const parsed = reviewAttendanceRequestSchema.safeParse({
    requestId: formData.get("requestId"),
    orderId: formData.get("orderId"),
    status: formData.get("status"),
    adminNote: formData.get("adminNote"),
  });
  if (!parsed.success) {
    return;
  }

  await prisma.attendanceRequest.update({
    where: { id: parsed.data.requestId },
    data: {
      status: parsed.data.status,
      adminNote: parsed.data.adminNote,
      reviewedById: admin.id,
      reviewedAt: new Date(),
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/attendance");
  revalidatePath("/admin");
  revalidatePath(`/admin/orders/${parsed.data.orderId}`);
}

export async function updateOrderImageAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const admin = await requireAdminUser();
  if (!admin) {
    return { ok: false, error: "غير مصرح بهذا الإجراء" };
  }

  const orderIdValue = formData.get("orderId");
  if (typeof orderIdValue !== "string" || orderIdValue.trim().length === 0) {
    return { ok: false, error: "معرّف الأوردر غير صالح" };
  }
  const orderId = orderIdValue.trim();

  const imageResult = await validateUploadedModelImage(
    formData.get("modelImage"),
  );
  if (!imageResult) {
    return { ok: false, error: "اختر صورة الموديل أولاً" };
  }
  if (!imageResult.ok) {
    return { ok: false, error: imageResult.error };
  }

  try {
    await prisma.order.update({
      where: { id: orderId },
      data: {
        imageData: imageResult.data,
        imageMime: imageResult.mime,
      },
    });
    revalidatePath("/orders");
    revalidatePath(`/orders/${orderId}`);
    revalidatePath("/admin");
    revalidatePath(`/admin/orders/${orderId}`);
    return { ok: true, success: "تم تحديث صورة الموديل بنجاح." };
  } catch {
    return { ok: false, error: "تعذر حفظ صورة الموديل حالياً" };
  }
}

export async function removeOrderImageAction(formData: FormData): Promise<void> {
  const admin = await requireAdminUser();
  if (!admin) {
    return;
  }

  const orderIdValue = formData.get("orderId");
  if (typeof orderIdValue !== "string" || orderIdValue.trim().length === 0) {
    return;
  }
  const orderId = orderIdValue.trim();

  await prisma.order.update({
    where: { id: orderId },
    data: {
      imageData: null,
      imageMime: null,
    },
  });

  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/admin");
  revalidatePath(`/admin/orders/${orderId}`);
}
