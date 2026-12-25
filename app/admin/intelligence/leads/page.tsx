import Link from "next/link";
import type { DiagnosticSegment, LeadStage } from "@prisma/client";
import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import { redirect } from "next/navigation";
import { requireStaffWithPermission } from "@/lib/auth";
import {
  LEAD_STAGE_LABELS,
  LEAD_STAGE_ORDER,
  SEGMENT_META,
  SEGMENT_ORDER,
} from "@/lib/diagnostic/catalog";
import { getDictionary } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminIntelligenceLeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; segment?: string; stage?: string }>;
}) {
  const access = await requireStaffWithPermission("canView");
  if (!access.allowed) redirect("/dashboard");
  const [{ locale }, params] = await Promise.all([getDictionary(), searchParams]);
  const isAr = locale === "ar";
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  const q = params.q?.trim() ?? "";
  const seg = SEGMENT_ORDER.includes(params.segment as DiagnosticSegment)
    ? (params.segment as DiagnosticSegment)
    : undefined;
  const stage = LEAD_STAGE_ORDER.includes(params.stage as LeadStage)
    ? (params.stage as LeadStage)
    : undefined;

  const leads = await prisma.customerLead.findMany({
    where: {
      ...(seg ? { segment: seg } : {}),
      ...(stage ? { stage } : {}),
      ...(q
        ? {
            OR: [
              { fullName: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
              { phone: { contains: q, mode: "insensitive" } },
              { companyName: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      assignedTo: { select: { name: true } },
      session: { select: { report: { select: { shareToken: true } } } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy">
            {isAr ? "إدارة العملاء المحتملين (Leads)" : "Diagnostic Leads Management"}
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {isAr ? `إجمالي النتائج: ${leads.length}` : `Showing ${leads.length} lead(s)`}
          </p>
        </div>
        <Link
          href="/admin/intelligence"
          className="text-xs font-semibold text-navy underline underline-offset-4"
        >
          {isAr ? "العودة للتحليلات" : "Back to Analytics"}
        </Link>
      </div>

      {/* Filters */}
      <form className="grid gap-3 rounded-2xl border border-navy/10 bg-white p-4 shadow-sm sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder={isAr ? "بحث بالاسم، الهاتف، البريد، الشركة..." : "Search name, phone, email..."}
            className="min-h-[42px] w-full rounded-xl border border-navy/15 ps-9 pe-3 text-xs outline-none focus:border-navy"
          />
        </div>
        <select
          name="segment"
          defaultValue={seg ?? ""}
          className="min-h-[42px] rounded-xl border border-navy/15 px-3 text-xs outline-none focus:border-navy"
        >
          <option value="">{isAr ? "كل الشرائح" : "All segments"}</option>
          {SEGMENT_ORDER.map((s) => (
            <option key={s} value={s}>
              {isAr ? SEGMENT_META[s].labelAr : SEGMENT_META[s].labelEn}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <select
            name="stage"
            defaultValue={stage ?? ""}
            className="min-h-[42px] flex-1 rounded-xl border border-navy/15 px-3 text-xs outline-none focus:border-navy"
          >
            <option value="">{isAr ? "كل المراحل" : "All stages"}</option>
            {LEAD_STAGE_ORDER.map((st) => (
              <option key={st} value={st}>
                {isAr ? LEAD_STAGE_LABELS[st].ar : LEAD_STAGE_LABELS[st].en}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="min-h-[42px] rounded-xl bg-navy px-4 text-xs font-bold text-lime"
          >
            {isAr ? "تصفية" : "Filter"}
          </button>
        </div>
      </form>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-navy/10 bg-white shadow-sm">
        <table className="w-full min-w-[780px] text-start text-xs">
          <thead>
            <tr className="border-b border-navy/10 bg-mist/40 text-muted-foreground">
              <th className="p-3 text-start font-semibold">{isAr ? "العميل" : "Lead"}</th>
              <th className="p-3 text-start font-semibold">{isAr ? "الشريحة" : "Segment"}</th>
              <th className="p-3 text-start font-semibold">{isAr ? "المرحلة" : "Stage"}</th>
              <th className="p-3 text-center font-semibold">{isAr ? "الجاهزية" : "Readiness"}</th>
              <th className="p-3 text-start font-semibold">{isAr ? "موافقة التواصل" : "Consent"}</th>
              <th className="p-3 text-start font-semibold">{isAr ? "المسؤول" : "Assigned"}</th>
              <th className="p-3 text-end font-semibold">{isAr ? "عرض" : "View"}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/5">
            {leads.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-muted-foreground">
                  {isAr ? "لا توجد سجلات مطابقة." : "No matching leads found."}
                </td>
              </tr>
            ) : (
              leads.map((lead) => (
                <tr key={lead.id} className="hover:bg-mist/20">
                  <td className="p-3">
                    <p className="font-semibold text-navy">
                      {lead.fullName || (isAr ? "زائر تشخيص مجهول" : "Anonymous Diagnostic")}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {lead.phone || lead.email || "—"}
                    </p>
                  </td>
                  <td className="p-3">
                    {isAr
                      ? SEGMENT_META[lead.segment].labelAr
                      : SEGMENT_META[lead.segment].labelEn}
                  </td>
                  <td className="p-3">
                    <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${LEAD_STAGE_LABELS[lead.stage].tone}`}>
                      {isAr ? LEAD_STAGE_LABELS[lead.stage].ar : LEAD_STAGE_LABELS[lead.stage].en}
                    </span>
                  </td>
                  <td className="p-3 text-center font-medium">{lead.readinessLevel}</td>
                  <td className="p-3">
                    {lead.consentFollowUp
                      ? isAr ? "موافق" : "Yes"
                      : isAr ? "لم يوافق بعد" : "No"}
                  </td>
                  <td className="p-3 text-muted-foreground">
                    {lead.assignedTo?.name ?? "—"}
                  </td>
                  <td className="p-3 text-end">
                    <Link
                      href={`/admin/intelligence/leads/${lead.id}`}
                      className="inline-flex items-center gap-1 font-bold text-navy hover:underline"
                    >
                      <span>{isAr ? "تفاصيل" : "Details"}</span>
                      <ArrowIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
