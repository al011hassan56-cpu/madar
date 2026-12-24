"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma, type DocumentCategory, type OrderStatus } from "@prisma/client";
import { z } from "zod";
import { authorizeAction } from "@/lib/auth";
import { parseUploadedAiFiles } from "@/lib/ai-file-parser";
import { computeOrderFinancials } from "@/lib/money";
import { roleHasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { TWELVE_APPAREL_STAGES } from "@/lib/production-stages";
import { generateNextOrderCode } from "@/server/services/admin.service";
import {
  evaluateIntakeStatus,
  runMadarAiExtraction,
  type ExtractedOrderPayload,
} from "@/server/services/ai-order-engine";
import { createNotification, logActivity } from "@/server/services/audit.service";

export type AiActionState = {
  ok: boolean;
  error?: string;
  success?: string;
  draftId?: string;
  orderId?: string;
};

export async function analyzeAiOrderAction(
  _prev: AiActionState,
  formData: FormData,
): Promise<AiActionState> {
  const actor = await authorizeAction("canCreate");
  if (!actor) {
    return { ok: false, error: "ليس لديك صلاحية استخدام مركز الأوردرات الذكي." };
  }

  const promptNote = String(formData.get("promptNote") ?? "").trim().slice(0, 4000);
  const fileEntries = formData.getAll("files");
  const parsedFiles = await parseUploadedAiFiles(fileEntries);
  if (!parsedFiles.ok) {
    return { ok: false, error: parsedFiles.error };
  }

  if (parsedFiles.files.length === 0 && promptNote.length < 5) {
    return {
      ok: false,
      error: "يرجى رفع ملف واحد على الأقل أو كتابة وصف للأوردر للتحليل.",
    };
  }

  try {
    const extraction = await runMadarAiExtraction(parsedFiles.files, promptNote);
    const draft = await prisma.aiOrderDraft.create({
      data: {
        status: extraction.intakeStatus,
        engineMode: extraction.engineMode,
        promptNote: promptNote || null,
        extractedJson: JSON.stringify(extraction.payload),
        warningsJson:
          extraction.warnings.length > 0
            ? JSON.stringify(extraction.warnings)
            : null,
        createdById: actor.id,
        files:
          parsedFiles.files.length > 0
            ? {
                createMany: {
                  data: parsedFiles.files.map((f) => ({
                    fileName: f.fileName,
                    mimeType: f.mimeType,
                    sizeBytes: f.sizeBytes,
                    extractedText: f.extractedText || null,
                    data: f.data,
                  })),
                },
              }
            : undefined,
      },
      select: { id: true },
    });

    await logActivity({
      userId: actor.id,
      action: "AI_ORDER_ANALYZED",
      entityType: "AiOrderDraft",
      entityId: draft.id,
      newValue: {
        engineMode: extraction.engineMode,
        filesCount: parsedFiles.files.length,
        status: extraction.intakeStatus,
      },
    });

    revalidatePath("/admin/ai-orders");
    redirect(`/admin/ai-orders/${draft.id}`);
  } catch (err) {
    // Allow Next.js redirect errors to propagate.
    if (
      err &&
      typeof err === "object" &&
      "digest" in err &&
      typeof (err as { digest?: unknown }).digest === "string" &&
      (err as { digest: string }).digest.startsWith("NEXT_REDIRECT")
    ) {
      throw err;
    }
    return { ok: false, error: "تعذر تحليل الملفات وحفظ المسودة حالياً." };
  }
}

const fieldString = (max = 2000) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null));

const editPayloadSchema = z.object({
  draftId: z.string().trim().min(1),
  titleAr: fieldString(160),
  titleEn: fieldString(160),
  productType: fieldString(120),
  productCategory: fieldString(120),
  descriptionAr: fieldString(3000),
  descriptionEn: fieldString(3000),
  fabricType: fieldString(120),
  fabricComposition: fieldString(200),
  fabricWeightGsm: fieldString(10),
  productColors: fieldString(300),
  availableSizes: fieldString(200),
  sizeDistribution: fieldString(500),
  targetQuantity: fieldString(12),
  minimumQuantity: fieldString(12),
  manufacturingSpecs: fieldString(2000),
  requiredAccessories: fieldString(1000),
  unitManufacturingCost: fieldString(20),
  unitPrice: fieldString(20),
  estimatedExpenses: fieldString(20),
  participationValue: fieldString(20),
  executionDays: fieldString(8),
  factoryName: fieldString(160),
  city: fieldString(100),
  suppliers: fieldString(500),
  customerName: fieldString(160),
  customerContact: fieldString(200),
  materialsStatus: fieldString(160),
  startDate: fieldString(20),
  expectedEndDate: fieldString(20),
  finalDeliveryDate: fieldString(20),
  stagesText: fieldString(1500),
  qualityRequirements: fieldString(1500),
  additionalNotes: fieldString(2000),
});

function buildUpdatedPayload(
  prev: ExtractedOrderPayload,
  values: Record<string, string | null>,
): ExtractedOrderPayload {
  const next: ExtractedOrderPayload = { ...prev };
  for (const key of Object.keys(prev) as (keyof ExtractedOrderPayload)[]) {
    if (!(key in values)) continue;
    const val = values[key] ?? null;
    if (!val) {
      next[key] = { value: null, status: "missing" };
    } else if (val !== prev[key].value) {
      next[key] = { value: val, status: "confirmed", source: "admin-review" };
    }
  }
  return next;
}

export async function updateAiDraftAction(
  _prev: AiActionState,
  formData: FormData,
): Promise<AiActionState> {
  const actor = await authorizeAction("canCreate");
  if (!actor) {
    return { ok: false, error: "ليس لديك صلاحية تعديل المسودة." };
  }

  const raw: Record<string, unknown> = {};
  formData.forEach((v, k) => {
    raw[k] = typeof v === "string" ? v : "";
  });

  const parsed = editPayloadSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة.",
    };
  }

  const draft = await prisma.aiOrderDraft.findUnique({
    where: { id: parsed.data.draftId },
  });
  if (!draft) return { ok: false, error: "المسودة غير موجودة." };
  if (draft.generatedOrderId) {
    return { ok: false, error: "تم إنشاء الأوردر بالفعل من هذه المسودة." };
  }

  const prevPayload = JSON.parse(draft.extractedJson) as ExtractedOrderPayload;
  const { draftId, ...fields } = parsed.data;
  const updatedPayload = buildUpdatedPayload(
    prevPayload,
    fields as Record<string, string | null>,
  );
  const newStatus = evaluateIntakeStatus(updatedPayload);

  await prisma.aiOrderDraft.update({
    where: { id: draftId },
    data: {
      extractedJson: JSON.stringify(updatedPayload),
      status: newStatus,
    },
  });

  await logActivity({
    userId: actor.id,
    action: "AI_DRAFT_UPDATED",
    entityType: "AiOrderDraft",
    entityId: draftId,
    newValue: { status: newStatus },
  });

  revalidatePath(`/admin/ai-orders/${draftId}`);
  revalidatePath("/admin/ai-orders");
  return { ok: true, success: "تم حفظ تعديلات المراجعة الذكية بنجاح.", draftId };
}

const MONEY_PATTERN = /^(?:0|[1-9]\d{0,15})(?:\.\d{1,2})?$/;

export async function generateOrderFromAiDraftAction(
  _prev: AiActionState,
  formData: FormData,
): Promise<AiActionState> {
  const actor = await authorizeAction("canCreate");
  if (!actor) {
    return { ok: false, error: "ليس لديك صلاحية إنشاء أوردرات." };
  }

  const raw: Record<string, unknown> = {};
  formData.forEach((v, k) => {
    raw[k] = typeof v === "string" ? v : "";
  });

  const parsed = editPayloadSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "بيانات المراجعة غير صالحة.",
    };
  }

  const publishMode = String(formData.get("publishMode") ?? "DRAFT");
  const useTwelveStages = formData.get("useTwelveStages") === "on";
  const orderCloseDate = String(formData.get("orderCloseDate") ?? "").trim();

  const canPublishDirectly =
    publishMode === "PUBLISH"
      ? (await roleHasPermission(actor.role, "canApprove")) ||
        (await roleHasPermission(actor.role, "canChangeStat"))
      : true;

  if (publishMode === "PUBLISH" && !canPublishDirectly) {
    return {
      ok: false,
      error: "ليس لديك صلاحية النشر المباشر؛ يمكنك حفظ الأوردر كمسودة فقط.",
    };
  }

  const draft = await prisma.aiOrderDraft.findUnique({
    where: { id: parsed.data.draftId },
    include: { files: true },
  });
  if (!draft) return { ok: false, error: "المسودة غير موجودة." };
  if (draft.generatedOrderId) {
    return {
      ok: false,
      error: "تم إنشاء أوردر بالفعل من هذه المسودة (منع التكرار).",
    };
  }

  const d = parsed.data;
  if (!d.titleAr) return { ok: false, error: "اسم المنتج بالعربية مطلوب." };
  if (!d.factoryName) return { ok: false, error: "اسم المصنع أو الورشة مطلوب." };
  if (!d.city) return { ok: false, error: "المدينة مطلوبة." };

  const targetQty = d.targetQuantity ? parseInt(d.targetQuantity, 10) : NaN;
  if (!Number.isInteger(targetQty) || targetQty <= 0) {
    return { ok: false, error: "عدد القطع المستهدف يجب أن يكون عدداً صحيحاً موجباً." };
  }

  const unitPrice = (d.unitPrice ?? "").replace(/,/g, "").trim();
  if (!MONEY_PATTERN.test(unitPrice) || Number(unitPrice) <= 0) {
    return { ok: false, error: "سعر البيع للقطعة غير صالح." };
  }

  const unitCost = (d.unitManufacturingCost ?? "0.00").replace(/,/g, "").trim() || "0.00";
  const estExp = (d.estimatedExpenses ?? "0.00").replace(/,/g, "").trim() || "0.00";
  if (!MONEY_PATTERN.test(unitCost) || !MONEY_PATTERN.test(estExp)) {
    return { ok: false, error: "صيغة التكلفة أو المصروفات غير صالحة." };
  }

  const minQty = d.minimumQuantity ? parseInt(d.minimumQuantity, 10) : null;
  if (minQty !== null && (!Number.isInteger(minQty) || minQty < 1 || minQty > targetQty)) {
    return { ok: false, error: "الحد الأدنى للمشاركة يجب أن يكون بين 1 والكمية المستهدفة." };
  }

  const gsmVal = d.fabricWeightGsm ? parseInt(d.fabricWeightGsm, 10) : null;
  const parseOptDate = (s: string | null | undefined) => {
    if (!s) return null;
    const dt = new Date(s);
    return Number.isNaN(dt.getTime()) ? null : dt;
  };

  const titleEn = d.titleEn ?? d.titleAr;
  const descriptionAr =
    d.descriptionAr ??
    ([d.productType, d.fabricType, d.manufacturingSpecs, d.additionalNotes]
      .filter(Boolean)
      .join(" — ") ||
      d.titleAr);
  const descriptionEn = d.descriptionEn ?? descriptionAr;

  const extraNotesParts = [
    d.additionalNotes,
    d.materialsStatus ? `حالة الخامات: ${d.materialsStatus}` : null,
    d.qualityRequirements ? `متطلبات الجودة: ${d.qualityRequirements}` : null,
    d.executionDays ? `مدة التنفيذ المتوقعة: ${d.executionDays} يوم` : null,
    d.participationValue ? `قيمة المشاركة المطلوبة: ${d.participationValue} EGP` : null,
    orderCloseDate ? `موعد إغلاق المشاركة: ${orderCloseDate}` : null,
    d.stagesText ? `مراحل مقترحة: ${d.stagesText}` : null,
  ].filter(Boolean);

  const financials = computeOrderFinancials({
    targetQuantity: targetQty,
    unitPrice,
    unitManufacturingCost: unitCost,
    estimatedExpenses: estExp,
  });

  const code = await generateNextOrderCode();
  const initialStatus: OrderStatus = publishMode === "PUBLISH" ? "OPEN" : "DRAFT";
  const coverImage = draft.files.find((f) => f.mimeType.startsWith("image/"));

  const prevPayload = JSON.parse(draft.extractedJson) as ExtractedOrderPayload;
  const { draftId, ...fields } = d;
  const finalPayload = buildUpdatedPayload(
    prevPayload,
    fields as Record<string, string | null>,
  );

  const createdOrder = await prisma.$transaction(async (tx) => {
    let customerId: string | null = null;
    if (d.customerName) {
      const cust = await tx.customer.create({
        data: {
          name: d.customerName,
          contactPhone: d.customerContact ?? null,
          city: d.city!,
        },
        select: { id: true },
      });
      customerId = cust.id;
    }

    const factory = await tx.factory.upsert({
      where: { name: d.factoryName! },
      update: { city: d.city! },
      create: { name: d.factoryName!, city: d.city! },
      select: { id: true },
    });

    const order = await tx.order.create({
      data: {
        code,
        titleAr: d.titleAr!,
        titleEn,
        descriptionAr,
        descriptionEn,
        customerId,
        factoryId: factory.id,
        factoryName: d.factoryName!,
        suppliers: d.suppliers ?? null,
        city: d.city!,
        status: initialStatus,
        productCategory: d.productCategory ?? null,
        productType: d.productType ?? null,
        fabricType: d.fabricType ?? null,
        fabricComposition: d.fabricComposition ?? null,
        fabricWeightGsm: gsmVal && Number.isFinite(gsmVal) ? gsmVal : null,
        productColors: d.productColors ?? null,
        availableSizes: d.availableSizes ?? null,
        sizeDistribution: d.sizeDistribution ?? null,
        manufacturingSpecs: d.manufacturingSpecs ?? null,
        requiredAccessories: d.requiredAccessories ?? null,
        additionalNotes: extraNotesParts.join("\n") || null,
        targetQuantity: targetQty,
        minimumQuantity: minQty,
        unitPrice: new Prisma.Decimal(unitPrice),
        unitManufacturingCost: new Prisma.Decimal(unitCost),
        totalBudget: new Prisma.Decimal(financials.totalBudget),
        totalEstimatedCost: new Prisma.Decimal(financials.totalEstimatedCost),
        estimatedExpenses: new Prisma.Decimal(estExp),
        estimatedGrossMargin: new Prisma.Decimal(financials.estimatedGrossMargin),
        fundedAmount: new Prisma.Decimal("0.00"),
        currency: "EGP",
        imageData: coverImage ? coverImage.data : null,
        imageMime: coverImage ? coverImage.mimeType : null,
        startDate: parseOptDate(d.startDate),
        expectedEndDate: parseOptDate(d.expectedEndDate),
        finalDeliveryDate: parseOptDate(d.finalDeliveryDate),
        createdById: actor.id,
      },
      select: { id: true, code: true, titleAr: true },
    });

    const stagesData = useTwelveStages
      ? TWELVE_APPAREL_STAGES
      : TWELVE_APPAREL_STAGES.slice(0, 5);

    await tx.orderStage.createMany({
      data: stagesData.map((s) => ({
        orderId: order.id,
        ...s,
        status: "PENDING",
      })),
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        fromStatus: null,
        toStatus: initialStatus,
        changedById: actor.id,
        note: `Generated from MADAR AI Draft ${draftId} (${draft.engineMode})`,
      },
    });

    if (draft.files.length > 0) {
      await tx.orderDocument.createMany({
        data: draft.files.map((f) => {
          const category: DocumentCategory = f.mimeType.startsWith("image/")
            ? "PRODUCT_IMAGE"
            : f.mimeType === "application/pdf"
              ? "TECH_PACK"
              : "OTHER";
          return {
            orderId: order.id,
            category,
            fileName: f.fileName,
            mimeType: f.mimeType,
            sizeBytes: f.sizeBytes,
            data: f.data,
            uploadedById: actor.id,
          };
        }),
      });
    }

    await tx.aiOrderDraft.update({
      where: { id: draftId },
      data: {
        status: "GENERATED",
        generatedOrderId: order.id,
        extractedJson: JSON.stringify(finalPayload),
      },
    });

    return order;
  });

  await Promise.all([
    logActivity({
      userId: actor.id,
      action: "AI_ORDER_GENERATED",
      entityType: "Order",
      entityId: createdOrder.id,
      newValue: {
        code: createdOrder.code,
        draftId,
        status: initialStatus,
        engineMode: draft.engineMode,
      },
    }),
    createNotification({
      role: "OPERATIONS_MANAGER",
      type: "NEW_ORDER",
      titleAr: `أوردر ذكي جديد: ${createdOrder.code}`,
      titleEn: `New AI Order: ${createdOrder.code}`,
      bodyAr: `تم إنشاء ${createdOrder.titleAr} عبر MADAR AI (${initialStatus}).`,
      bodyEn: `Created ${createdOrder.code} via MADAR AI (${initialStatus}).`,
      orderId: createdOrder.id,
    }),
  ]);

  revalidatePath("/");
  revalidatePath("/orders");
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath("/admin/ai-orders");
  revalidatePath(`/admin/ai-orders/${draftId}`);
  redirect(`/admin/orders/${createdOrder.id}`);
}

export async function deleteAiDraftAction(formData: FormData): Promise<void> {
  const actor = await authorizeAction("canDelete");
  if (!actor) return;
  const draftId = String(formData.get("draftId") ?? "").trim();
  if (!draftId) return;

  const existing = await prisma.aiOrderDraft.findUnique({
    where: { id: draftId },
    select: { id: true, generatedOrderId: true },
  });
  if (!existing || existing.generatedOrderId) return;

  await prisma.aiOrderDraft.delete({ where: { id: draftId } });
  await logActivity({
    userId: actor.id,
    action: "AI_DRAFT_DELETED",
    entityType: "AiOrderDraft",
    entityId: draftId,
  });
  revalidatePath("/admin/ai-orders");
}
