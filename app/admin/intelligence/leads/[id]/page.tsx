import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { AdminLeadEditor } from "@/components/diagnostic/admin-lead-editor";
import { redirect } from "next/navigation";
import { requireStaffWithPermission } from "@/lib/auth";
import {
  CONCERN_LABELS,
  DOC_LABELS,
  LEAD_STAGE_LABELS,
  SEGMENT_META,
} from "@/lib/diagnostic/catalog";
import { getDictionary } from "@/lib/i18n/server";
import { STAFF_ROLES } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminIntelligenceLeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const access = await requireStaffWithPermission("canView");
  if (!access.allowed) redirect("/dashboard");
  const [{ locale }, { id }] = await Promise.all([getDictionary(), params]);
  const isAr = locale === "ar";

  const [lead, staffUsers] = await Promise.all([
    prisma.customerLead.findUnique({
      where: { id },
      include: {
        assignedTo: { select: { id: true, name: true } },
        interestedOrder: { select: { id: true, code: true, titleAr: true } },
        session: {
          include: {
            report: { select: { shareToken: true, viewCount: true } },
          },
        },
        activities: {
          include: { actor: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
        },
      },
    }),
    prisma.user.findMany({
      where: { isActive: true, role: { in: [...STAFF_ROLES] } },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  if (!lead) notFound();

  const concerns = (Array.isArray(lead.primaryConcernsJson) ? lead.primaryConcernsJson : []) as string[];
  const docs = (Array.isArray(lead.requestedDocsJson) ? lead.requestedDocsJson : []) as string[];
  const followUpValue = lead.nextFollowUpAt
    ? lead.nextFollowUpAt.toISOString().slice(0, 10)
    : "";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${LEAD_STAGE_LABELS[lead.stage].tone}`}>
            {isAr ? LEAD_STAGE_LABELS[lead.stage].ar : LEAD_STAGE_LABELS[lead.stage].en}
          </span>
          <h1 className="mt-2 text-2xl font-bold text-navy">
            {lead.fullName || (isAr ? "زائر تشخيص" : "Diagnostic Lead")}
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {isAr ? SEGMENT_META[lead.segment].labelAr : SEGMENT_META[lead.segment].labelEn}
            {" · "}
            {lead.phone || lead.email || "—"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {lead.session?.report ? (
            <Link
              href={`/diagnose/report/${lead.session.report.shareToken}`}
              target="_blank"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-lime px-3.5 text-xs font-bold text-navy"
            >
              <span>{isAr ? "فتح التقرير" : "Open Report"}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : null}
          <Link
            href="/admin/intelligence/leads"
            className="inline-flex min-h-[38px] items-center rounded-xl border border-navy/20 bg-white px-3.5 text-xs font-semibold text-navy"
          >
            {isAr ? "كل العملاء" : "All Leads"}
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl border border-navy/10 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-navy">
            {isAr ? "التحديات والتحفظات المرصودة" : "Identified Concerns"}
          </h2>
          <ul className="mt-3 space-y-1.5 text-xs text-navy/85">
            {concerns.length === 0 ? (
              <li className="text-muted-foreground">—</li>
            ) : (
              concerns.map((c) => (
                <li key={c}>• {isAr ? CONCERN_LABELS[c]?.ar ?? c : CONCERN_LABELS[c]?.en ?? c}</li>
              ))
            )}
          </ul>
        </section>

        <section className="rounded-2xl border border-navy/10 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-navy">
            {isAr ? "المستندات والمعلومات المطلوبة" : "Requested Disclosures"}
          </h2>
          <ul className="mt-3 space-y-1.5 text-xs text-navy/85">
            {docs.length === 0 ? (
              <li className="text-muted-foreground">—</li>
            ) : (
              docs.map((d) => (
                <li key={d}>• {isAr ? DOC_LABELS[d]?.ar ?? d : DOC_LABELS[d]?.en ?? d}</li>
              ))
            )}
          </ul>
        </section>
      </div>

      <AdminLeadEditor
        leadId={lead.id}
        initialStage={lead.stage}
        initialAssignedToId={lead.assignedToId ?? ""}
        initialFollowUp={followUpValue}
        initialNotes={lead.internalNotes ?? ""}
        staffUsers={staffUsers}
        isAr={isAr}
      />

      <section className="rounded-2xl border border-navy/10 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-bold text-navy">
          {isAr ? "سجل الأنشطة والتواصل" : "Activity Timeline"}
        </h2>
        <ul className="mt-3 divide-y divide-navy/5 text-xs">
          {lead.activities.map((act) => (
            <li key={act.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div>
                <p className="font-medium text-navy">{act.summary}</p>
                <p className="text-[11px] text-muted-foreground">
                  {act.actor?.name ?? (isAr ? "النظام" : "System")} · {act.type}
                </p>
              </div>
              <time className="text-[11px] text-muted-foreground">
                {act.createdAt.toISOString().slice(0, 16).replace("T", " ")}
              </time>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
