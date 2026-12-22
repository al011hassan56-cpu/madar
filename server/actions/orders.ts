"use server";

import { revalidatePath } from "next/cache";
import { OrderStatus, ParticipationStatus, Prisma } from "@prisma/client";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import {
  decimalLikeToString,
  formatMoneyEgp,
  multiplyMoneyByQuantity,
} from "@/lib/money";
import { prisma } from "@/lib/prisma";
import {
  buildParticipationWhatsAppMessage,
  buildParticipationWhatsAppUrl,
} from "@/lib/whatsapp";
import { createNotification, logActivity } from "@/server/services/audit.service";

export type ParticipationReceipt = {
  id: string;
  requestCode: string;
  orderId: string;
  orderCode: string;
  productName: string;
  quantity: number;
  unitPrice: string;
  unitPriceFormatted: string;
  totalAmount: string;
  totalAmountFormatted: string;
  status: ParticipationStatus;
  whatsappUrl: string;
  whatsappMessage: string;
  createdAt: string;
};

export type FormActionState = {
  ok: boolean;
  error?: string;
  success?: string;
  receipt?: ParticipationReceipt;
};

const CLOSED_ORDER_STATUSES = new Set<OrderStatus>([
  OrderStatus.CANCELLED,
  OrderStatus.COMPLETED,
  OrderStatus.DELIVERED,
  OrderStatus.ON_HOLD,
]);

const participationSubmitSchema = z.object({
  orderId: z.string().trim().min(1, "معرّف الأوردر مفقود"),
  quantity: z.coerce
    .number()
    .int("عدد القطع يجب أن يكون رقماً صحيحاً")
    .min(1, "عدد القطع يجب أن يكون 1 على الأقل")
    .max(10000000, "الكمية المطلوبة كبيرة جداً"),
  notes: z
    .string()
    .trim()
    .max(500, "الملاحظات يجب أن لا تتجاوز 500 حرف")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  idempotencyKey: z
    .string()
    .trim()
    .min(8)
    .max(128)
    .optional()
    .transform((val) => (val && val.length >= 8 ? val : undefined)),
});

function buildReceipt(input: {
  id: string;
  requestCode: string;
  orderId: string;
  orderCode: string;
  productName: string;
  quantity: number;
  unitPrice: string;
  totalAmount: string;
  status: ParticipationStatus;
  createdAt: Date;
}): ParticipationReceipt {
  const unitPriceFormatted = formatMoneyEgp(input.unitPrice, "ar");
  const totalAmountFormatted = formatMoneyEgp(input.totalAmount, "ar");
  const waPayload = {
    requestCode: input.requestCode,
    orderCode: input.orderCode,
    productName: input.productName,
    quantity: input.quantity,
    unitPriceFormatted,
    totalAmountFormatted,
  };

  return {
    id: input.id,
    requestCode: input.requestCode,
    orderId: input.orderId,
    orderCode: input.orderCode,
    productName: input.productName,
    quantity: input.quantity,
    unitPrice: input.unitPrice,
    unitPriceFormatted,
    totalAmount: input.totalAmount,
    totalAmountFormatted,
    status: input.status,
    whatsappUrl: buildParticipationWhatsAppUrl(waPayload),
    whatsappMessage: buildParticipationWhatsAppMessage(waPayload),
    createdAt: input.createdAt.toISOString(),
  };
}

async function generateRequestCode(
  tx: Prisma.TransactionClient,
): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `REQ-${year}-`;
  const existing = await tx.orderParticipation.findMany({
    where: { requestCode: { startsWith: prefix } },
    select: { requestCode: true },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  let maxNum = 0;
  for (const row of existing) {
    if (!row.requestCode) continue;
    const n = parseInt(row.requestCode.slice(prefix.length), 10);
    if (Number.isFinite(n) && n > maxNum) maxNum = n;
  }
  return `${prefix}${String(maxNum + 1).padStart(4, "0")}`;
}

export async function createParticipationAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "يرجى تسجيل الدخول أولاً لإرسال طلب المشاركة." };
  }

  const parsed = participationSubmitSchema.safeParse({
    orderId: formData.get("orderId"),
    quantity: formData.get("quantity"),
    notes: formData.get("notes"),
    idempotencyKey: formData.get("idempotencyKey") || undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "بيانات الطلب غير صالحة.",
    };
  }

  const { orderId, quantity, notes, idempotencyKey } = parsed.data;

  try {
    if (idempotencyKey) {
      const existing = await prisma.orderParticipation.findUnique({
        where: { idempotencyKey },
        include: {
          order: { select: { code: true, titleAr: true, unitPrice: true } },
        },
      });
      if (existing && existing.userId === user.id) {
        return {
          ok: true,
          success: "تم تسجيل طلبك بنجاح.",
          receipt: buildReceipt({
            id: existing.id,
            requestCode: existing.requestCode ?? existing.id.slice(0, 10).toUpperCase(),
            orderId: existing.orderId,
            orderCode: existing.order.code,
            productName: existing.order.titleAr,
            quantity: existing.quantity,
            unitPrice: decimalLikeToString(
              existing.unitPrice.toString() !== "0" ? existing.unitPrice : existing.order.unitPrice,
            ),
            totalAmount: decimalLikeToString(existing.amount),
            status: existing.status,
            createdAt: existing.createdAt,
          }),
        };
      }
    }

    const created = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        select: {
          id: true,
          code: true,
          titleAr: true,
          status: true,
          targetQuantity: true,
          minimumQuantity: true,
          unitPrice: true,
          currency: true,
          isArchived: true,
        },
      });

      if (!order || order.isArchived) {
        throw new Error("ORDER_NOT_FOUND");
      }

      if (CLOSED_ORDER_STATUSES.has(order.status)) {
        throw new Error("ORDER_CLOSED");
      }

      const reservedAgg = await tx.orderParticipation.aggregate({
        where: {
          orderId: order.id,
          status: { in: [ParticipationStatus.PENDING, ParticipationStatus.APPROVED] },
        },
        _sum: { quantity: true },
      });
      const reservedQty = reservedAgg._sum.quantity ?? 0;
      const availableQty = Math.max(0, order.targetQuantity - reservedQty);

      if (availableQty <= 0) {
        throw new Error("NO_AVAILABLE_QTY");
      }
      if (quantity > availableQty) {
        throw new Error(`EXCEEDS_AVAILABLE:${availableQty}`);
      }
      if (order.minimumQuantity && order.minimumQuantity > 0 && quantity < order.minimumQuantity && availableQty >= order.minimumQuantity) {
        throw new Error(`BELOW_MINIMUM:${order.minimumQuantity}`);
      }

      const unitPriceStr = decimalLikeToString(order.unitPrice);
      const totalAmountStr = multiplyMoneyByQuantity(unitPriceStr, quantity);
      const requestCode = await generateRequestCode(tx);

      const record = await tx.orderParticipation.create({
        data: {
          requestCode,
          idempotencyKey: idempotencyKey ?? null,
          orderId: order.id,
          userId: user.id,
          quantity,
          unitPrice: new Prisma.Decimal(unitPriceStr),
          amount: new Prisma.Decimal(totalAmountStr),
          currency: order.currency,
          status: ParticipationStatus.PENDING,
          notes: notes ?? null,
          whatsappStatus: "PENDING_CONTACT",
        },
      });

      return { record, order, unitPriceStr, totalAmountStr, requestCode };
    });

    await logActivity({
      userId: user.id,
      action: "CREATE_PARTICIPATION",
      entityType: "OrderParticipation",
      entityId: created.record.id,
      newValue: {
        requestCode: created.requestCode,
        orderCode: created.order.code,
        quantity,
        amount: created.totalAmountStr,
      },
    });

    await createNotification({
      role: "OPERATIONS_MANAGER",
      type: "NEW_ORDER",
      titleAr: `طلب مشاركة جديد: ${created.requestCode}`,
      titleEn: `New participation request: ${created.requestCode}`,
      bodyAr: `${user.name} طلب ${quantity} قطعة من ${created.order.code} بإجمالي ${formatMoneyEgp(created.totalAmountStr, "ar")}.`,
      bodyEn: `${user.name} requested ${quantity} units on ${created.order.code} (${formatMoneyEgp(created.totalAmountStr, "en")}).`,
      orderId: created.order.id,
    });

    revalidatePath("/");
    revalidatePath(`/orders/${orderId}`);
    revalidatePath("/orders");
    revalidatePath("/dashboard");
    revalidatePath("/admin");
    revalidatePath("/admin/participations");
    revalidatePath(`/admin/orders/${orderId}`);

    return {
      ok: true,
      success: "تم تسجيل طلبك بنجاح.",
      receipt: buildReceipt({
        id: created.record.id,
        requestCode: created.requestCode,
        orderId: created.order.id,
        orderCode: created.order.code,
        productName: created.order.titleAr,
        quantity,
        unitPrice: created.unitPriceStr,
        totalAmount: created.totalAmountStr,
        status: created.record.status,
        createdAt: created.record.createdAt,
      }),
    };
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === "ORDER_NOT_FOUND") {
        return { ok: false, error: "الأوردر غير موجود أو تم أرشفته." };
      }
      if (err.message === "ORDER_CLOSED") {
        return { ok: false, error: "عذراً، هذا الأوردر مغلق ولا يقبل طلبات مشاركة حالياً." };
      }
      if (err.message === "NO_AVAILABLE_QTY") {
        return { ok: false, error: "اكتملت الكمية المتاحة لهذا الأوردر." };
      }
      if (err.message.startsWith("EXCEEDS_AVAILABLE:")) {
        const avail = err.message.split(":")[1] ?? "0";
        return {
          ok: false,
          error: `الكمية المطلوبة تتجاوز الكمية المتاحة حالياً (${avail} قطعة).`,
        };
      }
      if (err.message.startsWith("BELOW_MINIMUM:")) {
        const minQ = err.message.split(":")[1] ?? "1";
        return {
          ok: false,
          error: `الحد الأدنى للمشاركة في هذا الأوردر هو ${minQ} قطعة.`,
        };
      }
    }
    return {
      ok: false,
      error: "تعذر حفظ طلب المشاركة حالياً. حاول مرة أخرى.",
    };
  }
}

export async function markParticipationWhatsappRedirectAction(
  participationId: string,
): Promise<void> {
  const user = await getCurrentUser();
  if (!user || !participationId) return;

  try {
    await prisma.orderParticipation.updateMany({
      where: {
        id: participationId,
        userId: user.id,
        whatsappRedirectedAt: null,
      },
      data: {
        whatsappStatus: "REDIRECTED",
        whatsappRedirectedAt: new Date(),
      },
    });
    revalidatePath("/admin/participations");
  } catch {
    // Non-blocking tracking update.
  }
}
