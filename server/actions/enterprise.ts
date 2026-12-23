"use server";

import { revalidatePath } from "next/cache";
import { Prisma, type DocumentCategory, type OrderStatus, type Role } from "@prisma/client";
import { authorizeAction, hashPassword } from "@/lib/auth";
import { validateUploadedDocument } from "@/lib/file-upload";
import { computeOrderFinancials } from "@/lib/money";
import {
  ALL_PERMISSION_KEYS,
  canTransitionOrderStatus,
  roleHasPermission,
} from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import {
  advancedOrderSchema,
  archiveOrderSchema,
  changeOrderStatusSchema,
  createUserAdminSchema,
  deliverySchema,
  documentUploadMetaSchema,
  expenseSchema,
  productionUpdateSchema,
  qualityInspectionSchema,
  updateOrderDetailsSchema,
  updateUserRoleSchema,
} from "@/lib/admin-validation";
import { generateNextOrderCode } from "@/server/services/admin.service";
import { createNotification, logActivity } from "@/server/services/audit.service";
import type { FormActionState } from "@/server/actions/orders";

const DEFAULT_ROADMAP_STAGES = [
  {
    sortOrder: 1,
    titleAr: "مراجعة المواصفات والخامات",
    titleEn: "Specifications & materials review",
    descriptionAr: "تأكيد المواصفات الفنية وتوافر الخامات الأساسية في المصنع.",
    descriptionEn: "Confirm technical specifications and core material availability.",
  },
  {
    sortOrder: 2,
    titleAr: "تجهيز خط الإنتاج",
    titleEn: "Production line setup",
    descriptionAr: "ضبط الماكينات وتوزيع فرق التشغيل وبدء العينة الأولى.",
    descriptionEn: "Configure machinery, assign teams, and approve the first sample.",
  },
  {
    sortOrder: 3,
    titleAr: "التشغيل والتصنيع",
    titleEn: "Manufacturing run",
    descriptionAr: "تنفيذ الكمية المستهدفة وفق جدول الإنتاج المعتمد.",
    descriptionEn: "Execute target production volume according to the schedule.",
  },
  {
    sortOrder: 4,
    titleAr: "فحص الجودة والتعبئة",
    titleEn: "Quality check & packing",
    descriptionAr: "مراجعة الجودة النهائية وفرز الوحدات وتجهيز التعبئة.",
    descriptionEn: "Perform final QA inspection, sorting, and packing.",
  },
  {
    sortOrder: 5,
    titleAr: "التسليم والإغلاق",
    titleEn: "Delivery & closeout",
    descriptionAr: "تسليم الأوردر واعتماد التسوية النهائية.",
    descriptionEn: "Hand over the order and finalize closeout.",
  },
] as const;

function revalidateAdminPaths(orderId?: string) {
  revalidatePath("/");
  revalidatePath("/orders");
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath("/admin/production");
  revalidatePath("/admin/quality");
  revalidatePath("/admin/finance");
  revalidatePath("/admin/activity");
  if (orderId) {
    revalidatePath(`/orders/${orderId}`);
    revalidatePath(`/admin/orders/${orderId}`);
  }
}

export async function createAdvancedOrderAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const actor = await authorizeAction("canCreate");
  if (!actor) {
    return { ok: false, error: "ليس لديك صلاحية إنشاء أوردرات" };
  }

  const parsed = advancedOrderSchema.safeParse({
    code: formData.get("code"),
    titleAr: formData.get("titleAr"),
    titleEn: formData.get("titleEn"),
    descriptionAr: formData.get("descriptionAr"),
    descriptionEn: formData.get("descriptionEn"),
    customerName: formData.get("customerName"),
    customerType: formData.get("customerType") || "OTHER",
    customerContact: formData.get("customerContact"),
    factoryName: formData.get("factoryName"),
    suppliers: formData.get("suppliers"),
    city: formData.get("city"),
    factoryContact: formData.get("factoryContact"),
    productCategory: formData.get("productCategory"),
    productType: formData.get("productType"),
    fabricType: formData.get("fabricType"),
    fabricComposition: formData.get("fabricComposition"),
    fabricWeightGsm: formData.get("fabricWeightGsm"),
    fabricColor: formData.get("fabricColor"),
    productColors: formData.get("productColors"),
    availableSizes: formData.get("availableSizes"),
    sizeDistribution: formData.get("sizeDistribution"),
    manufacturingSpecs: formData.get("manufacturingSpecs"),
    requiredAccessories: formData.get("requiredAccessories"),
    additionalNotes: formData.get("additionalNotes"),
    targetQuantity: formData.get("targetQuantity"),
    minimumQuantity: formData.get("minimumQuantity"),
    unitPrice: formData.get("unitPrice"),
    unitManufacturingCost: formData.get("unitManufacturingCost") || "0.00",
    estimatedExpenses: formData.get("estimatedExpenses") || "0.00",
    startDate: formData.get("startDate"),
    expectedEndDate: formData.get("expectedEndDate"),
    finalDeliveryDate: formData.get("finalDeliveryDate"),
    productionManagerId: formData.get("productionManagerId"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "بيانات الأوردر غير صالحة",
    };
  }

  const d = parsed.data;
  const coverImage = await validateUploadedDocument(formData.get("modelImage"), {
    imagesOnly: true,
  });
  if (coverImage && !coverImage.ok) {
    return { ok: false, error: coverImage.error };
  }

  const techPack = await validateUploadedDocument(formData.get("techPack"));
  if (techPack && !techPack.ok) {
    return { ok: false, error: techPack.error };
  }

  const designFile = await validateUploadedDocument(formData.get("designFile"));
  if (designFile && !designFile.ok) {
    return { ok: false, error: designFile.error };
  }

  try {
    const code = d.code ? d.code.toUpperCase() : await generateNextOrderCode();
    const financials = computeOrderFinancials({
      targetQuantity: d.targetQuantity,
      unitPrice: d.unitPrice,
      unitManufacturingCost: d.unitManufacturingCost,
      estimatedExpenses: d.estimatedExpenses,
    });

    const created = await prisma.$transaction(async (tx) => {
      let customerId: string | null = null;
      if (d.customerName) {
        const customer = await tx.customer.create({
          data: {
            name: d.customerName,
            type: d.customerType,
            contactPhone: d.customerContact ?? null,
            city: d.city,
          },
          select: { id: true },
        });
        customerId = customer.id;
      }

      const factory = await tx.factory.upsert({
        where: { name: d.factoryName },
        update: {
          city: d.city,
          ...(d.factoryContact ? { contactPhone: d.factoryContact } : {}),
        },
        create: {
          name: d.factoryName,
          city: d.city,
          contactPhone: d.factoryContact ?? null,
        },
        select: { id: true },
      });

      const order = await tx.order.create({
        data: {
          code,
          titleAr: d.titleAr,
          titleEn: d.titleEn,
          descriptionAr: d.descriptionAr,
          descriptionEn: d.descriptionEn,
          customerId,
          factoryId: factory.id,
          factoryName: d.factoryName,
          suppliers: d.suppliers ?? null,
          city: d.city,
          status: "DRAFT",
          productCategory: d.productCategory ?? null,
          productType: d.productType ?? null,
          fabricType: d.fabricType ?? null,
          fabricComposition: d.fabricComposition ?? null,
          fabricWeightGsm: d.fabricWeightGsm ?? null,
          fabricColor: d.fabricColor ?? null,
          productColors: d.productColors ?? null,
          availableSizes: d.availableSizes ?? null,
          sizeDistribution: d.sizeDistribution ?? null,
          manufacturingSpecs: d.manufacturingSpecs ?? null,
          requiredAccessories: d.requiredAccessories ?? null,
          additionalNotes: d.additionalNotes ?? null,
          targetQuantity: d.targetQuantity,
          minimumQuantity: d.minimumQuantity ?? null,
          unitPrice: new Prisma.Decimal(d.unitPrice),
          unitManufacturingCost: new Prisma.Decimal(d.unitManufacturingCost),
          totalBudget: new Prisma.Decimal(financials.totalBudget),
          totalEstimatedCost: new Prisma.Decimal(financials.totalEstimatedCost),
          estimatedExpenses: new Prisma.Decimal(d.estimatedExpenses),
          estimatedGrossMargin: new Prisma.Decimal(
            financials.estimatedGrossMargin,
          ),
          fundedAmount: new Prisma.Decimal("0.00"),
          currency: "EGP",
          imageData: coverImage && coverImage.ok ? coverImage.data : null,
          imageMime: coverImage && coverImage.ok ? coverImage.mime : null,
          startDate: d.startDate ?? null,
          expectedEndDate: d.expectedEndDate ?? null,
          finalDeliveryDate: d.finalDeliveryDate ?? null,
          productionManagerId: d.productionManagerId ?? null,
          createdById: actor.id,
        },
        select: { id: true, code: true, titleAr: true, titleEn: true },
      });

      await tx.orderStage.createMany({
        data: DEFAULT_ROADMAP_STAGES.map((stage) => ({
          orderId: order.id,
          ...stage,
          status: "PENDING",
        })),
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: null,
          toStatus: "DRAFT",
          changedById: actor.id,
          note: "Initial order creation",
        },
      });

      const attachments: {
        file: { data: Buffer; mime: string; fileName: string; sizeBytes: number };
        category: DocumentCategory;
      }[] = [];
      if (techPack && techPack.ok) {
        attachments.push({ file: techPack, category: "TECH_PACK" });
      }
      if (designFile && designFile.ok) {
        attachments.push({ file: designFile, category: "DESIGN_FILE" });
      }
      if (attachments.length > 0) {
        await tx.orderDocument.createMany({
          data: attachments.map((a) => ({
            orderId: order.id,
            category: a.category,
            fileName: a.file.fileName,
            mimeType: a.file.mime,
            sizeBytes: a.file.sizeBytes,
            data: a.file.data,
            uploadedById: actor.id,
          })),
        });
      }

      return order;
    });

    await logActivity({
      userId: actor.id,
      action: "CREATE_ORDER",
      entityType: "Order",
      entityId: created.id,
      newValue: { code: created.code, titleAr: created.titleAr, status: "DRAFT" },
    });

    await createNotification({
      role: "OPERATIONS_MANAGER",
      type: "NEW_ORDER",
      titleAr: `أوردر جديد: ${created.code}`,
      titleEn: `New order: ${created.code}`,
      bodyAr: `تم إنشاء الأوردر ${created.titleAr} بواسطة ${actor.name}.`,
      bodyEn: `Order ${created.titleEn} created by ${actor.name}.`,
      orderId: created.id,
    });

    revalidateAdminPaths(created.id);
    return {
      ok: true,
      success: `تم إنشاء الأوردر ${created.code} بنجاح.`,
    };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { ok: false, error: "كود الأوردر موجود بالفعل. اختر كوداً فريداً." };
    }
    return { ok: false, error: "تعذر إنشاء الأوردر حالياً." };
  }
}

export async function updateOrderDetailsAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const actor = await authorizeAction("canEdit");
  if (!actor) {
    return { ok: false, error: "ليس لديك صلاحية تعديل الأوردرات" };
  }

  const parsed = updateOrderDetailsSchema.safeParse({
    orderId: formData.get("orderId"),
    code: formData.get("code"),
    titleAr: formData.get("titleAr"),
    titleEn: formData.get("titleEn"),
    descriptionAr: formData.get("descriptionAr"),
    descriptionEn: formData.get("descriptionEn"),
    factoryName: formData.get("factoryName"),
    suppliers: formData.get("suppliers"),
    city: formData.get("city"),
    productCategory: formData.get("productCategory"),
    productType: formData.get("productType"),
    fabricType: formData.get("fabricType"),
    fabricComposition: formData.get("fabricComposition"),
    fabricWeightGsm: formData.get("fabricWeightGsm"),
    fabricColor: formData.get("fabricColor"),
    productColors: formData.get("productColors"),
    availableSizes: formData.get("availableSizes"),
    sizeDistribution: formData.get("sizeDistribution"),
    manufacturingSpecs: formData.get("manufacturingSpecs"),
    requiredAccessories: formData.get("requiredAccessories"),
    additionalNotes: formData.get("additionalNotes"),
    targetQuantity: formData.get("targetQuantity"),
    minimumQuantity: formData.get("minimumQuantity"),
    unitPrice: formData.get("unitPrice"),
    unitManufacturingCost: formData.get("unitManufacturingCost") || "0.00",
    estimatedExpenses: formData.get("estimatedExpenses") || "0.00",
    startDate: formData.get("startDate"),
    expectedEndDate: formData.get("expectedEndDate"),
    finalDeliveryDate: formData.get("finalDeliveryDate"),
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" };
  }

  const d = parsed.data;
  const canEditMoney = await roleHasPermission(actor.role, "canViewMoney");

  try {
    const existing = await prisma.order.findUnique({ where: { id: d.orderId } });
    if (!existing) {
      return { ok: false, error: "الأوردر غير موجود" };
    }

    const effectiveUnitPrice = canEditMoney ? d.unitPrice : existing.unitPrice.toString();
    const effectiveUnitCost = canEditMoney
      ? d.unitManufacturingCost
      : existing.unitManufacturingCost.toString();
    const effectiveEstExp = canEditMoney
      ? d.estimatedExpenses
      : existing.estimatedExpenses.toString();

    const financials = computeOrderFinancials({
      targetQuantity: d.targetQuantity,
      unitPrice: effectiveUnitPrice,
      unitManufacturingCost: effectiveUnitCost,
      estimatedExpenses: effectiveEstExp,
    });

    await prisma.order.update({
      where: { id: d.orderId },
      data: {
        titleAr: d.titleAr,
        titleEn: d.titleEn,
        descriptionAr: d.descriptionAr,
        descriptionEn: d.descriptionEn,
        factoryName: d.factoryName,
        suppliers: d.suppliers ?? null,
        city: d.city,
        productCategory: d.productCategory ?? null,
        productType: d.productType ?? null,
        fabricType: d.fabricType ?? null,
        fabricComposition: d.fabricComposition ?? null,
        fabricWeightGsm: d.fabricWeightGsm ?? null,
        fabricColor: d.fabricColor ?? null,
        productColors: d.productColors ?? null,
        availableSizes: d.availableSizes ?? null,
        sizeDistribution: d.sizeDistribution ?? null,
        manufacturingSpecs: d.manufacturingSpecs ?? null,
        requiredAccessories: d.requiredAccessories ?? null,
        additionalNotes: d.additionalNotes ?? null,
        targetQuantity: d.targetQuantity,
        minimumQuantity: d.minimumQuantity ?? null,
        unitPrice: new Prisma.Decimal(effectiveUnitPrice),
        unitManufacturingCost: new Prisma.Decimal(effectiveUnitCost),
        estimatedExpenses: new Prisma.Decimal(effectiveEstExp),
        totalBudget: new Prisma.Decimal(financials.totalBudget),
        totalEstimatedCost: new Prisma.Decimal(financials.totalEstimatedCost),
        estimatedGrossMargin: new Prisma.Decimal(financials.estimatedGrossMargin),
        startDate: d.startDate ?? null,
        expectedEndDate: d.expectedEndDate ?? null,
        finalDeliveryDate: d.finalDeliveryDate ?? null,
      },
    });

    await logActivity({
      userId: actor.id,
      action: "UPDATE_ORDER",
      entityType: "Order",
      entityId: d.orderId,
      previousValue: { titleAr: existing.titleAr, targetQuantity: existing.targetQuantity },
      newValue: { titleAr: d.titleAr, targetQuantity: d.targetQuantity },
    });

    revalidateAdminPaths(d.orderId);
    return { ok: true, success: "تم حفظ تعديلات الأوردر بنجاح." };
  } catch {
    return { ok: false, error: "تعذر تحديث الأوردر." };
  }
}

export async function changeOrderStatusAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const actor = await authorizeAction("canChangeStat");
  if (!actor) {
    return { ok: false, error: "ليس لديك صلاحية تغيير حالة الأوردر" };
  }

  const parsed = changeOrderStatusSchema.safeParse({
    orderId: formData.get("orderId"),
    status: formData.get("status"),
    note: formData.get("note"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "حالة غير صالحة" };
  }

  const { orderId, status: toStatus, note } = parsed.data;

  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        qualityInspections: { select: { status: true } },
        deliveries: { select: { status: true, deliveredQuantity: true } },
      },
    });
    if (!order) {
      return { ok: false, error: "الأوردر غير موجود" };
    }

    if (!canTransitionOrderStatus(order.status, toStatus, actor.role)) {
      return {
        ok: false,
        error: `لا يمكن الانتقال من ${order.status} إلى ${toStatus} وفق قواعد العمل وصلاحيتك.`,
      };
    }

    if (toStatus === "COMPLETED") {
      const hasPassedQc = order.qualityInspections.some(
        (q) => q.status === "PASSED" || q.status === "CONDITIONAL",
      );
      const totalDelivered = order.deliveries
        .filter((d) => d.status === "DELIVERED" || d.status === "PARTIAL")
        .reduce((s, d) => s + d.deliveredQuantity, 0);

      if (!hasPassedQc) {
        return {
          ok: false,
          error: "لا يمكن إغلاق الأوردر كمكتمل قبل اعتماد فحص الجودة (PASSED/CONDITIONAL).",
        };
      }
      if (totalDelivered <= 0) {
        return {
          ok: false,
          error: "لا يمكن إغلاق الأوردر كمكتمل قبل تسجيل تسليم فعلي معتمد.",
        };
      }
    }

    const fromStatus: OrderStatus = order.status;

    await prisma.$transaction([
      prisma.order.update({
        where: { id: orderId },
        data: {
          status: toStatus,
          ...(toStatus === "COMPLETED" ? { actualCompletionDate: new Date() } : {}),
        },
      }),
      prisma.orderStatusHistory.create({
        data: {
          orderId,
          fromStatus,
          toStatus,
          changedById: actor.id,
          note: note ?? null,
        },
      }),
    ]);

    await logActivity({
      userId: actor.id,
      action: "CHANGE_STATUS",
      entityType: "Order",
      entityId: orderId,
      previousValue: { status: fromStatus },
      newValue: { status: toStatus, note: note ?? null },
    });

    await createNotification({
      role: toStatus === "APPROVED" ? "ORDER_MANAGER" : "OPERATIONS_MANAGER",
      type: toStatus === "APPROVED" ? "ORDER_APPROVED" : "STATUS_CHANGED",
      titleAr: `تغيير حالة ${order.code}`,
      titleEn: `Status changed: ${order.code}`,
      bodyAr: `تم تغيير حالة الأوردر من ${fromStatus} إلى ${toStatus}.`,
      bodyEn: `Order status changed from ${fromStatus} to ${toStatus}.`,
      orderId,
    });

    revalidateAdminPaths(orderId);
    return { ok: true, success: "تم تحديث حالة الأوردر وتسجيلها في السجل." };
  } catch {
    return { ok: false, error: "تعذر تحديث الحالة حالياً." };
  }
}

export async function toggleArchiveOrderAction(formData: FormData): Promise<void> {
  const actor = await authorizeAction("canDelete");
  if (!actor) return;

  const parsed = archiveOrderSchema.safeParse({
    orderId: formData.get("orderId"),
    archive: formData.get("archive"),
  });
  if (!parsed.success) return;

  await prisma.order.update({
    where: { id: parsed.data.orderId },
    data: {
      isArchived: parsed.data.archive,
      archivedAt: parsed.data.archive ? new Date() : null,
    },
  });

  await logActivity({
    userId: actor.id,
    action: parsed.data.archive ? "ARCHIVE_ORDER" : "RESTORE_ORDER",
    entityType: "Order",
    entityId: parsed.data.orderId,
  });

  revalidateAdminPaths(parsed.data.orderId);
}

export async function recordProductionUpdateAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const actor = await authorizeAction("canEdit");
  if (!actor) {
    return { ok: false, error: "ليس لديك صلاحية تسجيل تحديثات الإنتاج" };
  }

  const parsed = productionUpdateSchema.safeParse({
    orderId: formData.get("orderId"),
    producedQuantity: formData.get("producedQuantity"),
    notes: formData.get("notes"),
    delayReason: formData.get("delayReason"),
    actualCompletionDate: formData.get("actualCompletionDate"),
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" };
  }

  const photo = await validateUploadedDocument(formData.get("photo"), {
    imagesOnly: true,
  });
  if (photo && !photo.ok) {
    return { ok: false, error: photo.error };
  }

  const d = parsed.data;
  try {
    const order = await prisma.order.findUnique({ where: { id: d.orderId } });
    if (!order) {
      return { ok: false, error: "الأوردر غير موجود" };
    }

    if (d.producedQuantity > order.targetQuantity && actor.role !== "SUPER_ADMIN") {
      return {
        ok: false,
        error: `لا يمكن تسجيل كمية منتجة (${d.producedQuantity}) تتجاوز الكمية المعتمدة (${order.targetQuantity}).`,
      };
    }

    const progressPercent =
      order.targetQuantity > 0
        ? Math.min(100, Math.floor((d.producedQuantity * 100) / order.targetQuantity))
        : 0;
    const deltaQuantity = d.producedQuantity - order.producedQuantity;

    const update = await prisma.$transaction(async (tx) => {
      const created = await tx.productionUpdate.create({
        data: {
          orderId: order.id,
          producedQuantity: d.producedQuantity,
          deltaQuantity,
          progressPercent,
          notes: d.notes ?? null,
          delayReason: d.delayReason ?? null,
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
          ...(d.actualCompletionDate
            ? { actualCompletionDate: d.actualCompletionDate }
            : {}),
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
            entityId: created.id,
            uploadedById: actor.id,
          },
        });
      }

      return created;
    });

    await logActivity({
      userId: actor.id,
      action: "PRODUCTION_UPDATE",
      entityType: "Order",
      entityId: order.id,
      previousValue: { producedQuantity: order.producedQuantity },
      newValue: { producedQuantity: d.producedQuantity, progressPercent },
    });

    if (d.delayReason) {
      await createNotification({
        role: "OPERATIONS_MANAGER",
        type: "PRODUCTION_DELAYED",
        titleAr: `تأخر إنتاج: ${order.code}`,
        titleEn: `Production delay: ${order.code}`,
        bodyAr: d.delayReason,
        bodyEn: d.delayReason,
        orderId: order.id,
      });
    }

    revalidateAdminPaths(order.id);
    return {
      ok: true,
      success: `تم تسجيل تحديث الإنتاج (${progressPercent}%) بنجاح.`,
    };
  } catch {
    return { ok: false, error: "تعذر تسجيل تحديث الإنتاج." };
  }
}

export async function recordQualityInspectionAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const actor = await authorizeAction("canApprove");
  if (!actor) {
    return { ok: false, error: "ليس لديك صلاحية تسجيل تقارير الجودة" };
  }

  const parsed = qualityInspectionSchema.safeParse({
    orderId: formData.get("orderId"),
    inspectionDate: formData.get("inspectionDate"),
    inspectedQuantity: formData.get("inspectedQuantity"),
    acceptedQuantity: formData.get("acceptedQuantity"),
    rejectedQuantity: formData.get("rejectedQuantity"),
    status: formData.get("status"),
    defectNotes: formData.get("defectNotes"),
    inspectorName: formData.get("inspectorName") || actor.name,
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" };
  }

  const attachment = await validateUploadedDocument(formData.get("attachment"));
  if (attachment && !attachment.ok) {
    return { ok: false, error: attachment.error };
  }

  const d = parsed.data;
  try {
    const order = await prisma.order.findUnique({ where: { id: d.orderId } });
    if (!order) {
      return { ok: false, error: "الأوردر غير موجود" };
    }

    const inspection = await prisma.$transaction(async (tx) => {
      const qc = await tx.qualityInspection.create({
        data: {
          orderId: order.id,
          inspectionDate: new Date(d.inspectionDate),
          inspectedQuantity: d.inspectedQuantity,
          acceptedQuantity: d.acceptedQuantity,
          rejectedQuantity: d.rejectedQuantity,
          status: d.status,
          defectNotes: d.defectNotes ?? null,
          inspectorName: d.inspectorName,
          inspectorId: actor.id,
        },
        select: { id: true },
      });

      if (attachment && attachment.ok) {
        await tx.orderDocument.create({
          data: {
            orderId: order.id,
            category: "QC_ATTACHMENT",
            fileName: attachment.fileName,
            mimeType: attachment.mime,
            sizeBytes: attachment.sizeBytes,
            data: attachment.data,
            entityType: "QualityInspection",
            entityId: qc.id,
            uploadedById: actor.id,
          },
        });
      }

      return qc;
    });

    await logActivity({
      userId: actor.id,
      action: "QUALITY_INSPECTION",
      entityType: "QualityInspection",
      entityId: inspection.id,
      newValue: { orderId: order.id, status: d.status, accepted: d.acceptedQuantity, rejected: d.rejectedQuantity },
    });

    if (d.status === "FAILED") {
      await createNotification({
        role: "OPERATIONS_MANAGER",
        type: "QUALITY_ISSUE",
        titleAr: `مشكلة جودة في ${order.code}`,
        titleEn: `Quality issue on ${order.code}`,
        bodyAr: d.defectNotes ?? "تم تسجيل تقرير فحص جودة مرفوض.",
        bodyEn: d.defectNotes ?? "A failed quality inspection was recorded.",
        orderId: order.id,
      });
    }

    revalidateAdminPaths(order.id);
    return { ok: true, success: "تم حفظ تقرير فحص الجودة بنجاح." };
  } catch {
    return { ok: false, error: "تعذر حفظ تقرير الجودة." };
  }
}

export async function recordDeliveryAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const actor = await authorizeAction("canEdit");
  if (!actor) {
    return { ok: false, error: "ليس لديك صلاحية تسجيل التسليم" };
  }

  const parsed = deliverySchema.safeParse({
    orderId: formData.get("orderId"),
    deliveryDate: formData.get("deliveryDate"),
    location: formData.get("location"),
    deliveredQuantity: formData.get("deliveredQuantity"),
    receiverName: formData.get("receiverName"),
    status: formData.get("status"),
    notes: formData.get("notes"),
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" };
  }

  const proof = await validateUploadedDocument(formData.get("proof"));
  if (proof && !proof.ok) {
    return { ok: false, error: proof.error };
  }

  const d = parsed.data;
  try {
    const order = await prisma.order.findUnique({ where: { id: d.orderId } });
    if (!order) {
      return { ok: false, error: "الأوردر غير موجود" };
    }

    const result = await prisma.$transaction(async (tx) => {
      const agg = await tx.delivery.aggregate({
        where: {
          orderId: order.id,
          status: { in: ["DELIVERED", "PARTIAL"] },
        },
        _sum: { deliveredQuantity: true },
      });
      const alreadyDelivered = agg._sum.deliveredQuantity ?? 0;
      const countNew = d.status === "DELIVERED" || d.status === "PARTIAL";
      const cumulative = countNew
        ? alreadyDelivered + d.deliveredQuantity
        : alreadyDelivered;
      if (countNew && cumulative > order.targetQuantity && actor.role !== "SUPER_ADMIN") {
        throw new Error(`DELIVERY_EXCEEDS_TARGET:${order.targetQuantity - alreadyDelivered}`);
      }
      const remaining = Math.max(0, order.targetQuantity - cumulative);

      const delivery = await tx.delivery.create({
        data: {
          orderId: order.id,
          deliveryDate: new Date(d.deliveryDate),
          location: d.location,
          deliveredQuantity: d.deliveredQuantity,
          remainingQuantity: remaining,
          receiverName: d.receiverName,
          status: d.status,
          notes: d.notes ?? null,
          recordedById: actor.id,
        },
        select: { id: true },
      });

      await tx.order.update({
        where: { id: order.id },
        data: { deliveredQuantity: cumulative },
      });

      if (proof && proof.ok) {
        await tx.orderDocument.create({
          data: {
            orderId: order.id,
            category: "PROOF_OF_DELIVERY",
            fileName: proof.fileName,
            mimeType: proof.mime,
            sizeBytes: proof.sizeBytes,
            data: proof.data,
            entityType: "Delivery",
            entityId: delivery.id,
            uploadedById: actor.id,
          },
        });
      }

      return { delivery, cumulative, remaining };
    });

    await logActivity({
      userId: actor.id,
      action: "RECORD_DELIVERY",
      entityType: "Delivery",
      entityId: result.delivery.id,
      newValue: {
        orderId: order.id,
        deliveredQuantity: d.deliveredQuantity,
        status: d.status,
      },
    });

    if (d.status === "DELIVERED") {
      await createNotification({
        role: "OPERATIONS_MANAGER",
        type: "DELIVERY_COMPLETED",
        titleAr: `تسليم أوردر: ${order.code}`,
        titleEn: `Delivery completed: ${order.code}`,
        bodyAr: `تم تسليم ${d.deliveredQuantity} وحدة إلى ${d.receiverName}.`,
        bodyEn: `Delivered ${d.deliveredQuantity} units to ${d.receiverName}.`,
        orderId: order.id,
      });
    }

    revalidateAdminPaths(order.id);
    return { ok: true, success: "تم تسجيل عملية التسليم بنجاح." };
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("DELIVERY_EXCEEDS_TARGET:")) {
      const rem = err.message.split(":")[1] ?? "0";
      return {
        ok: false,
        error: `إجمالي التسليم يتجاوز الكمية المعتمدة. المتبقي المتاح للتسليم: ${rem} وحدة.`,
      };
    }
    return { ok: false, error: "تعذر تسجيل عملية التسليم." };
  }
}

export async function recordExpenseAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const actor = await authorizeAction("canViewMoney");
  if (!actor || !(await roleHasPermission(actor.role, "canCreate"))) {
    return { ok: false, error: "ليس لديك صلاحية تسجيل مصروفات مالية" };
  }

  const parsed = expenseSchema.safeParse({
    orderId: formData.get("orderId"),
    category: formData.get("category"),
    amount: formData.get("amount"),
    expenseDate: formData.get("expenseDate"),
    description: formData.get("description"),
    reference: formData.get("reference"),
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" };
  }

  const doc = await validateUploadedDocument(formData.get("document"));
  if (doc && !doc.ok) {
    return { ok: false, error: doc.error };
  }

  const d = parsed.data;
  try {
    const expense = await prisma.$transaction(async (tx) => {
      const created = await tx.orderExpense.create({
        data: {
          orderId: d.orderId,
          category: d.category,
          amount: new Prisma.Decimal(d.amount),
          currency: "EGP",
          expenseDate: new Date(d.expenseDate),
          description: d.description,
          reference: d.reference ?? null,
          createdById: actor.id,
        },
        select: { id: true },
      });

      if (doc && doc.ok) {
        await tx.orderDocument.create({
          data: {
            orderId: d.orderId,
            category: "FINANCIAL_DOCUMENT",
            fileName: doc.fileName,
            mimeType: doc.mime,
            sizeBytes: doc.sizeBytes,
            data: doc.data,
            entityType: "OrderExpense",
            entityId: created.id,
            uploadedById: actor.id,
          },
        });
      }

      return created;
    });

    await logActivity({
      userId: actor.id,
      action: "RECORD_EXPENSE",
      entityType: "OrderExpense",
      entityId: expense.id,
      newValue: { orderId: d.orderId, category: d.category, amount: d.amount },
    });

    revalidateAdminPaths(d.orderId);
    return { ok: true, success: "تم تسجيل القيد المحاسبي الداخلي بنجاح." };
  } catch {
    return { ok: false, error: "تعذر تسجيل المصروف حالياً." };
  }
}

export async function uploadOrderDocumentAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const actor = await authorizeAction("canEdit");
  if (!actor) {
    return { ok: false, error: "ليس لديك صلاحية رفع مرفقات" };
  }

  const meta = documentUploadMetaSchema.safeParse({
    orderId: formData.get("orderId"),
    category: formData.get("category"),
    entityType: formData.get("entityType"),
    entityId: formData.get("entityId"),
  });
  if (!meta.success) {
    return { ok: false, error: "بيانات المرفق غير صالحة" };
  }

  const file = await validateUploadedDocument(formData.get("file"));
  if (!file) {
    return { ok: false, error: "اختر ملفاً أولاً" };
  }
  if (!file.ok) {
    return { ok: false, error: file.error };
  }

  await prisma.orderDocument.create({
    data: {
      orderId: meta.data.orderId,
      category: meta.data.category,
      fileName: file.fileName,
      mimeType: file.mime,
      sizeBytes: file.sizeBytes,
      data: file.data,
      entityType: meta.data.entityType ?? null,
      entityId: meta.data.entityId ?? null,
      uploadedById: actor.id,
    },
  });

  revalidateAdminPaths(meta.data.orderId);
  return { ok: true, success: "تم رفع المرفق بنجاح." };
}

export async function createUserAdminAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const actor = await authorizeAction("canManageUser");
  if (!actor) {
    return { ok: false, error: "ليس لديك صلاحية إدارة المستخدمين" };
  }

  const parsed = createUserAdminSchema.safeParse({
    name: formData.get("name"),
    username: formData.get("username"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    password: formData.get("password"),
    role: formData.get("role"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" };
  }

  try {
    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        username: parsed.data.username ?? null,
        email: parsed.data.email,
        phone: parsed.data.phone ?? null,
        passwordHash: hashPassword(parsed.data.password),
        role: parsed.data.role,
        isActive: true,
      },
      select: { id: true, email: true, role: true },
    });

    await logActivity({
      userId: actor.id,
      action: "CREATE_USER",
      entityType: "User",
      entityId: user.id,
      newValue: { email: user.email, role: user.role },
    });

    revalidatePath("/admin/users");
    return { ok: true, success: "تم إنشاء المستخدم بنجاح." };
  } catch {
    return { ok: false, error: "البريد الإلكتروني أو اسم المستخدم مستخدم بالفعل." };
  }
}

export async function updateUserRoleAction(formData: FormData): Promise<void> {
  const actor = await authorizeAction("canManageUser");
  if (!actor) return;

  const parsed = updateUserRoleSchema.safeParse({
    userId: formData.get("userId"),
    role: formData.get("role"),
    isActive: formData.get("isActive"),
  });
  if (!parsed.success) return;

  const prev = await prisma.user.findUnique({
    where: { id: parsed.data.userId },
    select: { role: true, isActive: true },
  });
  if (!prev) return;

  await prisma.user.update({
    where: { id: parsed.data.userId },
    data: { role: parsed.data.role, isActive: parsed.data.isActive },
  });

  await logActivity({
    userId: actor.id,
    action: "UPDATE_USER_ROLE",
    entityType: "User",
    entityId: parsed.data.userId,
    previousValue: prev,
    newValue: { role: parsed.data.role, isActive: parsed.data.isActive },
  });

  revalidatePath("/admin/users");
}

export async function updateRolePermissionsAction(formData: FormData): Promise<void> {
  const actor = await authorizeAction("canManageUser");
  if (!actor) return;

  const roleRaw = formData.get("role");
  if (typeof roleRaw !== "string" || roleRaw === "SUPER_ADMIN") return;
  const role = roleRaw as Role;

  const data = {
    canView: formData.get("canView") === "on",
    canCreate: formData.get("canCreate") === "on",
    canEdit: formData.get("canEdit") === "on",
    canDelete: formData.get("canDelete") === "on",
    canApprove: formData.get("canApprove") === "on",
    canExport: formData.get("canExport") === "on",
    canViewMoney: formData.get("canViewMoney") === "on",
    canManageUser: formData.get("canManageUser") === "on",
    canChangeStat: formData.get("canChangeStat") === "on",
  };

  for (const key of ALL_PERMISSION_KEYS) {
    if (typeof data[key] !== "boolean") return;
  }

  await prisma.rolePermission.upsert({
    where: { role },
    update: data,
    create: { role, ...data },
  });

  await logActivity({
    userId: actor.id,
    action: "UPDATE_ROLE_PERMISSIONS",
    entityType: "RolePermission",
    entityId: role,
    newValue: data,
  });

  revalidatePath("/admin/users");
}

export async function markNotificationReadAction(formData: FormData): Promise<void> {
  const actor = await authorizeAction("canView");
  if (!actor) return;

  const id = formData.get("notificationId");
  if (typeof id === "string" && id === "ALL") {
    await prisma.notification.updateMany({
      where: {
        isRead: false,
        OR: [{ userId: actor.id }, { role: actor.role }, { userId: null, role: null }],
      },
      data: { isRead: true },
    });
  } else if (typeof id === "string" && id.length > 0) {
    await prisma.notification.updateMany({
      where: { id },
      data: { isRead: true },
    });
  }

  revalidatePath("/admin/activity");
  revalidatePath("/admin");
}
