"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authorizeAction } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createNotification, logActivity } from "@/server/services/audit.service";
import { recalculateOrderFundedAmount } from "@/server/services/order.service";

const adminDecisionSchema = z.object({
  participationId: z.string().trim().min(1),
  status: z.enum(["APPROVED", "REJECTED", "CANCELLED"]),
  decisionReason: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
});

const whatsappFollowupSchema = z.object({
  participationId: z.string().trim().min(1),
  whatsappStatus: z.enum([
    "PENDING_CONTACT",
    "REDIRECTED",
    "CONTACTED",
    "FOLLOW_UP",
    "CLOSED",
  ]),
  contactNotes: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
});

export async function adminReviewParticipationAction(
  formData: FormData,
): Promise<void> {
  const actor = await authorizeAction("canApprove");
  if (!actor) return;

  const parsed = adminDecisionSchema.safeParse({
    participationId: formData.get("participationId"),
    status: formData.get("status"),
    decisionReason: formData.get("decisionReason"),
  });
  if (!parsed.success) return;

  const { participationId, status, decisionReason } = parsed.data;

  const existing = await prisma.orderParticipation.findUnique({
    where: { id: participationId },
    select: {
      id: true,
      orderId: true,
      userId: true,
      requestCode: true,
      status: true,
    },
  });
  if (!existing) return;

  await prisma.$transaction(async (tx) => {
    await tx.orderParticipation.update({
      where: { id: participationId },
      data: {
        status,
        decisionReason: decisionReason ?? null,
        reviewedById: actor.id,
        reviewedAt: new Date(),
      },
    });
    await recalculateOrderFundedAmount(tx, existing.orderId);
  });

  await logActivity({
    userId: actor.id,
    action: `PARTICIPATION_${status}`,
    entityType: "OrderParticipation",
    entityId: participationId,
    previousValue: { status: existing.status },
    newValue: { status, decisionReason: decisionReason ?? null },
  });

  await createNotification({
    userId: existing.userId,
    type: status === "APPROVED" ? "ORDER_APPROVED" : "STATUS_CHANGED",
    titleAr: `تحديث طلب المشاركة ${existing.requestCode ?? ""}`,
    titleEn: `Participation updated ${existing.requestCode ?? ""}`,
    bodyAr: decisionReason ?? `تم تغيير حالة طلبك إلى ${status}.`,
    bodyEn: decisionReason ?? `Your request status changed to ${status}.`,
    orderId: existing.orderId,
  });

  revalidatePath("/");
  revalidatePath("/admin/participations");
  revalidatePath(`/admin/orders/${existing.orderId}`);
  revalidatePath(`/orders/${existing.orderId}`);
  revalidatePath("/orders");
  revalidatePath("/dashboard");
}

export async function adminUpdateWhatsappFollowupAction(
  formData: FormData,
): Promise<void> {
  const actor = await authorizeAction("canEdit");
  if (!actor) return;

  const parsed = whatsappFollowupSchema.safeParse({
    participationId: formData.get("participationId"),
    whatsappStatus: formData.get("whatsappStatus"),
    contactNotes: formData.get("contactNotes"),
  });
  if (!parsed.success) return;

  await prisma.orderParticipation.update({
    where: { id: parsed.data.participationId },
    data: {
      whatsappStatus: parsed.data.whatsappStatus,
      contactNotes: parsed.data.contactNotes ?? null,
    },
  });

  await logActivity({
    userId: actor.id,
    action: "WHATSAPP_FOLLOWUP",
    entityType: "OrderParticipation",
    entityId: parsed.data.participationId,
    newValue: {
      whatsappStatus: parsed.data.whatsappStatus,
      contactNotes: parsed.data.contactNotes ?? null,
    },
  });

  revalidatePath("/admin/participations");
}
