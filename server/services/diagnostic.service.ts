import type { DiagnosticSegment, LeadStage, Prisma } from "@prisma/client";
import {
  DEFAULT_EDUCATION,
  DEFAULT_QUESTIONS,
  SEGMENT_ORDER,
  type DiagnosticOption,
} from "@/lib/diagnostic/catalog";
import type { QuestionRecord } from "@/lib/diagnostic/engine";
import { prisma } from "@/lib/prisma";

function parseOptions(raw: Prisma.JsonValue): DiagnosticOption[] {
  if (!Array.isArray(raw)) return [];
  const results: DiagnosticOption[] = [];
  for (const entry of raw) {
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
      continue;
    }
    const item = entry as Prisma.JsonObject;
    const value = String(item.value ?? "");
    if (!value) continue;
    results.push({
      value,
      labelAr: String(item.labelAr ?? ""),
      labelEn: String(item.labelEn ?? ""),
      tag: typeof item.tag === "string" ? item.tag : undefined,
      concernKey: typeof item.concernKey === "string" ? item.concernKey : undefined,
      docKey: typeof item.docKey === "string" ? item.docKey : undefined,
      urgencyDelta: typeof item.urgencyDelta === "number" ? item.urgencyDelta : undefined,
      readinessDelta: typeof item.readinessDelta === "number" ? item.readinessDelta : undefined,
    });
  }
  return results;
}

/**
 * Ensures default bilingual diagnostic questions and educational content exist.
 * Strictly idempotent: never overwrites admin-edited questions once seeded.
 */
export async function ensureDiagnosticDefaults(): Promise<void> {
  const [questionCount, eduCount] = await Promise.all([
    prisma.diagnosticQuestion.count(),
    prisma.educationalContent.count(),
  ]);

  if (questionCount === 0) {
    for (const q of DEFAULT_QUESTIONS) {
      await prisma.diagnosticQuestion.upsert({
        where: { code: q.code },
        update: {},
        create: {
          code: q.code,
          segment: q.segment,
          orderIndex: q.orderIndex,
          titleAr: q.titleAr,
          titleEn: q.titleEn,
          helperAr: q.helperAr ?? null,
          helperEn: q.helperEn ?? null,
          inputType: q.inputType,
          isRequired: q.isRequired,
          isActive: true,
          optionsJson: q.options as unknown as Prisma.InputJsonValue,
        },
      });
    }
  }

  if (eduCount === 0) {
    for (const item of DEFAULT_EDUCATION) {
      await prisma.educationalContent.upsert({
        where: { slug: item.slug },
        update: {},
        create: {
          slug: item.slug,
          segment: item.segment,
          titleAr: item.titleAr,
          titleEn: item.titleEn,
          summaryAr: item.summaryAr,
          summaryEn: item.summaryEn,
          bodyAr: item.bodyAr,
          bodyEn: item.bodyEn,
          tagsJson: item.tags as unknown as Prisma.InputJsonValue,
          sortOrder: item.sortOrder,
          isPublished: true,
        },
      });
    }
  }
}

export async function getActiveQuestionsForSegment(
  segment: DiagnosticSegment | null,
): Promise<Array<QuestionRecord & { id: string; helperAr: string | null; helperEn: string | null; isRequired: boolean }>> {
  await ensureDiagnosticDefaults();
  const rows = await prisma.diagnosticQuestion.findMany({
    where: {
      isActive: true,
      OR: segment ? [{ segment: null }, { segment }] : [{ segment: null }],
    },
    orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
  });

  return rows.map((row) => ({
    id: row.id,
    code: row.code,
    segment: row.segment,
    orderIndex: row.orderIndex,
    titleAr: row.titleAr,
    titleEn: row.titleEn,
    helperAr: row.helperAr,
    helperEn: row.helperEn,
    inputType: row.inputType,
    isRequired: row.isRequired,
    options: parseOptions(row.optionsJson),
  }));
}

export async function getAllDiagnosticQuestions() {
  await ensureDiagnosticDefaults();
  const rows = await prisma.diagnosticQuestion.findMany({
    orderBy: [{ segment: "asc" }, { orderIndex: "asc" }, { createdAt: "asc" }],
  });
  return rows.map((row) => ({
    ...row,
    options: parseOptions(row.optionsJson),
  }));
}

export async function getPublishedEducation(segment?: DiagnosticSegment) {
  await ensureDiagnosticDefaults();
  return prisma.educationalContent.findMany({
    where: {
      isPublished: true,
      ...(segment ? { segment } : {}),
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
}

export async function trackDiagnosticEvent(input: {
  sessionId?: string | null;
  segment?: DiagnosticSegment | null;
  eventType:
    | "VISIT"
    | "DIAGNOSTIC_START"
    | "QUESTION_COMPLETED"
    | "REPORT_GENERATED"
    | "REPORT_VIEWED"
    | "CTA_CLICK"
    | "EDUCATION_VIEWED"
    | "SERVICE_REQUESTED"
    | "PARTICIPATION_INTEREST"
    | "PARTICIPATION_CONFIRMED";
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    await prisma.diagnosticAnalyticsEvent.create({
      data: {
        sessionId: input.sessionId ?? null,
        segment: input.segment ?? null,
        eventType: input.eventType,
        metadata: (input.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
      },
    });
  } catch {
    // Analytics must never break primary customer flow.
  }
}

export async function getCustomerIntelligenceOverview() {
  const [
    eventCountsRaw,
    sessionsBySegmentRaw,
    completedBySegmentRaw,
    leadsByStageRaw,
    leadsBySegmentRaw,
    leadsAllForBreakdown,
    participationsCount,
    recentEvents,
  ] = await Promise.all([
    prisma.diagnosticAnalyticsEvent.groupBy({
      by: ["eventType"],
      _count: { _all: true },
    }),
    prisma.diagnosticSession.groupBy({
      by: ["segment"],
      _count: { _all: true },
    }),
    prisma.diagnosticSession.groupBy({
      by: ["segment"],
      where: { status: "COMPLETED" },
      _count: { _all: true },
    }),
    prisma.customerLead.groupBy({
      by: ["stage"],
      _count: { _all: true },
    }),
    prisma.customerLead.groupBy({
      by: ["segment"],
      _count: { _all: true },
    }),
    prisma.customerLead.findMany({
      select: {
        segment: true,
        stage: true,
        primaryConcernsJson: true,
        requestedDocsJson: true,
      },
      orderBy: { createdAt: "desc" },
      take: 500,
    }),
    prisma.orderParticipation.count(),
    prisma.diagnosticAnalyticsEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
      select: {
        id: true,
        eventType: true,
        segment: true,
        metadata: true,
        createdAt: true,
      },
    }),
  ]);

  const events = new Map<string, number>();
  for (const row of eventCountsRaw) {
    events.set(row.eventType, row._count._all);
  }

  const visits = events.get("VISIT") ?? 0;
  const starts = events.get("DIAGNOSTIC_START") ?? 0;
  const completed = events.get("REPORT_GENERATED") ?? 0;
  const reportViews = events.get("REPORT_VIEWED") ?? 0;
  const ctaClicks = events.get("CTA_CLICK") ?? 0;
  const serviceRequests = events.get("SERVICE_REQUESTED") ?? 0;
  const participationInterests = events.get("PARTICIPATION_INTEREST") ?? 0;
  const questionCompletions = events.get("QUESTION_COMPLETED") ?? 0;

  const qualifiedStages: LeadStage[] = [
    "QUALIFIED",
    "FOLLOW_UP_REQUIRED",
    "SERVICE_REQUESTED",
    "COMMERCIAL_DISCUSSION",
    "CONVERTED",
  ];
  const leadsByStage = new Map<string, number>();
  let qualifiedLeads = 0;
  let convertedLeads = 0;
  for (const row of leadsByStageRaw) {
    leadsByStage.set(row.stage, row._count._all);
    if (qualifiedStages.includes(row.stage)) {
      qualifiedLeads += row._count._all;
    }
    if (row.stage === "CONVERTED") {
      convertedLeads += row._count._all;
    }
  }

  const segmentStarts = new Map<string, number>();
  for (const row of sessionsBySegmentRaw) {
    if (row.segment) segmentStarts.set(row.segment, row._count._all);
  }
  const segmentCompleted = new Map<string, number>();
  for (const row of completedBySegmentRaw) {
    if (row.segment) segmentCompleted.set(row.segment, row._count._all);
  }
  const segmentLeads = new Map<string, number>();
  for (const row of leadsBySegmentRaw) {
    segmentLeads.set(row.segment, row._count._all);
  }

  const concernCountsBySegment = new Map<string, Map<string, number>>();
  const cpDocs = new Map<string, number>();
  const cpConcerns = new Map<string, number>();
  const segmentConverted = new Map<string, number>();

  for (const lead of leadsAllForBreakdown) {
    if (lead.stage === "CONVERTED") {
      segmentConverted.set(
        lead.segment,
        (segmentConverted.get(lead.segment) ?? 0) + 1,
      );
    }
    const concerns = Array.isArray(lead.primaryConcernsJson)
      ? (lead.primaryConcernsJson as string[])
      : [];
    let segMap = concernCountsBySegment.get(lead.segment);
    if (!segMap) {
      segMap = new Map<string, number>();
      concernCountsBySegment.set(lead.segment, segMap);
    }
    for (const c of concerns) {
      if (typeof c === "string") {
        segMap.set(c, (segMap.get(c) ?? 0) + 1);
        if (lead.segment === "COMMERCIAL_PARTICIPANT") {
          cpConcerns.set(c, (cpConcerns.get(c) ?? 0) + 1);
        }
      }
    }
    if (lead.segment === "COMMERCIAL_PARTICIPANT") {
      const docs = Array.isArray(lead.requestedDocsJson)
        ? (lead.requestedDocsJson as string[])
        : [];
      for (const d of docs) {
        if (typeof d === "string") {
          cpDocs.set(d, (cpDocs.get(d) ?? 0) + 1);
        }
      }
    }
  }

  const segmentBreakdown = SEGMENT_ORDER.map((seg) => {
    const s = segmentStarts.get(seg) ?? 0;
    const c = segmentCompleted.get(seg) ?? 0;
    const l = segmentLeads.get(seg) ?? 0;
    const conv = segmentConverted.get(seg) ?? 0;
    const topConcerns = Array.from(concernCountsBySegment.get(seg)?.entries() ?? [])
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([key, count]) => ({ key, count }));
    return {
      segment: seg,
      starts: s,
      completed: c,
      leads: l,
      converted: conv,
      completionRate: s > 0 ? Math.round((c / s) * 100) : null,
      conversionRate: l > 0 ? Math.round((conv / l) * 100) : null,
      topConcerns,
    };
  });

  const safeRate = (num: number, den: number): number | null =>
    den > 0 ? Math.round((num / den) * 100) : null;

  return {
    funnel: {
      visits,
      starts,
      questionCompletions,
      completed,
      reportViews,
      ctaClicks,
      qualifiedLeads,
      serviceRequests,
      participationInterests,
      confirmedParticipations: participationsCount,
      convertedLeads,
      completionRate: safeRate(completed, starts),
      reportEngagementRate: safeRate(reportViews, completed),
      ctaConversionRate: safeRate(ctaClicks, reportViews),
      qualifiedRate: safeRate(qualifiedLeads, completed),
      serviceConversionRate: safeRate(serviceRequests, ctaClicks),
    },
    leadsByStage: Object.fromEntries(leadsByStage.entries()),
    segmentBreakdown,
    commercialParticipantInsights: {
      concerns: Array.from(cpConcerns.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([key, count]) => ({ key, count })),
      requestedDocs: Array.from(cpDocs.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([key, count]) => ({ key, count })),
    },
    recentEvents,
  };
}
