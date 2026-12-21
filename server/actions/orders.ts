"use server";

import { revalidatePath } from "next/cache";
import { OrderStatus, ParticipationStatus, Prisma } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { decimalLikeToString, multiplyMoneyByQuantity } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { createParticipationSchema } from "@/lib/validation";

export type FormActionState = {
  ok: boolean;
  error?: string;
  success?: string;
};

export async function createParticipationAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "يرجى تسجيل الدخول أولاً" };
  }

  const parsed = createParticipationSchema.safeParse({
    orderId: formData.get("orderId"),
    quantity: formData.get("quantity"),
    notes: formData.get("notes"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة",
    };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: parsed.data.orderId },
        select: { id: true, status: true, unitPrice: true, currency: true },
      });

      if (!order) {
        throw new Error("ORDER_NOT_FOUND");
      }

      if (order.status !== OrderStatus.OPEN) {
        throw new Error("ORDER_NOT_OPEN");
      }

      const amount = multiplyMoneyByQuantity(
        decimalLikeToString(order.unitPrice),
        parsed.data.quantity,
      );

      await tx.orderParticipation.create({
        data: {
          orderId: order.id,
          userId: user.id,
          quantity: parsed.data.quantity,
          amount: new Prisma.Decimal(amount),
          currency: order.currency,
          status: ParticipationStatus.PENDING,
          notes: parsed.data.notes,
        },
      });
    });

    revalidatePath(`/orders/${parsed.data.orderId}`);
    revalidatePath("/dashboard");
    revalidatePath("/admin");
    return {
      ok: true,
      success: "تم تسجيل طلب المشاركة بنجاح وبانتظار مراجعة الإدارة.",
    };
  } catch (err) {
    if (err instanceof Error && err.message === "ORDER_NOT_FOUND") {
      return { ok: false, error: "الأوردر غير موجود" };
    }
    if (err instanceof Error && err.message === "ORDER_NOT_OPEN") {
      return { ok: false, error: "هذا الأوردر غير مفتوح للمشاركة حالياً" };
    }
    return { ok: false, error: "تعذر حفظ طلب المشاركة حالياً" };
  }
}
