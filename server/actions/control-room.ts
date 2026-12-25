"use server";

import { revalidatePath } from "next/cache";
import {
  Prisma,
  type DecisionStatus,
  type DecisionType,
  type SupportTicketStatus,
  type WorkLogActivityType,
  type WorkLogStatus,
} from "@prisma/client";
import { z } from "zod";
import { authorizeAction, getCurrentUser } from "@/lib/auth";
import { validateUploadedDocument } from "@/lib/file-upload";
import { decimalLikeToString, formatMoneyEgp, sumMoneyStrings } from "@/lib/money";
import { isStaffRole } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { createNotification, logActivity } from "@/server/services/audit.service";

export type CrActionState = {
  ok: boolean;
  error?: string;
  success?: string;
};

async function canClientOrStaffAccessOrder(
  userId: string,
  role: string,
  orderId: string,
): Promise<boolean> {
  if (isStaffRole(role as Parameters<typeof isStaffRole>[0])) {
    return true;
  }
  const part = await prisma.orderParticipation.findFirst({
    where: {
      orderId,
      userId,
      status: { in: ["PENDING", "APPROVED"] },
    },
    select: { id: true },
  });
  return Boolean(part);
}

function revalidateControlRoom(orderId: string) {
  revalidatePath(`/dashboard/orders/${orderId}/control-room`);
  revalidatePath(`/admin/control-room/${orderId}`);
  revalidatePath("/admin/control-room");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/dashboard/tracking");
}

// --- 1. MADAR Work Log (Admin) ---

const workLogSchema = z.object({
  orderId: z.string().trim().min(1),
  activityType: z.enum([
    "FACTORY_SOURCING",
    "FACTORY_EVALUATION",
    "SUPPLIER_COORDINATION",
    "PRICE_NEGOTIATION",
    "MATERIAL_PROCUREMENT",
    "PRODUCTION_MANAGEMENT",
    "QUALITY_MONITORING",
    "PROBLEM_RESOLUTION",
    "DELIVERY_COORDINATION",
  ]),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().min(3).max(2000),
  status: z.enum(["PLANNED", "IN_PROGRESS", "COMPLETED"]).default("COMPLETED"),
  evidenceNote: z.string().trim().max(500).optional(),
  isPublic: z.boolean().default(true),
});

export async function addWorkLogAction(
  _prev: CrActionState,
  formData: FormData,
): Promise<CrActionState> {
  const actor = await authorizeAction("canEdit");
  if (!actor) return { ok: false, error: "ليس لديك صلاحية تسجيل أنشطة العمل." };

  const parsed = workLogSchema.safeParse({
    orderId: formData.get("orderId"),
    activityType: formData.get("activityType"),
    title: formData.get("title"),
    description: formData.get("description"),
    status: formData.get("status") || "COMPLETED",
    evidenceNote: formData.get("evidenceNote") || undefined,
    isPublic: formData.get("isPublic") === "on",
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "بيانات النشاط غير صالحة." };
  }

  const d = parsed.data;
  const created = await prisma.orderWorkLog.create({
    data: {
      orderId: d.orderId,
      activityType: d.activityType as WorkLogActivityType,
      title: d.title,
      description: d.description,
      status: d.status as WorkLogStatus,
      evidenceNote: d.evidenceNote ?? null,
      isPublic: d.isPublic,
      employeeId: actor.id,
    },
    select: { id: true },
  });

  await logActivity({
    userId: actor.id,
    action: "WORK_LOG_ADDED",
    entityType: "Order",
    entityId: d.orderId,
    newValue: { workLogId: created.id, activityType: d.activityType, status: d.status },
  });

  revalidateControlRoom(d.orderId);
  return { ok: true, success: "تم توثيق النشاط التشغيلي بنجاح." };
}

// --- 2. Decision Center (Admin sends, Client approves/rejects/clarifies) ---

const createDecisionSchema = z.object({
  orderId: z.string().trim().min(1),
  type: z.enum([
    "MATERIAL_REPLACEMENT",
    "FABRIC_CHANGE",
    "COLOR_CHANGE",
    "SIZE_CHANGE",
    "QUANTITY_CHANGE",
    "SAMPLE_APPROVAL",
    "PRICE_CHANGE",
    "SCHEDULE_CHANGE",
    "EXTRA_EXPENSE",
  ]),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().min(3).max(2000),
  previousSpec: z.string().trim().max(500).optional(),
  proposedSpec: z.string().trim().max(500).optional(),
  costImpactEgp: z.string().trim().optional(),
});

export async function createDecisionRequestAction(
  _prev: CrActionState,
  formData: FormData,
): Promise<CrActionState> {
  const actor = await authorizeAction("canEdit");
  if (!actor) return { ok: false, error: "ليس لديك صلاحية إرسال طلبات موافقة." };

  const parsed = createDecisionSchema.safeParse({
    orderId: formData.get("orderId"),
    type: formData.get("type"),
    title: formData.get("title"),
    description: formData.get("description"),
    previousSpec: formData.get("previousSpec") || undefined,
    proposedSpec: formData.get("proposedSpec") || undefined,
    costImpactEgp: formData.get("costImpactEgp") || undefined,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "بيانات طلب القرار غير صالحة." };
  }

  const d = parsed.data;
  const costClean = d.costImpactEgp?.replace(/,/g, "").trim();
  const costDec =
    costClean && /^-?(?:0|[1-9]\d{0,15})(?:\.\d{1,2})?$/.test(costClean)
      ? new Prisma.Decimal(costClean)
      : null;

  await prisma.orderDecisionRequest.create({
    data: {
      orderId: d.orderId,
      type: d.type as DecisionType,
      title: d.title,
      description: d.description,
      previousSpec: d.previousSpec ?? null,
      proposedSpec: d.proposedSpec ?? null,
      costImpactEgp: costDec,
      status: "PENDING",
      requestedById: actor.id,
    },
  });

  // Notify linked clients
  const parts = await prisma.orderParticipation.findMany({
    where: { orderId: d.orderId, status: { in: ["PENDING", "APPROVED"] } },
    select: { userId: true },
    distinct: ["userId"],
  });
  await Promise.all(
    parts.map((p) =>
      createNotification({
        userId: p.userId,
        type: "STATUS_CHANGED",
        titleAr: `قرار مطلوب منك: ${d.title}`,
        titleEn: `Decision required: ${d.title}`,
        bodyAr: d.description.slice(0, 140),
        bodyEn: d.description.slice(0, 140),
        orderId: d.orderId,
      }),
    ),
  );

  revalidateControlRoom(d.orderId);
  return { ok: true, success: "تم إرسال طلب القرار إلى غرفة قيادة العميل." };
}

export async function respondDecisionRequestAction(
  _prev: CrActionState,
  formData: FormData,
): Promise<CrActionState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "يجب تسجيل الدخول أولاً." };

  const decisionId = String(formData.get("decisionId") ?? "").trim();
  const orderId = String(formData.get("orderId") ?? "").trim();
  const status = String(formData.get("status") ?? "").trim() as DecisionStatus;
  const clientNote = String(formData.get("clientNote") ?? "").trim().slice(0, 1000);

  if (!decisionId || !orderId || !["APPROVED", "REJECTED", "CLARIFICATION_REQUESTED"].includes(status)) {
    return { ok: false, error: "بيانات القرار غير صالحة." };
  }

  const allowed = await canClientOrStaffAccessOrder(user.id, user.role, orderId);
  if (!allowed) return { ok: false, error: "غير مصرح لك باتخاذ قرار على هذا الأوردر." };

  const dec = await prisma.orderDecisionRequest.findFirst({
    where: { id: decisionId, orderId },
  });
  if (!dec) return { ok: false, error: "طلب القرار غير موجود." };

  await prisma.orderDecisionRequest.update({
    where: { id: dec.id },
    data: {
      status,
      clientNote: clientNote || null,
      decidedById: user.id,
      decidedAt: new Date(),
    },
  });

  await Promise.all([
    logActivity({
      userId: user.id,
      action: `CLIENT_DECISION_${status}`,
      entityType: "OrderDecisionRequest",
      entityId: dec.id,
      newValue: { orderId, status, note: clientNote || null },
    }),
    createNotification({
      role: "OPERATIONS_MANAGER",
      type: "STATUS_CHANGED",
      titleAr: `رد العميل على: ${dec.title}`,
      titleEn: `Client decision on: ${dec.title}`,
      bodyAr: `الحالة: ${status}${clientNote ? ` — ${clientNote}` : ""}`,
      bodyEn: `Status: ${status}${clientNote ? ` — ${clientNote}` : ""}`,
      orderId,
    }),
  ]);

  revalidateControlRoom(orderId);
  return { ok: true, success: "تم تسجيل قرارك وتاريخه بنجاح." };
}

// --- 3. Order Support Tickets ---

export async function createSupportTicketAction(
  _prev: CrActionState,
  formData: FormData,
): Promise<CrActionState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "يجب تسجيل الدخول أولاً." };

  const orderId = String(formData.get("orderId") ?? "").trim();
  const subject = String(formData.get("subject") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  const priority = String(formData.get("priority") ?? "NORMAL").trim();

  if (!orderId || subject.length < 2 || message.length < 3) {
    return { ok: false, error: "يرجى كتابة موضوع وتفاصيل التذكرة." };
  }

  const allowed = await canClientOrStaffAccessOrder(user.id, user.role, orderId);
  if (!allowed) return { ok: false, error: "غير مصرح لك بفتح تذكرة لهذا الأوردر." };

  const isEscalate = priority === "URGENT";
  await prisma.orderSupportTicket.create({
    data: {
      orderId,
      subject: subject.slice(0, 160),
      message: message.slice(0, 2000),
      priority: ["NORMAL", "HIGH", "URGENT"].includes(priority) ? priority : "NORMAL",
      status: isEscalate ? "ESCALATED" : "OPEN",
      authorId: user.id,
    },
  });

  await createNotification({
    role: "OPERATIONS_MANAGER",
    type: isEscalate ? "QUALITY_ISSUE" : "STATUS_CHANGED",
    titleAr: isEscalate ? `تصعيد عاجل: ${subject}` : `تذكرة دعم جديدة: ${subject}`,
    titleEn: isEscalate ? `Urgent escalation: ${subject}` : `New ticket: ${subject}`,
    bodyAr: message.slice(0, 140),
    bodyEn: message.slice(0, 140),
    orderId,
  });

  revalidateControlRoom(orderId);
  return { ok: true, success: "تم فتح تذكرة الدعم وإشعار مدير الأوردر." };
}

export async function replySupportTicketAction(
  _prev: CrActionState,
  formData: FormData,
): Promise<CrActionState> {
  const actor = await authorizeAction("canEdit");
  if (!actor) return { ok: false, error: "ليس لديك صلاحية الرد على التذاكر." };

  const ticketId = String(formData.get("ticketId") ?? "").trim();
  const orderId = String(formData.get("orderId") ?? "").trim();
  const replyText = String(formData.get("replyText") ?? "").trim();
  const status = String(formData.get("status") ?? "RESOLVED") as SupportTicketStatus;
  if (!ticketId || !orderId || !replyText) {
    return { ok: false, error: "يرجى كتابة نص الرد." };
  }

  const ticket = await prisma.orderSupportTicket.update({
    where: { id: ticketId },
    data: {
      replyText: replyText.slice(0, 2000),
      status: ["OPEN", "PENDING_RESPONSE", "ESCALATED", "RESOLVED"].includes(status) ? status : "RESOLVED",
      repliedById: actor.id,
      repliedAt: new Date(),
    },
    select: { authorId: true, subject: true },
  });

  if (ticket.authorId) {
    await createNotification({
      userId: ticket.authorId,
      type: "STATUS_CHANGED",
      titleAr: `رد جديد على تذكرة: ${ticket.subject}`,
      titleEn: `Reply on ticket: ${ticket.subject}`,
      bodyAr: replyText.slice(0, 140),
      bodyEn: replyText.slice(0, 140),
      orderId,
    });
  }

  revalidateControlRoom(orderId);
  return { ok: true, success: "تم إرسال الرد وتحديث حالة التذكرة." };
}

// --- 4. Factory Inside Evidence Upload (Reuses OrderDocument!) ---

export async function uploadControlRoomEvidenceAction(
  _prev: CrActionState,
  formData: FormData,
): Promise<CrActionState> {
  const actor = await authorizeAction("canEdit");
  if (!actor) return { ok: false, error: "ليس لديك صلاحية رفع الأدلة." };

  const orderId = String(formData.get("orderId") ?? "").trim();
  const file = await validateUploadedDocument(formData.get("evidence"));
  if (!orderId || !file) return { ok: false, error: "يرجى اختيار ملف أو صورة." };
  if (!file.ok) return { ok: false, error: file.error };

  await prisma.orderDocument.create({
    data: {
      orderId,
      category: "PRODUCTION_PHOTO",
      fileName: file.fileName,
      mimeType: file.mime,
      sizeBytes: file.sizeBytes,
      data: file.data,
      isPublic: true,
      uploadedById: actor.id,
    },
  });

  await logActivity({
    userId: actor.id,
    action: "FACTORY_INSIDE_EVIDENCE_UPLOADED",
    entityType: "Order",
    entityId: orderId,
    newValue: { fileName: file.fileName },
  });

  revalidateControlRoom(orderId);
  return { ok: true, success: "تم رفع الصورة/الدليل إلى معرض Factory Inside للعميل." };
}

// --- 5. Ask MADAR AI (Grounded strictly in authorized order DB records!) ---

export type OrderAiAnswer = {
  ok: true;
  answer: string;
  sourceNote: string;
} | {
  ok: false;
  error: string;
};

export async function askOrderControlRoomAiAction(
  orderId: string,
  rawQuestion: string,
  locale: "ar" | "en",
): Promise<OrderAiAnswer> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "يجب تسجيل الدخول." };
  const allowed = await canClientOrStaffAccessOrder(user.id, user.role, orderId);
  if (!allowed) return { ok: false, error: "غير مصرح لك بالوصول لهذا الأوردر." };

  const question = rawQuestion.trim().toLowerCase();
  if (!question) return { ok: false, error: "يرجى كتابة سؤال." };

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      stages: { orderBy: { sortOrder: "asc" } },
      workLogs: { where: { isPublic: true }, orderBy: { createdAt: "desc" } },
      expenses: true,
      qualityInspections: { orderBy: { inspectionDate: "desc" } },
      decisionRequests: { where: { status: "PENDING" } },
      productionUpdates: { where: { isPublic: true }, orderBy: { recordedAt: "desc" }, take: 3 },
    },
  });
  if (!order) return { ok: false, error: "الأوردر غير موجود." };

  const isAr = locale === "ar";
  const currentStage =
    order.stages.find((s) => s.status === "IN_PROGRESS") ??
    order.stages.find((s) => s.status === "PENDING") ??
    order.stages[order.stages.length - 1];
  const pct =
    order.targetQuantity > 0
      ? Math.min(100, Math.floor((order.producedQuantity * 100) / order.targetQuantity))
      : 0;

  if (question.includes("خام") || question.includes("material")) {
    const matStage = order.stages.find(
      (s) => s.titleAr.includes("خام") || s.titleEn.toLowerCase().includes("material"),
    );
    const matLogs = order.workLogs.filter((w) => w.activityType === "MATERIAL_PROCUREMENT");
    if (!matStage && matLogs.length === 0) {
      return {
        ok: true,
        answer: isAr
          ? "لا توجد بيانات كافية مسجلة حالياً لتأكيد وصول الخامات."
          : "No material receipt record is logged yet.",
        sourceNote: "order_stages + order_work_logs",
      };
    }
    return {
      ok: true,
      answer: isAr
        ? `حالة مرحلة الخامات (${matStage?.titleAr ?? "الخامات"}): ${matStage?.status ?? "غير مسجلة"} — عدد أنشطة شراء الخامات الموثقة: ${matLogs.length}.`
        : `Material stage (${matStage?.titleEn ?? "Materials"}): ${matStage?.status ?? "N/A"} — Logged procurement tasks: ${matLogs.length}.`,
      sourceNote: "order_stages + order_work_logs",
    };
  }

  if (question.includes("كام قطعة") || question.includes("اتنفذ") || question.includes("quantity") || question.includes("produced")) {
    return {
      ok: true,
      answer: isAr
        ? `تم تنفيذ ${order.producedQuantity} قطعة من أصل ${order.targetQuantity} (${pct}%)، والمتبقي ${Math.max(0, order.targetQuantity - order.producedQuantity)} قطعة.`
        : `${order.producedQuantity} of ${order.targetQuantity} units produced (${pct}%). Remaining: ${Math.max(0, order.targetQuantity - order.producedQuantity)}.`,
      sourceNote: "orders (producedQuantity / targetQuantity)",
    };
  }

  if (question.includes("قرار") || question.includes("مطلوب") || question.includes("decision")) {
    const count = order.decisionRequests.length;
    return {
      ok: true,
      answer:
        count === 0
          ? isAr ? "لا توجد قرارات معلّقة مطلوبة منك حالياً." : "No pending decisions required from you right now."
          : isAr
            ? `يوجد ${count} قرار معلّق بانتظار موافقتك: ${order.decisionRequests.map((d) => d.title).join("، ")}.`
            : `There are ${count} pending decision(s): ${order.decisionRequests.map((d) => d.title).join(", ")}.`,
      sourceNote: "order_decision_requests",
    };
  }

  if (question.includes("تكلفة") || question.includes("فلوس") || question.includes("cost") || question.includes("مصروف")) {
    const actualExp = sumMoneyStrings(order.expenses.map((e) => decimalLikeToString(e.amount)));
    return {
      ok: true,
      answer:
        order.expenses.length === 0
          ? isAr
            ? `التكلفة الفعلية المسجلة حتى الآن غير متوفرة لعدم تسجيل مصروفات فعلية بعد. التكلفة التقديرية للأوردر: ${formatMoneyEgp(decimalLikeToString(order.totalEstimatedCost), locale)}.`
            : `No actual expenses recorded yet. Estimated cost: ${formatMoneyEgp(decimalLikeToString(order.totalEstimatedCost), locale)}.`
          : isAr
            ? `إجمالي المصروفات الفعلية المسجلة حتى الآن: ${formatMoneyEgp(actualExp, locale)} (من ${order.expenses.length} قيد)، مقابل تكلفة تقديرية ${formatMoneyEgp(decimalLikeToString(order.totalEstimatedCost), locale)}.`
            : `Actual recorded expenses: ${formatMoneyEgp(actualExp, locale)} across ${order.expenses.length} entries (Est.: ${formatMoneyEgp(decimalLikeToString(order.totalEstimatedCost), locale)}).`,
      sourceNote: "order_expenses + orders.totalEstimatedCost",
    };
  }

  if (question.includes("عملت") || question.includes("madar") || question.includes("work")) {
    return {
      ok: true,
      answer:
        order.workLogs.length === 0
          ? isAr
            ? "لم تُسجل أنشطة تشغيلية منشورة في سجل عمل MADAR لهذا الأوردر بعد."
            : "No published MADAR work log activities recorded for this order yet."
          : isAr
            ? `وثّقت MADAR حتى الآن ${order.workLogs.length} نشاط تشغيلي، أحدثها: "${order.workLogs[0]!.title}" (${order.workLogs[0]!.status}).`
            : `MADAR has documented ${order.workLogs.length} operational activities. Latest: "${order.workLogs[0]!.title}".`,
      sourceNote: "order_work_logs",
    };
  }

  if (question.includes("مشكلة") || question.includes("تأخير") || question.includes("issue") || question.includes("problem")) {
    const failedQc = order.qualityInspections.some((q) => q.status === "FAILED");
    const delay = order.delayReason;
    if (!failedQc && !delay) {
      return {
        ok: true,
        answer: isAr
          ? "لا توجد مشكلات جودة مرفوضة أو أسباب تأخير مسجلة حالياً على هذا الأوردر."
          : "No failed QC reports or recorded delays on this order.",
        sourceNote: "orders.delayReason + quality_inspections",
      };
    }
    return {
      ok: true,
      answer: isAr
        ? `ملاحظات مسجلة: ${delay ? `سبب تأخير (${delay})` : ""} ${failedQc ? "يوجد تقرير فحص جودة مرفوض يحتاج متابعة." : ""}`
        : `Recorded flags: ${delay ?? ""} ${failedQc ? "Failed QC report present." : ""}`,
      sourceNote: "orders.delayReason + quality_inspections",
    };
  }

  // Default: "Where is my order?"
  return {
    ok: true,
    answer: isAr
      ? `الأوردر ${order.code} حالياً في مرحلة "${currentStage?.titleAr ?? order.status}" بنسبة إنجاز فعلية ${pct}% (${order.producedQuantity}/${order.targetQuantity}).`
      : `Order ${order.code} is currently at "${currentStage?.titleEn ?? order.status}" with ${pct}% actual progress (${order.producedQuantity}/${order.targetQuantity}).`,
    sourceNote: "orders + order_stages",
  };
}
