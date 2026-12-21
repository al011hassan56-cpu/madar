"use server";

import { revalidatePath } from "next/cache";
import { AttendanceStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  cancelAttendanceRequestSchema,
  createAttendanceRequestSchema,
} from "@/lib/validation";
import type { FormActionState } from "@/server/actions/orders";

export async function createAttendanceRequestAction(
  _prev: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "يرجى تسجيل الدخول لإرسال طلب الحضور" };
  }

  const parsed = createAttendanceRequestSchema.safeParse({
    orderId: formData.get("orderId"),
    requestedDate: formData.get("requestedDate"),
    attendeesCount: formData.get("attendeesCount"),
    purpose: formData.get("purpose"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة",
    };
  }

  try {
    const order = await prisma.order.findUnique({
      where: { id: parsed.data.orderId },
      select: { id: true },
    });

    if (!order) {
      return { ok: false, error: "الأوردر غير موجود" };
    }

    await prisma.attendanceRequest.create({
      data: {
        orderId: order.id,
        userId: user.id,
        requestedDate: new Date(parsed.data.requestedDate),
        attendeesCount: parsed.data.attendeesCount,
        purpose: parsed.data.purpose,
        status: AttendanceStatus.PENDING,
      },
    });

    revalidatePath(`/orders/${order.id}`);
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/attendance");
    revalidatePath("/admin");
    revalidatePath(`/admin/orders/${order.id}`);

    return {
      ok: true,
      success: "تم إرسال طلب الحضور بنجاح. يمكنك متابعته من صفحة طلبات الحضور.",
    };
  } catch {
    return { ok: false, error: "تعذر إرسال طلب الحضور حالياً" };
  }
}

export async function cancelAttendanceRequestAction(
  formData: FormData,
): Promise<void> {
  const user = await getCurrentUser();
  if (!user) {
    return;
  }

  const parsed = cancelAttendanceRequestSchema.safeParse({
    requestId: formData.get("requestId"),
  });

  if (!parsed.success) {
    return;
  }

  try {
    const updated = await prisma.attendanceRequest.updateMany({
      where: {
        id: parsed.data.requestId,
        userId: user.id,
        status: AttendanceStatus.PENDING,
      },
      data: {
        status: AttendanceStatus.CANCELLED,
      },
    });

    if (updated.count > 0) {
      revalidatePath("/dashboard");
      revalidatePath("/dashboard/attendance");
      revalidatePath("/admin");
    }
  } catch {
    // Ignore transient failure; page re-renders actual DB status.
  }
}
