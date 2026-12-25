"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { DiagnosticInputType, DiagnosticSegment, LeadStage, Prisma } from "@prisma/client";
import { authorizeAction, getCurrentUser } from "@/lib/auth";
import { SEGMENT_ORDER } from "@/lib/diagnostic/catalog";
import { generateDiagnosticReport } from "@/lib/diagnostic/engine";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getRequestIp } from "@/lib/security/rate-limit";
import { logActivity } from "@/server/services/audit.service";
import {
  getActiveQuestionsForSegment,
  trackDiagnosticEvent,
} from "@/server/services/diagnostic.service";

const segmentEnum = z.enum([
  "ASPIRING_FOUNDER",
  "EXISTING_BRAND",
  "TRADER",
  "FACTORY",
  "SUPPLIER",
  "COMMERCIAL_PARTICIPANT",
]);

const leadStageEnum = z.enum([
  "NEW",
  "DIAGNOSTIC_STARTED",
  "DIAGNOSTIC_COMPLETED",
  "REPORT_VIEWED",
  "NEEDS_EDUCATION",
  "QUALIFIED",
  "FOLLOW_UP_REQUIRED",
  "SERVICE_REQUESTED",
  "COMMERCIAL_DISCUSSION",
  "CONVERTED",
  "NOT_READY",
  "CLOSED",
]);

const answerValueSchema = z.union([
  z.string().max(1000),
  z.array(z.string().max(200)).max(20),
]);

export async function startDiagnosticSessionAction(input?: {
  initialSegment?: DiagnosticSegment;
  source?: string;
}): Promise<{
  ok: boolean;
  sessionToken?: string;
  sessionId?: string;
  segment?: DiagnosticSegment | null;
  error?: string;
}> {
  const ip = await getRequestIp();
  const rl = checkRateLimit(`diag-start:${ip}`, 30, 60 * 1000);
  if (!rl.allowed) {
    return { ok: false, error: "محاولات كثيرة مؤقتاً، حاول بعد دقيقة." };
  }

  const user = await getCurrentUser();
  const validSeg =
    input?.initialSegment && SEGMENT_ORDER.includes(input.initialSegment)
      ? input.initialSegment
      : null;

  const sessionToken = crypto.randomBytes(24).toString("hex");
  const initialAnswers: Record<string, string | string[]> = validSeg
    ? { Q1_SEGMENT: validSeg }
    : {};

  try {
    const session = await prisma.diagnosticSession.create({
      data: {
        sessionToken,
        userId: user?.id ?? null,
        segment: validSeg,
        currentStep: validSeg ? 1 : 0,
        answersJson: initialAnswers as Prisma.InputJsonValue,
        status: "STARTED",
        source: input?.source?.slice(0, 80) ?? null,
      },
      select: { id: true, sessionToken: true, segment: true },
    });

    await trackDiagnosticEvent({
      sessionId: session.id,
      segment: validSeg,
      eventType: "DIAGNOSTIC_START",
      metadata: { source: input?.source ?? "direct" },
    });

    return {
      ok: true,
      sessionToken: session.sessionToken,
      sessionId: session.id,
      segment: session.segment,
    };
  } catch {
    return { ok: false, error: "تعذر بدء جلسة التشخيص حالياً." };
  }
}

export async function resumeDiagnosticSessionAction(sessionToken: string) {
  if (!sessionToken || sessionToken.length > 100) {
    return { ok: false as const, error: "Invalid token" };
  }
  const session = await prisma.diagnosticSession.findUnique({
    where: { sessionToken },
    include: { report: { select: { shareToken: true } } },
  });
  if (!session) {
    return { ok: false as const, error: "Not found" };
  }
  return {
    ok: true as const,
    session: {
      id: session.id,
      sessionToken: session.sessionToken,
      segment: session.segment,
      currentStep: session.currentStep,
      answers: (session.answersJson ?? {}) as Record<string, string | string[]>,
      status: session.status,
      reportShareToken: session.report?.shareToken ?? null,
    },
  };
}

export async function saveDiagnosticProgressAction(input: {
  sessionToken: string;
  segment: DiagnosticSegment | null;
  currentStep: number;
  answers: Record<string, string | string[]>;
  questionCode?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const schema = z.object({
    sessionToken: z.string().min(8).max(120),
    segment: segmentEnum.nullable(),
    currentStep: z.number().int().min(0).max(20),
    answers: z.record(z.string().max(80), answerValueSchema),
    questionCode: z.string().max(80).optional(),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "بيانات غير صالحة." };
  }

  try {
    const existing = await prisma.diagnosticSession.findUnique({
      where: { sessionToken: parsed.data.sessionToken },
      select: { id: true, status: true },
    });
    if (!existing) return { ok: false, error: "الجلسة غير موجودة." };
    if (existing.status === "COMPLETED") return { ok: true };

    await prisma.diagnosticSession.update({
      where: { id: existing.id },
      data: {
        segment: parsed.data.segment,
        currentStep: parsed.data.currentStep,
        answersJson: parsed.data.answers as Prisma.InputJsonValue,
      },
    });

    if (parsed.data.questionCode) {
      await trackDiagnosticEvent({
        sessionId: existing.id,
        segment: parsed.data.segment,
        eventType: "QUESTION_COMPLETED",
        metadata: { questionCode: parsed.data.questionCode },
      });
    }

    return { ok: true };
  } catch {
    return { ok: false, error: "تعذر حفظ التقدم." };
  }
}

export async function completeDiagnosticAction(input: {
  sessionToken: string;
  segment: DiagnosticSegment;
  answers: Record<string, string | string[]>;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  consentFollowUp?: boolean;
}): Promise<{ ok: boolean; shareToken?: string; error?: string }> {
  const schema = z.object({
    sessionToken: z.string().min(8).max(120),
    segment: segmentEnum,
    answers: z.record(z.string().max(80), answerValueSchema),
    contactName: z.string().trim().max(120).optional(),
    contactPhone: z.string().trim().max(30).optional(),
    contactEmail: z.string().trim().email().max(160).optional().or(z.literal("")),
    consentFollowUp: z.boolean().optional(),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة." };
  }

  try {
    const session = await prisma.diagnosticSession.findUnique({
      where: { sessionToken: parsed.data.sessionToken },
      include: { report: { select: { shareToken: true } }, lead: { select: { id: true } } },
    });
    if (!session) return { ok: false, error: "الجلسة غير موجودة." };
    if (session.report) {
      return { ok: true, shareToken: session.report.shareToken };
    }

    const questions = await getActiveQuestionsForSegment(parsed.data.segment);
    const reportData = generateDiagnosticReport({
      segment: parsed.data.segment,
      questions,
      answers: parsed.data.answers,
    });

    const user = await getCurrentUser();
    const shareToken = `MDR-RPT-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
    const cleanEmail = parsed.data.contactEmail?.trim() || user?.email || null;
    const cleanPhone = parsed.data.contactPhone?.trim() || user?.phone || null;
    const cleanName = parsed.data.contactName?.trim() || user?.name || null;

    await prisma.$transaction(async (tx) => {
      await tx.diagnosticSession.update({
        where: { id: session.id },
        data: {
          segment: parsed.data.segment,
          answersJson: parsed.data.answers as Prisma.InputJsonValue,
          status: "COMPLETED",
          completedAt: new Date(),
          contactName: cleanName,
          contactPhone: cleanPhone,
          contactEmail: cleanEmail,
          consentFollowUp: Boolean(parsed.data.consentFollowUp),
        },
      });

      await tx.diagnosticReport.create({
        data: {
          sessionId: session.id,
          shareToken,
          segment: parsed.data.segment,
          titleAr: reportData.titleAr,
          titleEn: reportData.titleEn,
          summaryAr: reportData.summaryAr,
          summaryEn: reportData.summaryEn,
          profileJson: reportData.profile as unknown as Prisma.InputJsonValue,
          challengesJson: reportData.challenges as unknown as Prisma.InputJsonValue,
          opportunitiesJson: reportData.opportunities as unknown as Prisma.InputJsonValue,
          missingInfoJson: reportData.missingInfo as unknown as Prisma.InputJsonValue,
          recommendationsJson: reportData.recommendations as unknown as Prisma.InputJsonValue,
          educationSlugsJson: reportData.educationTags as unknown as Prisma.InputJsonValue,
          methodologyNoteAr: reportData.methodologyNoteAr,
          methodologyNoteEn: reportData.methodologyNoteEn,
        },
      });

      const lead = await tx.customerLead.create({
        data: {
          sessionId: session.id,
          segment: parsed.data.segment,
          stage: reportData.profile.initialStage,
          fullName: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          urgencyLevel: reportData.profile.urgencyLevel,
          readinessLevel: reportData.profile.readinessLevel,
          completenessPercent: reportData.profile.completenessPercent,
          primaryConcernsJson: reportData.challenges.map((c) => c.key) as Prisma.InputJsonValue,
          recommendedServicesJson: reportData.recommendations.map((r) => r.key) as Prisma.InputJsonValue,
          requestedDocsJson: reportData.missingInfo.map((d) => d.key) as Prisma.InputJsonValue,
          consentFollowUp: Boolean(parsed.data.consentFollowUp),
          source: session.source ?? "diagnostic",
        },
        select: { id: true },
      });

      await tx.leadActivity.create({
        data: {
          leadId: lead.id,
          type: "STAGE_CHANGE",
          summary: `إنشاء عميل محتمل من التشخيص الذكي (${reportData.profile.segmentLabelAr})`,
          actorId: user?.id ?? null,
        },
      });
    });

    await trackDiagnosticEvent({
      sessionId: session.id,
      segment: parsed.data.segment,
      eventType: "REPORT_GENERATED",
      metadata: {
        challengesCount: reportData.challenges.length,
        readiness: reportData.profile.readinessLevel,
        urgency: reportData.profile.urgencyLevel,
      },
    });

    revalidatePath("/admin/intelligence");
    return { ok: true, shareToken };
  } catch {
    return { ok: false, error: "تعذر إنشاء التقرير حالياً، يرجى المحاولة مجدداً." };
  }
}

export async function saveLeadContactAction(input: {
  shareToken: string;
  fullName: string;
  phone?: string;
  email?: string;
  companyName?: string;
  consentFollowUp: boolean;
  interestedOrderId?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const schema = z.object({
    shareToken: z.string().min(6).max(100),
    fullName: z.string().trim().min(2).max(120),
    phone: z.string().trim().max(30).optional(),
    email: z.string().trim().email().max(160).optional().or(z.literal("")),
    companyName: z.string().trim().max(120).optional(),
    consentFollowUp: z.boolean(),
    interestedOrderId: z.string().trim().max(100).optional(),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "يرجى مراجعة البيانات." };
  }
  if (!parsed.data.consentFollowUp) {
    return { ok: false, error: "يرجى تأكيد موافقتك على التواصل للمتابعة." };
  }

  try {
    const report = await prisma.diagnosticReport.findUnique({
      where: { shareToken: parsed.data.shareToken },
      include: { session: { include: { lead: true } } },
    });
    if (!report || !report.session.lead) {
      return { ok: false, error: "التقرير غير موجود." };
    }

    const lead = report.session.lead;
    await prisma.customerLead.update({
      where: { id: lead.id },
      data: {
        fullName: parsed.data.fullName,
        phone: parsed.data.phone || lead.phone,
        email: parsed.data.email || lead.email,
        companyName: parsed.data.companyName || lead.companyName,
        consentFollowUp: true,
        stage:
          lead.stage === "DIAGNOSTIC_COMPLETED" || lead.stage === "REPORT_VIEWED"
            ? "FOLLOW_UP_REQUIRED"
            : lead.stage,
        ...(parsed.data.interestedOrderId
          ? { interestedOrderId: parsed.data.interestedOrderId }
          : {}),
      },
    });

    await prisma.leadActivity.create({
      data: {
        leadId: lead.id,
        type: "FOLLOW_UP",
        summary: "سجّل العميل بيانات التواصل بموافقة صريحة للمتابعة الاستشارية.",
      },
    });

    await trackDiagnosticEvent({
      sessionId: report.sessionId,
      segment: report.segment,
      eventType:
        report.segment === "COMMERCIAL_PARTICIPANT"
          ? "PARTICIPATION_INTEREST"
          : "SERVICE_REQUESTED",
      metadata: {
        shareToken: report.shareToken,
        interestedOrderId: parsed.data.interestedOrderId ?? null,
      },
    });

    revalidatePath("/admin/intelligence");
    return { ok: true };
  } catch {
    return { ok: false, error: "تعذر حفظ بيانات التواصل حالياً." };
  }
}

export async function recordReportCtaAction(input: {
  shareToken: string;
  ctaKey: string;
  href: string;
}): Promise<void> {
  try {
    const report = await prisma.diagnosticReport.findUnique({
      where: { shareToken: input.shareToken },
      include: { session: { select: { id: true, lead: { select: { id: true } } } } },
    });
    if (!report) return;

    await trackDiagnosticEvent({
      sessionId: report.sessionId,
      segment: report.segment,
      eventType: "CTA_CLICK",
      metadata: { ctaKey: input.ctaKey, href: input.href },
    });

    if (report.session.lead) {
      await prisma.leadActivity.create({
        data: {
          leadId: report.session.lead.id,
          type: "CTA_CLICK",
          summary: `نقر العميل على التوصية: ${input.ctaKey}`,
          metadata: { href: input.href },
        },
      });
    }
  } catch {
    // Non-blocking analytics
  }
}

export async function recordDiagnosticVisitAction(segment?: DiagnosticSegment): Promise<void> {
  await trackDiagnosticEvent({
    segment: segment ?? null,
    eventType: "VISIT",
  });
}

// ---------------------------------------------------------------------------
// ADMIN CUSTOMER INTELLIGENCE ACTIONS (Strictly RBAC protected)
// ---------------------------------------------------------------------------

export async function adminUpdateLeadAction(formData: FormData): Promise<{ ok: boolean; error?: string }> {
  const actor = await authorizeAction("canEdit");
  if (!actor) return { ok: false, error: "غير مصرح لك بهذا الإجراء." };

  const parsed = z
    .object({
      leadId: z.string().min(4).max(100),
      stage: leadStageEnum,
      assignedToId: z.string().max(100).optional(),
      nextFollowUpAt: z.string().max(40).optional(),
      internalNotes: z.string().max(2000).optional(),
      note: z.string().trim().max(1000).optional(),
    })
    .safeParse({
      leadId: formData.get("leadId"),
      stage: formData.get("stage"),
      assignedToId: formData.get("assignedToId") || undefined,
      nextFollowUpAt: formData.get("nextFollowUpAt") || undefined,
      internalNotes: formData.get("internalNotes") || undefined,
      note: formData.get("note") || undefined,
    });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة." };
  }

  try {
    const existing = await prisma.customerLead.findUnique({
      where: { id: parsed.data.leadId },
    });
    if (!existing) return { ok: false, error: "السجل غير موجود." };

    const followUpDate = parsed.data.nextFollowUpAt
      ? new Date(parsed.data.nextFollowUpAt)
      : null;

    await prisma.customerLead.update({
      where: { id: existing.id },
      data: {
        stage: parsed.data.stage as LeadStage,
        assignedToId: parsed.data.assignedToId || null,
        nextFollowUpAt:
          followUpDate && !Number.isNaN(followUpDate.getTime())
            ? followUpDate
            : existing.nextFollowUpAt,
        internalNotes: parsed.data.internalNotes ?? existing.internalNotes,
        ...(parsed.data.stage === "CONVERTED" && !existing.convertedAt
          ? { convertedAt: new Date() }
          : {}),
      },
    });

    const parts: string[] = [];
    if (existing.stage !== parsed.data.stage) {
      parts.push(`تغيير المرحلة إلى ${parsed.data.stage}`);
    }
    if (parsed.data.note) {
      parts.push(parsed.data.note);
    }

    if (parts.length > 0) {
      await prisma.leadActivity.create({
        data: {
          leadId: existing.id,
          type: existing.stage !== parsed.data.stage ? "STAGE_CHANGE" : "NOTE",
          summary: parts.join(" — "),
          actorId: actor.id,
        },
      });
    }

    await logActivity({
      userId: actor.id,
      action: "LEAD_UPDATED",
      entityType: "CustomerLead",
      entityId: existing.id,
      previousValue: { stage: existing.stage },
      newValue: { stage: parsed.data.stage, assignedToId: parsed.data.assignedToId ?? null },
    });

    revalidatePath("/admin/intelligence");
    revalidatePath(`/admin/intelligence/leads/${existing.id}`);
    return { ok: true };
  } catch {
    return { ok: false, error: "تعذر تحديث السجل." };
  }
}

export async function adminSaveQuestionAction(formData: FormData): Promise<{ ok: boolean; error?: string }> {
  const actor = await authorizeAction("canEdit");
  if (!actor) return { ok: false, error: "غير مصرح لك بهذا الإجراء." };

  const optionsRaw = String(formData.get("optionsText") ?? "").trim();
  const parsedOptions = optionsRaw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, idx) => {
      const [value, labelAr, labelEn, concernKey] = line.split("|").map((p) => p?.trim() ?? "");
      return {
        value: value || `opt_${idx + 1}`,
        labelAr: labelAr || value || `خيار ${idx + 1}`,
        labelEn: labelEn || labelAr || value || `Option ${idx + 1}`,
        ...(concernKey ? { concernKey } : {}),
      };
    });

  const parsed = z
    .object({
      id: z.string().optional(),
      code: z.string().trim().min(2).max(60).regex(/^[A-Z0-9_]+$/),
      segment: segmentEnum.nullable(),
      orderIndex: z.coerce.number().int().min(1).max(99),
      titleAr: z.string().trim().min(4).max(300),
      titleEn: z.string().trim().min(4).max(300),
      helperAr: z.string().trim().max(400).optional(),
      helperEn: z.string().trim().max(400).optional(),
      inputType: z.enum(["SINGLE", "MULTI", "TEXT"]),
      isActive: z.boolean(),
    })
    .safeParse({
      id: formData.get("id") ? String(formData.get("id")) : undefined,
      code: String(formData.get("code") ?? "").toUpperCase(),
      segment: formData.get("segment") ? String(formData.get("segment")) : null,
      orderIndex: formData.get("orderIndex"),
      titleAr: formData.get("titleAr"),
      titleEn: formData.get("titleEn"),
      helperAr: String(formData.get("helperAr") ?? "") || undefined,
      helperEn: String(formData.get("helperEn") ?? "") || undefined,
      inputType: String(formData.get("inputType") ?? "SINGLE"),
      isActive: formData.get("isActive") === "on" || formData.get("isActive") === "true",
    });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "بيانات السؤال غير صالحة." };
  }

  try {
    const payload = {
      code: parsed.data.code,
      segment: parsed.data.segment as DiagnosticSegment | null,
      orderIndex: parsed.data.orderIndex,
      titleAr: parsed.data.titleAr,
      titleEn: parsed.data.titleEn,
      helperAr: parsed.data.helperAr ?? null,
      helperEn: parsed.data.helperEn ?? null,
      inputType: parsed.data.inputType as DiagnosticInputType,
      isActive: parsed.data.isActive,
      optionsJson: parsedOptions as unknown as Prisma.InputJsonValue,
    };

    const record = parsed.data.id
      ? await prisma.diagnosticQuestion.update({
          where: { id: parsed.data.id },
          data: payload,
        })
      : await prisma.diagnosticQuestion.create({ data: payload });

    await logActivity({
      userId: actor.id,
      action: parsed.data.id ? "DIAGNOSTIC_QUESTION_UPDATED" : "DIAGNOSTIC_QUESTION_CREATED",
      entityType: "DiagnosticQuestion",
      entityId: record.id,
      newValue: { code: record.code, segment: record.segment },
    });

    revalidatePath("/admin/intelligence/config");
    revalidatePath("/diagnose");
    return { ok: true };
  } catch {
    return { ok: false, error: "تعذر حفظ السؤال (تأكد أن الكود غير مكرر)." };
  }
}

export async function adminToggleQuestionAction(id: string, isActive: boolean) {
  const actor = await authorizeAction("canEdit");
  if (!actor) return;
  await prisma.diagnosticQuestion.update({
    where: { id },
    data: { isActive },
  });
  await logActivity({
    userId: actor.id,
    action: "DIAGNOSTIC_QUESTION_TOGGLED",
    entityType: "DiagnosticQuestion",
    entityId: id,
    newValue: { isActive },
  });
  revalidatePath("/admin/intelligence/config");
  revalidatePath("/diagnose");
}
