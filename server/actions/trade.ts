"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma, type QuoteStatus, type TradeStage } from "@prisma/client";
import { z } from "zod";
import { authorizeAction } from "@/lib/auth";
import {
  minorToFixedString,
  parseMoneyToMinor,
  sumMoneyStrings,
} from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { SEVEN_PRODUCTION_STAGES } from "@/lib/trade-production";
import { generateNextOrderCode } from "@/server/services/admin.service";
import { createNotification, logActivity } from "@/server/services/audit.service";

export type TradeActionState = {
  ok: boolean;
  error?: string;
  success?: string;
  createdId?: string;
};

const optStr = (max = 500) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null));

const moneyStr = z
  .string()
  .trim()
  .default("0.00")
  .transform((v) => (v === "" ? "0.00" : v.replace(/,/g, "")))
  .refine(
    (v) => /^(?:0|[1-9]\d{0,15})(?:\.\d{1,2})?$/.test(v),
    "صيغة المبلغ غير صحيحة.",
  );

function parseOptDate(raw: string | null | undefined): Date | null {
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

async function generateCode(
  prefix: string,
  model: "inquiry" | "quote",
): Promise<string> {
  const year = new Date().getFullYear();
  const fullPrefix = `${prefix}-${year}-`;
  const existing =
    model === "inquiry"
      ? await prisma.tradeInquiry.findMany({
          where: { code: { startsWith: fullPrefix } },
          select: { code: true },
          take: 50,
        })
      : await prisma.tradeQuote.findMany({
          where: { quoteCode: { startsWith: fullPrefix } },
          select: { quoteCode: true },
          take: 50,
        });

  let maxNum = 0;
  for (const row of existing) {
    const code = "code" in row ? row.code : row.quoteCode;
    const n = parseInt(code.slice(fullPrefix.length), 10);
    if (Number.isFinite(n) && n > maxNum) maxNum = n;
  }
  return `${fullPrefix}${String(maxNum + 1).padStart(4, "0")}`;
}

const customerSchema = z.object({
  id: optStr(80),
  name: z.string().trim().min(2, "اسم العميل مطلوب").max(160),
  type: z.enum(["ECOMMERCE", "LOCAL_BRAND", "MANUFACTURER", "WHOLESALER", "RETAILER", "OTHER"]).default("OTHER"),
  status: z.enum(["ACTIVE", "PROSPECT", "VIP", "INACTIVE"]).default("ACTIVE"),
  contactName: optStr(120),
  contactPhone: optStr(40),
  contactEmail: optStr(120),
  city: optStr(100),
  salesNotes: optStr(1500),
});

export async function saveCustomerAction(
  _prev: TradeActionState,
  formData: FormData,
): Promise<TradeActionState> {
  const actor = await authorizeAction("canCreate");
  if (!actor) return { ok: false, error: "ليس لديك صلاحية إدارة العملاء." };

  const parsed = customerSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    type: formData.get("type") || "OTHER",
    status: formData.get("status") || "ACTIVE",
    contactName: formData.get("contactName") || undefined,
    contactPhone: formData.get("contactPhone") || undefined,
    contactEmail: formData.get("contactEmail") || undefined,
    city: formData.get("city") || undefined,
    salesNotes: formData.get("salesNotes") || undefined,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة." };
  }

  const d = parsed.data;
  if (d.id) {
    await prisma.customer.update({
      where: { id: d.id },
      data: {
        name: d.name,
        type: d.type,
        status: d.status,
        contactName: d.contactName,
        contactPhone: d.contactPhone,
        contactEmail: d.contactEmail,
        city: d.city,
        salesNotes: d.salesNotes,
      },
    });
    await logActivity({
      userId: actor.id,
      action: "CUSTOMER_UPDATED",
      entityType: "Customer",
      entityId: d.id,
      newValue: { name: d.name, status: d.status },
    });
  } else {
    const created = await prisma.customer.create({
      data: {
        name: d.name,
        type: d.type,
        status: d.status,
        contactName: d.contactName,
        contactPhone: d.contactPhone,
        contactEmail: d.contactEmail,
        city: d.city,
        salesNotes: d.salesNotes,
      },
      select: { id: true },
    });
    await logActivity({
      userId: actor.id,
      action: "CUSTOMER_CREATED",
      entityType: "Customer",
      entityId: created.id,
      newValue: { name: d.name, type: d.type },
    });
  }

  revalidatePath("/admin/trade");
  revalidatePath("/admin/trade/customers");
  revalidatePath("/admin/control-center");
  return { ok: true, success: "تم حفظ بيانات العميل بنجاح." };
}

const inquirySchema = z.object({
  customerId: z.string().trim().min(1, "يرجى اختيار العميل"),
  productName: z.string().trim().min(2, "اسم المنتج مطلوب").max(160),
  description: optStr(2000),
  quantity: z.coerce.number().int().min(1, "الكمية يجب أن تكون 1 على الأقل").max(10000000),
  technicalSpecs: optStr(2000),
  fabricType: optStr(160),
  colors: optStr(300),
  sizes: optStr(200),
  targetPrice: optStr(20),
  budget: optStr(20),
  deliveryLocation: z.string().trim().min(2, "مكان التسليم مطلوب").max(160),
  requestedDeliveryDate: optStr(25),
  packagingNotes: optStr(500),
  notes: optStr(1500),
});

export async function createTradeInquiryAction(
  _prev: TradeActionState,
  formData: FormData,
): Promise<TradeActionState> {
  const actor = await authorizeAction("canCreate");
  if (!actor) return { ok: false, error: "ليس لديك صلاحية تسجيل طلبات تجارية." };

  const parsed = inquirySchema.safeParse({
    customerId: formData.get("customerId"),
    productName: formData.get("productName"),
    description: formData.get("description") || undefined,
    quantity: formData.get("quantity"),
    technicalSpecs: formData.get("technicalSpecs") || undefined,
    fabricType: formData.get("fabricType") || undefined,
    colors: formData.get("colors") || undefined,
    sizes: formData.get("sizes") || undefined,
    targetPrice: formData.get("targetPrice") || undefined,
    budget: formData.get("budget") || undefined,
    deliveryLocation: formData.get("deliveryLocation"),
    requestedDeliveryDate: formData.get("requestedDeliveryDate") || undefined,
    packagingNotes: formData.get("packagingNotes") || undefined,
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "بيانات الطلب غير صالحة." };
  }

  const d = parsed.data;
  const code = await generateCode("INQ", "inquiry");
  const parseMoneyOpt = (v: string | null) => {
    if (!v) return null;
    const cleaned = v.replace(/,/g, "").trim();
    return /^(?:0|[1-9]\d{0,15})(?:\.\d{1,2})?$/.test(cleaned)
      ? new Prisma.Decimal(cleaned)
      : null;
  };

  const created = await prisma.tradeInquiry.create({
    data: {
      code,
      customerId: d.customerId,
      productName: d.productName,
      description: d.description,
      quantity: d.quantity,
      technicalSpecs: d.technicalSpecs,
      fabricType: d.fabricType,
      colors: d.colors,
      sizes: d.sizes,
      targetPrice: parseMoneyOpt(d.targetPrice),
      budget: parseMoneyOpt(d.budget),
      deliveryLocation: d.deliveryLocation,
      requestedDeliveryDate: parseOptDate(d.requestedDeliveryDate),
      packagingNotes: d.packagingNotes,
      notes: d.notes,
      stage: "NEW_REQUEST",
      createdById: actor.id,
    },
    select: { id: true, code: true },
  });

  await Promise.all([
    logActivity({
      userId: actor.id,
      action: "TRADE_INQUIRY_CREATED",
      entityType: "TradeInquiry",
      entityId: created.id,
      newValue: { code: created.code, productName: d.productName, quantity: d.quantity },
    }),
    createNotification({
      role: "TRADE_MANAGER",
      type: "NEW_ORDER",
      titleAr: `طلب تصنيع جديد: ${created.code}`,
      titleEn: `New inquiry: ${created.code}`,
      bodyAr: `${d.productName} — الكمية: ${d.quantity}`,
      bodyEn: `${d.productName} — Qty: ${d.quantity}`,
    }),
  ]);

  revalidatePath("/admin/trade");
  revalidatePath("/admin/trade/inquiries");
  revalidatePath("/admin/control-center");
  return { ok: true, success: `تم تسجيل الطلب ${created.code} بنجاح.`, createdId: created.id };
}

const quoteSchema = z.object({
  inquiryId: z.string().trim().min(1),
  materialsCost: moneyStr,
  manufacturingCost: moneyStr,
  finishingCost: moneyStr,
  packagingCost: moneyStr,
  shippingCost: moneyStr,
  operationalCost: moneyStr,
  profitMarginPct: z.coerce.number().min(0).max(500),
  validUntil: optStr(25),
  notes: optStr(1500),
});

export async function createTradeQuoteAction(
  _prev: TradeActionState,
  formData: FormData,
): Promise<TradeActionState> {
  const actor = await authorizeAction("canViewMoney");
  if (!actor) return { ok: false, error: "ليس لديك صلاحية إعداد عروض الأسعار." };

  const parsed = quoteSchema.safeParse({
    inquiryId: formData.get("inquiryId"),
    materialsCost: formData.get("materialsCost") ?? "0.00",
    manufacturingCost: formData.get("manufacturingCost") ?? "0.00",
    finishingCost: formData.get("finishingCost") ?? "0.00",
    packagingCost: formData.get("packagingCost") ?? "0.00",
    shippingCost: formData.get("shippingCost") ?? "0.00",
    operationalCost: formData.get("operationalCost") ?? "0.00",
    profitMarginPct: formData.get("profitMarginPct") ?? "20",
    validUntil: formData.get("validUntil") || undefined,
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "بيانات عرض السعر غير صالحة." };
  }

  const d = parsed.data;
  const inquiry = await prisma.tradeInquiry.findUnique({ where: { id: d.inquiryId } });
  if (!inquiry) return { ok: false, error: "الطلب غير موجود." };

  // Exact BigInt cost & margin math (all costs entered per order total)
  const totalCost = sumMoneyStrings([
    d.materialsCost,
    d.manufacturingCost,
    d.finishingCost,
    d.packagingCost,
    d.shippingCost,
    d.operationalCost,
  ]);
  const totalCostMinor = parseMoneyToMinor(totalCost);
  const marginBps = BigInt(Math.round(d.profitMarginPct * 100));
  const profitMinor = (totalCostMinor * marginBps) / BigInt(10000);
  const totalOrderMinor = totalCostMinor + profitMinor;
  const unitPriceMinor =
    inquiry.quantity > 0 ? totalOrderMinor / BigInt(inquiry.quantity) : BigInt(0);

  const quoteCode = await generateCode("QT", "quote");
  const quote = await prisma.$transaction(async (tx) => {
    const q = await tx.tradeQuote.create({
      data: {
        quoteCode,
        inquiryId: inquiry.id,
        materialsCost: new Prisma.Decimal(d.materialsCost),
        manufacturingCost: new Prisma.Decimal(d.manufacturingCost),
        finishingCost: new Prisma.Decimal(d.finishingCost),
        packagingCost: new Prisma.Decimal(d.packagingCost),
        shippingCost: new Prisma.Decimal(d.shippingCost),
        operationalCost: new Prisma.Decimal(d.operationalCost),
        totalCost: new Prisma.Decimal(totalCost),
        profitMarginPct: new Prisma.Decimal(d.profitMarginPct.toFixed(2)),
        finalUnitPrice: new Prisma.Decimal(minorToFixedString(unitPriceMinor)),
        totalOrderValue: new Prisma.Decimal(minorToFixedString(totalOrderMinor)),
        status: "DRAFT",
        validUntil: parseOptDate(d.validUntil),
        notes: d.notes,
        createdById: actor.id,
      },
      select: { id: true, quoteCode: true },
    });

    await tx.tradeInquiry.update({
      where: { id: inquiry.id },
      data: { stage: "QUOTING" },
    });
    return q;
  });

  await logActivity({
    userId: actor.id,
    action: "TRADE_QUOTE_CREATED",
    entityType: "TradeQuote",
    entityId: quote.id,
    newValue: { quoteCode: quote.quoteCode, totalOrderValue: minorToFixedString(totalOrderMinor) },
  });

  revalidatePath("/admin/trade");
  revalidatePath("/admin/trade/inquiries");
  revalidatePath("/admin/control-center");
  redirect(`/admin/trade/quotes/${quote.id}`);
}

export async function updateQuoteStatusAction(formData: FormData): Promise<void> {
  const actor = await authorizeAction("canEdit");
  if (!actor) return;
  const quoteId = String(formData.get("quoteId") ?? "").trim();
  const status = String(formData.get("status") ?? "").trim() as QuoteStatus;
  if (!quoteId || !["DRAFT", "SENT", "NEGOTIATING", "APPROVED", "REJECTED"].includes(status)) return;

  const quote = await prisma.tradeQuote.findUnique({
    where: { id: quoteId },
    select: { id: true, inquiryId: true, quoteCode: true },
  });
  if (!quote) return;

  const nextStage: TradeStage =
    status === "SENT" || status === "NEGOTIATING"
      ? "AWAITING_APPROVAL"
      : status === "APPROVED"
        ? "AWAITING_DEPOSIT"
        : "UNDER_REVIEW";

  await prisma.$transaction([
    prisma.tradeQuote.update({
      where: { id: quote.id },
      data: {
        status,
        ...(status === "APPROVED" ? { approvedAt: new Date() } : {}),
      },
    }),
    prisma.tradeInquiry.update({
      where: { id: quote.inquiryId },
      data: { stage: nextStage },
    }),
  ]);

  await logActivity({
    userId: actor.id,
    action: "TRADE_QUOTE_STATUS_CHANGED",
    entityType: "TradeQuote",
    entityId: quote.id,
    newValue: { quoteCode: quote.quoteCode, status },
  });

  revalidatePath(`/admin/trade/quotes/${quoteId}`);
  revalidatePath("/admin/trade/inquiries");
  revalidatePath("/admin/trade");
  revalidatePath("/admin/control-center");
}

/**
 * Atomic conversion from an APPROVED TradeQuote -> Unified MADAR Order.
 * Zero duplicated order entry: once confirmed in Trade, the SAME Order immediately
 * appears in MADAR Production ready for factory assignment!
 */
export async function convertQuoteToOrderAction(formData: FormData): Promise<void> {
  const actor = await authorizeAction("canApprove");
  if (!actor) return;
  const quoteId = String(formData.get("quoteId") ?? "").trim();
  if (!quoteId) return;

  const quote = await prisma.tradeQuote.findUnique({
    where: { id: quoteId },
    include: {
      inquiry: { include: { customer: true } },
    },
  });
  if (!quote || quote.inquiry.convertedOrderId) return;

  const inq = quote.inquiry;
  const code = await generateNextOrderCode();
  const unitMfgMinor =
    inq.quantity > 0
      ? parseMoneyToMinor(quote.manufacturingCost.toString()) / BigInt(inq.quantity)
      : BigInt(0);
  const nonMfgExp = sumMoneyStrings([
    quote.materialsCost.toString(),
    quote.finishingCost.toString(),
    quote.packagingCost.toString(),
    quote.shippingCost.toString(),
    quote.operationalCost.toString(),
  ]);
  const marginMinor =
    parseMoneyToMinor(quote.totalOrderValue.toString()) -
    parseMoneyToMinor(quote.totalCost.toString());

  const createdOrder = await prisma.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        code,
        titleAr: inq.productName,
        titleEn: inq.productName,
        descriptionAr: inq.description ?? inq.technicalSpecs ?? inq.productName,
        descriptionEn: inq.description ?? inq.technicalSpecs ?? inq.productName,
        customerId: inq.customerId,
        factoryName: "بانتظار إسناد مصنع",
        city: inq.deliveryLocation,
        status: "APPROVED",
        tradeStage: "CONFIRMED",
        fabricType: inq.fabricType,
        productColors: inq.colors,
        availableSizes: inq.sizes,
        manufacturingSpecs: inq.technicalSpecs,
        additionalNotes: [inq.packagingNotes, inq.notes].filter(Boolean).join("\n") || null,
        targetQuantity: inq.quantity,
        unitPrice: quote.finalUnitPrice,
        unitManufacturingCost: new Prisma.Decimal(minorToFixedString(unitMfgMinor)),
        totalBudget: quote.totalOrderValue,
        totalEstimatedCost: quote.totalCost,
        estimatedExpenses: new Prisma.Decimal(nonMfgExp),
        estimatedGrossMargin: new Prisma.Decimal(minorToFixedString(marginMinor)),
        fundedAmount: new Prisma.Decimal("0.00"),
        currency: "EGP",
        expectedEndDate: inq.requestedDeliveryDate,
        finalDeliveryDate: inq.requestedDeliveryDate,
        createdById: actor.id,
      },
      select: { id: true, code: true, titleAr: true },
    });

    await tx.orderStage.createMany({
      data: SEVEN_PRODUCTION_STAGES.map((st) => ({
        orderId: order.id,
        ...st,
        status: "PENDING",
      })),
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        fromStatus: null,
        toStatus: "APPROVED",
        changedById: actor.id,
        note: `Converted from Trade Quote ${quote.quoteCode} (${inq.code})`,
      },
    });

    await tx.tradeQuote.update({
      where: { id: quote.id },
      data: { status: "APPROVED", approvedAt: new Date() },
    });

    await tx.tradeInquiry.update({
      where: { id: inq.id },
      data: { stage: "CONFIRMED", convertedOrderId: order.id },
    });

    return order;
  });

  await Promise.all([
    logActivity({
      userId: actor.id,
      action: "QUOTE_CONVERTED_TO_ORDER",
      entityType: "Order",
      entityId: createdOrder.id,
      newValue: {
        orderCode: createdOrder.code,
        quoteCode: quote.quoteCode,
        inquiryCode: inq.code,
      },
    }),
    createNotification({
      role: "PRODUCTION_MANAGER",
      type: "ORDER_APPROVED",
      titleAr: `أوردر جاهز للتصنيع: ${createdOrder.code}`,
      titleEn: `Order ready for production: ${createdOrder.code}`,
      bodyAr: `تم اعتماد الأوردر ${createdOrder.titleAr} من MADAR Trade وإحالته لإسناد مصنع.`,
      bodyEn: `Order ${createdOrder.code} approved in Trade and ready for factory assignment.`,
      orderId: createdOrder.id,
    }),
  ]);

  revalidatePath("/");
  revalidatePath("/orders");
  revalidatePath("/admin");
  revalidatePath("/admin/trade");
  revalidatePath("/admin/trade/inquiries");
  revalidatePath(`/admin/trade/quotes/${quoteId}`);
  revalidatePath("/admin/production");
  revalidatePath("/admin/control-center");
  redirect(`/admin/orders/${createdOrder.id}`);
}

const ledgerSchema = z.object({
  orderId: z.string().trim().min(1),
  partyType: z.enum(["CUSTOMER_RECEIVABLE", "FACTORY_PAYABLE", "DEPOSIT"]),
  amount: moneyStr.refine((v) => parseMoneyToMinor(v) > BigInt(0), "المبلغ يجب أن يكون أكبر من صفر"),
  status: z.enum(["PENDING", "SETTLED"]).default("PENDING"),
  dueDate: optStr(25),
  reference: optStr(120),
  notes: optStr(500),
});

export async function recordLedgerEntryAction(
  _prev: TradeActionState,
  formData: FormData,
): Promise<TradeActionState> {
  const actor = await authorizeAction("canViewMoney");
  if (!actor) return { ok: false, error: "ليس لديك صلاحية تسجيل التسويات المالية." };

  const parsed = ledgerSchema.safeParse({
    orderId: formData.get("orderId"),
    partyType: formData.get("partyType"),
    amount: formData.get("amount"),
    status: formData.get("status") || "PENDING",
    dueDate: formData.get("dueDate") || undefined,
    reference: formData.get("reference") || undefined,
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة." };
  }

  const d = parsed.data;
  const direction = d.partyType === "FACTORY_PAYABLE" ? "OUT" : "IN";
  const created = await prisma.orderPaymentLedger.create({
    data: {
      orderId: d.orderId,
      partyType: d.partyType,
      direction,
      amount: new Prisma.Decimal(d.amount),
      status: d.status,
      dueDate: parseOptDate(d.dueDate),
      settledAt: d.status === "SETTLED" ? new Date() : null,
      reference: d.reference,
      notes: d.notes,
      recordedById: actor.id,
    },
    select: { id: true },
  });

  await logActivity({
    userId: actor.id,
    action: "LEDGER_ENTRY_CREATED",
    entityType: "OrderPaymentLedger",
    entityId: created.id,
    newValue: { orderId: d.orderId, partyType: d.partyType, amount: d.amount, status: d.status },
  });

  revalidatePath(`/admin/orders/${d.orderId}`);
  revalidatePath("/admin/control-center");
  revalidatePath("/admin/finance");
  return { ok: true, success: "تم تسجيل القيد المالي الداخلي بنجاح." };
}
