"use server";

import { revalidatePath } from "next/cache";
import { Prisma, type CollectiveBatchStatus } from "@prisma/client";
import { z } from "zod";
import { authorizeAction } from "@/lib/auth";
import { estimateProductManufacturingCost } from "@/lib/ecosystem/cost-calculator";
import { evaluateCompatibility } from "@/lib/ecosystem/matching-engine";
import { DEFAULT_PRODUCT_CATEGORIES } from "@/lib/ecosystem-labels";
import { prisma } from "@/lib/prisma";
import { createNotification, logActivity } from "@/server/services/audit.service";

export type EcoActionState = {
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

export async function seedDefaultCategoriesAction(): Promise<void> {
  const actor = await authorizeAction("canCreate");
  if (!actor) return;
  for (const cat of DEFAULT_PRODUCT_CATEGORIES) {
    await prisma.productCategory.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
  }
  revalidatePath("/admin/ecosystem/products");
}

const createProductSchema = z.object({
  code: z.string().trim().min(2).max(40),
  categoryId: z.string().trim().min(1),
  nameAr: z.string().trim().min(2).max(160),
  nameEn: z.string().trim().min(2).max(160),
  descriptionAr: optStr(1500),
  fitType: optStr(80),
  fabricType: optStr(120),
  fabricComposition: optStr(160),
  fabricWeightGsm: z.coerce.number().int().min(50).max(2000).optional(),
  minOrderQty: z.coerce.number().int().min(1).max(1000000).default(50),
  estimatedLeadDays: z.coerce.number().int().min(1).max(365).optional(),
  changeNote: optStr(400),
  fabricConsumptionPerUnit: optStr(20),
  fabricUnitPrice: optStr(20),
  cuttingCostPerUnit: optStr(20),
  sewingCostPerUnit: optStr(20),
  finishingCostPerUnit: optStr(20),
  packagingCostPerUnit: optStr(20),
  wasteAllowancePct: z.coerce.number().min(0).max(50).optional(),
});

export async function createStandardizedProductAction(
  _prev: EcoActionState,
  formData: FormData,
): Promise<EcoActionState> {
  const actor = await authorizeAction("canCreate");
  if (!actor) return { ok: false, error: "ليس لديك صلاحية إضافة منتجات للمكتبة." };

  const parsed = createProductSchema.safeParse({
    code: formData.get("code"),
    categoryId: formData.get("categoryId"),
    nameAr: formData.get("nameAr"),
    nameEn: formData.get("nameEn"),
    descriptionAr: formData.get("descriptionAr") || undefined,
    fitType: formData.get("fitType") || undefined,
    fabricType: formData.get("fabricType") || undefined,
    fabricComposition: formData.get("fabricComposition") || undefined,
    fabricWeightGsm: formData.get("fabricWeightGsm") || undefined,
    minOrderQty: formData.get("minOrderQty") || 50,
    estimatedLeadDays: formData.get("estimatedLeadDays") || undefined,
    changeNote: formData.get("changeNote") || undefined,
    fabricConsumptionPerUnit: formData.get("fabricConsumptionPerUnit") || undefined,
    fabricUnitPrice: formData.get("fabricUnitPrice") || undefined,
    cuttingCostPerUnit: formData.get("cuttingCostPerUnit") || undefined,
    sewingCostPerUnit: formData.get("sewingCostPerUnit") || undefined,
    finishingCostPerUnit: formData.get("finishingCostPerUnit") || undefined,
    packagingCostPerUnit: formData.get("packagingCostPerUnit") || undefined,
    wasteAllowancePct: formData.get("wasteAllowancePct") || undefined,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "بيانات المنتج غير صالحة." };
  }

  const d = parsed.data;
  const cost = estimateProductManufacturingCost({
    plannedQuantity: d.minOrderQty,
    fabricConsumptionPerUnit: d.fabricConsumptionPerUnit ?? undefined,
    fabricUnitPrice: d.fabricUnitPrice ?? undefined,
    cuttingCostPerUnit: d.cuttingCostPerUnit ?? undefined,
    sewingCostPerUnit: d.sewingCostPerUnit ?? undefined,
    finishingCostPerUnit: d.finishingCostPerUnit ?? undefined,
    packagingCostPerUnit: d.packagingCostPerUnit ?? undefined,
    wasteAllowancePct: d.wasteAllowancePct,
  });

  try {
    const product = await prisma.$transaction(async (tx) => {
      const p = await tx.standardizedProduct.create({
        data: {
          code: d.code.toUpperCase(),
          categoryId: d.categoryId,
          nameAr: d.nameAr,
          nameEn: d.nameEn,
          descriptionAr: d.descriptionAr,
          fitType: d.fitType,
          fabricType: d.fabricType,
          fabricComposition: d.fabricComposition,
          fabricWeightGsm: d.fabricWeightGsm ?? null,
          minOrderQty: d.minOrderQty,
          estimatedLeadDays: d.estimatedLeadDays ?? null,
          currentVersion: 1,
        },
        select: { id: true, code: true },
      });

      await tx.productSpecVersion.create({
        data: {
          productId: p.id,
          versionNumber: 1,
          changeNote: d.changeNote ?? "Initial specification v1",
          fabricSpecJson: JSON.stringify({
            fabricType: d.fabricType,
            composition: d.fabricComposition,
            gsm: d.fabricWeightGsm ?? null,
            fitType: d.fitType,
          }),
          costAssumptionsJson: JSON.stringify({
            plannedQuantity: d.minOrderQty,
            fabricConsumptionPerUnit: d.fabricConsumptionPerUnit,
            fabricUnitPrice: d.fabricUnitPrice,
            cuttingCostPerUnit: d.cuttingCostPerUnit,
            sewingCostPerUnit: d.sewingCostPerUnit,
            finishingCostPerUnit: d.finishingCostPerUnit,
            packagingCostPerUnit: d.packagingCostPerUnit,
            wasteAllowancePct: d.wasteAllowancePct ?? 0,
          }),
          estimatedUnitCost:
            Number(cost.estimatedUnitCost) > 0
              ? new Prisma.Decimal(cost.estimatedUnitCost)
              : null,
          authorId: actor.id,
        },
      });
      return p;
    });

    await logActivity({
      userId: actor.id,
      action: "PRODUCT_SPEC_CREATED",
      entityType: "StandardizedProduct",
      entityId: product.id,
      newValue: { code: product.code, version: 1, estimatedUnitCost: cost.estimatedUnitCost },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { ok: false, error: "كود المنتج موجود بالفعل." };
    }
    return { ok: false, error: "تعذر إنشاء المنتج في المكتبة." };
  }

  revalidatePath("/admin/ecosystem/products");
  revalidatePath("/admin/ecosystem");
  return { ok: true, success: "تمت إضافة المنتج القياسي بالإصدار v1 بنجاح." };
}

export async function addProductSpecVersionAction(formData: FormData): Promise<void> {
  const actor = await authorizeAction("canEdit");
  if (!actor) return;
  const productId = String(formData.get("productId") ?? "").trim();
  const changeNote = String(formData.get("changeNote") ?? "").trim() || "Specification update";
  const fabricType = String(formData.get("fabricType") ?? "").trim() || null;
  const gsmRaw = String(formData.get("fabricWeightGsm") ?? "").trim();
  const gsm = gsmRaw ? parseInt(gsmRaw, 10) : null;
  if (!productId) return;

  await prisma.$transaction(async (tx) => {
    const prod = await tx.standardizedProduct.findUnique({ where: { id: productId } });
    if (!prod) return;
    const nextVer = prod.currentVersion + 1;
    await tx.productSpecVersion.create({
      data: {
        productId: prod.id,
        versionNumber: nextVer,
        changeNote,
        fabricSpecJson: JSON.stringify({
          fabricType: fabricType ?? prod.fabricType,
          composition: prod.fabricComposition,
          gsm: gsm ?? prod.fabricWeightGsm,
        }),
        authorId: actor.id,
      },
    });
    await tx.standardizedProduct.update({
      where: { id: prod.id },
      data: {
        currentVersion: nextVer,
        ...(fabricType ? { fabricType } : {}),
        ...(gsm && Number.isFinite(gsm) ? { fabricWeightGsm: gsm } : {}),
      },
    });
  });

  revalidatePath("/admin/ecosystem/products");
}

// --- SYSTEM A: Collective Production ---

const collectiveReqSchema = z.object({
  customerId: optStr(80),
  productId: optStr(80),
  productCategory: z.string().trim().min(2).max(120),
  productModel: z.string().trim().min(2).max(160),
  quantity: z.coerce.number().int().min(1).max(1000000),
  fabricType: optStr(120),
  fabricComposition: optStr(160),
  fabricWeightGsm: z.coerce.number().int().min(50).max(2000).optional(),
  colors: optStr(200),
  sizes: optStr(200),
  targetUnitCost: optStr(20),
  requiredDeliveryDate: optStr(25),
  acceptsCollective: z.enum(["true", "false"]).optional().default("true"),
  allowsSubstitutions: z.enum(["true", "false"]).optional().default("false"),
  notes: optStr(1000),
});

export async function createCollectiveRequestAction(
  _prev: EcoActionState,
  formData: FormData,
): Promise<EcoActionState> {
  const actor = await authorizeAction("canCreate");
  if (!actor) return { ok: false, error: "ليس لديك صلاحية إضافة طلبات تجميع." };

  const parsed = collectiveReqSchema.safeParse({
    customerId: formData.get("customerId") || undefined,
    productId: formData.get("productId") || undefined,
    productCategory: formData.get("productCategory"),
    productModel: formData.get("productModel"),
    quantity: formData.get("quantity"),
    fabricType: formData.get("fabricType") || undefined,
    fabricComposition: formData.get("fabricComposition") || undefined,
    fabricWeightGsm: formData.get("fabricWeightGsm") || undefined,
    colors: formData.get("colors") || undefined,
    sizes: formData.get("sizes") || undefined,
    targetUnitCost: formData.get("targetUnitCost") || undefined,
    requiredDeliveryDate: formData.get("requiredDeliveryDate") || undefined,
    acceptsCollective: formData.get("acceptsCollective") === "on" ? "true" : "false",
    allowsSubstitutions: formData.get("allowsSubstitutions") === "on" ? "true" : "false",
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "بيانات الطلب غير صالحة." };
  }

  const d = parsed.data;
  const code = `CR-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}`;
  const costClean = d.targetUnitCost?.replace(/,/g, "").trim();
  const costDec =
    costClean && /^(?:0|[1-9]\d{0,15})(?:\.\d{1,2})?$/.test(costClean)
      ? new Prisma.Decimal(costClean)
      : null;
  const due =
    d.requiredDeliveryDate && !Number.isNaN(Date.parse(d.requiredDeliveryDate))
      ? new Date(d.requiredDeliveryDate)
      : null;

  await prisma.collectiveRequest.create({
    data: {
      code,
      customerId: d.customerId,
      productId: d.productId,
      productCategory: d.productCategory,
      productModel: d.productModel,
      quantity: d.quantity,
      fabricType: d.fabricType,
      fabricComposition: d.fabricComposition,
      fabricWeightGsm: d.fabricWeightGsm ?? null,
      colors: d.colors,
      sizes: d.sizes,
      targetUnitCost: costDec,
      requiredDeliveryDate: due,
      acceptsCollective: d.acceptsCollective === "true",
      allowsSubstitutions: d.allowsSubstitutions === "true",
      notes: d.notes,
      status: "OPEN",
    },
  });

  revalidatePath("/admin/ecosystem/collective");
  revalidatePath("/admin/ecosystem");
  return { ok: true, success: `تم تسجيل طلب الإنتاج التعاوني ${code}.` };
}

export async function proposeCollectiveBatchAction(
  _prev: EcoActionState,
  formData: FormData,
): Promise<EcoActionState> {
  const actor = await authorizeAction("canApprove");
  if (!actor) return { ok: false, error: "ليس لديك صلاحية اقتراح دفعات تجميع." };

  const name = String(formData.get("name") ?? "").trim();
  const minViableQty = parseInt(String(formData.get("minViableQty") ?? "100"), 10);
  const maxCapacityQty = parseInt(String(formData.get("maxCapacityQty") ?? "5000"), 10);
  const requestIds = formData.getAll("requestIds").map(String).filter(Boolean);

  if (!name || requestIds.length < 2) {
    return { ok: false, error: "يرجى إدخال اسم الدفعة واختيار طلبين على الأقل للتجميع." };
  }

  const requests = await prisma.collectiveRequest.findMany({
    where: { id: { in: requestIds }, acceptsCollective: true },
  });
  if (requests.length < 2) {
    return { ok: false, error: "يجب أن يوافق طلبان على الأقل على الإنتاج التعاوني." };
  }

  const anchor = requests[0]!;
  const scored = requests.map((r) => ({
    req: r,
    match: r.id === anchor.id
      ? { score: 100, level: "EXACT" as const }
      : evaluateCompatibility(anchor, r),
  }));

  const incompatible = scored.find((s) => s.match.level === "INCOMPATIBLE");
  if (incompatible) {
    return {
      ok: false,
      error: `الطلب ${incompatible.req.code} غير متوافق (درجة التطابق ${incompatible.match.score}/100). لا يُسمح بالدمج التلقائي.`,
    };
  }

  const totalQty = requests.reduce((s, r) => s + r.quantity, 0);
  const batchCode = `CB-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}`;

  await prisma.$transaction(async (tx) => {
    const batch = await tx.collectiveBatch.create({
      data: {
        batchCode,
        name,
        productCategory: anchor.productCategory,
        specSummary: `${anchor.productModel} · ${anchor.fabricType ?? ""} ${anchor.fabricWeightGsm ? `${anchor.fabricWeightGsm}GSM` : ""}`.trim(),
        status: "PROPOSED",
        minViableQty: Number.isFinite(minViableQty) && minViableQty > 0 ? minViableQty : 100,
        targetQty: totalQty,
        maxCapacityQty: Number.isFinite(maxCapacityQty) && maxCapacityQty >= totalQty ? maxCapacityQty : totalQty,
        totalRequestedQty: totalQty,
      },
      select: { id: true },
    });

    await tx.collectiveBatchParticipant.createMany({
      data: scored.map((s) => ({
        batchId: batch.id,
        requestId: s.req.id,
        agreedQuantity: s.req.quantity,
        // Isolated individual target price (never exposed across customers!)
        confidentialUnitPrice: s.req.targetUnitCost,
        compatibilityScore: s.match.score,
        compatibilityLevel: s.match.level,
        status: "PROPOSED",
      })),
    });

    await tx.collectiveRequest.updateMany({
      where: { id: { in: requests.map((r) => r.id) } },
      data: { status: "IN_BATCH_PROPOSAL" },
    });
  });

  await Promise.all([
    logActivity({
      userId: actor.id,
      action: "COLLECTIVE_BATCH_PROPOSED",
      entityType: "CollectiveBatch",
      entityId: batchCode,
      newValue: { totalQty, participants: requests.length },
    }),
    createNotification({
      role: "PRODUCTION_MANAGER",
      type: "NEW_ORDER",
      titleAr: `دفعة إنتاج تعاوني جديدة: ${batchCode}`,
      titleEn: `New collective batch: ${batchCode}`,
      bodyAr: `${name} — إجمالي الكمية ${totalQty} قطعة (${requests.length} عملاء مستقلين).`,
      bodyEn: `${name} — Total ${totalQty} units (${requests.length} separate customers).`,
    }),
  ]);

  revalidatePath("/admin/ecosystem/collective");
  revalidatePath("/admin/ecosystem");
  return { ok: true, success: `تم اقتراح الدفعة ${batchCode} بنجاح مع عزل كامل للالتزامات المالية لكل عميل.` };
}

export async function updateBatchStatusAction(formData: FormData): Promise<void> {
  const actor = await authorizeAction("canApprove");
  if (!actor) return;
  const batchId = String(formData.get("batchId") ?? "").trim();
  const status = String(formData.get("status") ?? "").trim() as CollectiveBatchStatus;
  if (!batchId || !status) return;
  await prisma.collectiveBatch.update({ where: { id: batchId }, data: { status } });
  revalidatePath("/admin/ecosystem/collective");
  revalidatePath("/admin/ecosystem");
}
