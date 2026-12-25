"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getRequestIp } from "@/lib/security/rate-limit";
import { createNotification, logActivity } from "@/server/services/audit.service";

export type PublicRequestState = {
  ok: boolean;
  error?: string;
  requestCode?: string;
};

const publicInquirySchema = z.object({
  customerName: z.string().trim().min(2, "يرجى إدخال اسمك أو اسم البراند").max(160),
  customerPhone: z.string().trim().min(7, "يرجى إدخال رقم هاتف صحيح").max(40),
  customerEmail: z
    .string()
    .trim()
    .email("صيغة البريد الإلكتروني غير صحيحة")
    .optional()
    .or(z.literal("")),
  customerType: z
    .enum(["ECOMMERCE", "LOCAL_BRAND", "MANUFACTURER", "WHOLESALER", "RETAILER", "OTHER"])
    .default("LOCAL_BRAND"),
  productName: z.string().trim().min(2, "يرجى إدخال اسم المنتج").max(160),
  quantity: z.coerce.number().int().min(10, "الحد الأدنى للكمية هو 10 قطع").max(10000000),
  fabricType: z.string().trim().max(160).optional(),
  colors: z.string().trim().max(300).optional(),
  sizes: z.string().trim().max(200).optional(),
  targetPrice: z.string().trim().max(20).optional(),
  deliveryLocation: z.string().trim().min(2, "يرجى تحديد المدينة أو مكان التسليم").max(160),
  requestedDeliveryDate: z.string().trim().optional(),
  technicalSpecs: z.string().trim().max(2000).optional(),
  packagingNotes: z.string().trim().max(500).optional(),
});

async function generateInquiryCode(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `INQ-${year}-`;
  const existing = await prisma.tradeInquiry.findMany({
    where: { code: { startsWith: prefix } },
    select: { code: true },
    take: 50,
  });
  let maxNum = 0;
  for (const row of existing) {
    const n = parseInt(row.code.slice(prefix.length), 10);
    if (Number.isFinite(n) && n > maxNum) maxNum = n;
  }
  return `${prefix}${String(maxNum + 1).padStart(4, "0")}`;
}

export async function submitPublicManufacturingRequestAction(
  _prev: PublicRequestState,
  formData: FormData,
): Promise<PublicRequestState> {
  const ip = await getRequestIp();
  const rl = checkRateLimit(`public-inquiry:${ip}`, 5, 15 * 60 * 1000);
  if (!rl.allowed) {
    return {
      ok: false,
      error: "تم إرسال عدة طلبات خلال وقت قصير. يرجى الانتظار قليلاً قبل إعادة المحاولة.",
    };
  }

  const user = await getCurrentUser();
  const parsed = publicInquirySchema.safeParse({
    customerName: formData.get("customerName"),
    customerPhone: formData.get("customerPhone"),
    customerEmail: formData.get("customerEmail") || "",
    customerType: formData.get("customerType") || "LOCAL_BRAND",
    productName: formData.get("productName"),
    quantity: formData.get("quantity"),
    fabricType: formData.get("fabricType") || undefined,
    colors: formData.get("colors") || undefined,
    sizes: formData.get("sizes") || undefined,
    targetPrice: formData.get("targetPrice") || undefined,
    deliveryLocation: formData.get("deliveryLocation"),
    requestedDeliveryDate: formData.get("requestedDeliveryDate") || undefined,
    technicalSpecs: formData.get("technicalSpecs") || undefined,
    packagingNotes: formData.get("packagingNotes") || undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "يرجى مراجعة البيانات المدخلة.",
    };
  }

  const d = parsed.data;
  const priceClean = d.targetPrice?.replace(/,/g, "").trim();
  const targetPriceDec =
    priceClean && /^(?:0|[1-9]\d{0,15})(?:\.\d{1,2})?$/.test(priceClean)
      ? new Prisma.Decimal(priceClean)
      : null;
  const deliveryDate =
    d.requestedDeliveryDate && !Number.isNaN(Date.parse(d.requestedDeliveryDate))
      ? new Date(d.requestedDeliveryDate)
      : null;

  try {
    const code = await generateInquiryCode();
    const created = await prisma.$transaction(async (tx) => {
      let customer = await tx.customer.findFirst({
        where: { contactPhone: d.customerPhone },
        select: { id: true },
      });
      if (!customer) {
        customer = await tx.customer.create({
          data: {
            name: d.customerName,
            type: d.customerType,
            status: "PROSPECT",
            contactName: d.customerName,
            contactPhone: d.customerPhone,
            contactEmail: d.customerEmail || user?.email || null,
            city: d.deliveryLocation,
          },
          select: { id: true },
        });
      }

      return tx.tradeInquiry.create({
        data: {
          code,
          customerId: customer.id,
          productName: d.productName,
          quantity: d.quantity,
          fabricType: d.fabricType || null,
          colors: d.colors || null,
          sizes: d.sizes || null,
          targetPrice: targetPriceDec,
          deliveryLocation: d.deliveryLocation,
          requestedDeliveryDate: deliveryDate,
          technicalSpecs: d.technicalSpecs || null,
          packagingNotes: d.packagingNotes || null,
          stage: "NEW_REQUEST",
          createdById: user?.id ?? null,
        },
        select: { id: true, code: true },
      });
    });

    await Promise.all([
      logActivity({
        userId: user?.id ?? null,
        action: "PUBLIC_INQUIRY_SUBMITTED",
        entityType: "TradeInquiry",
        entityId: created.id,
        newValue: { code: created.code, productName: d.productName, quantity: d.quantity },
      }),
      createNotification({
        role: "TRADE_MANAGER",
        type: "NEW_ORDER",
        titleAr: `طلب تصنيع جديد من الموقع: ${created.code}`,
        titleEn: `New website inquiry: ${created.code}`,
        bodyAr: `${d.customerName} — ${d.productName} (${d.quantity} قطعة)`,
        bodyEn: `${d.customerName} — ${d.productName} (${d.quantity} pcs)`,
      }),
    ]);

    revalidatePath("/admin/trade");
    revalidatePath("/admin/trade/inquiries");
    revalidatePath("/admin/control-center");
    return { ok: true, requestCode: created.code };
  } catch {
    return {
      ok: false,
      error: "تعذر إرسال الطلب حالياً. يرجى المحاولة مرة أخرى.",
    };
  }
}
