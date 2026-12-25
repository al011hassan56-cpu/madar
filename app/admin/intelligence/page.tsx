import Link from "next/link";
import {
  BarChart3,
  Settings,
  ShieldAlert,
  Users,
} from "lucide-react";
import { redirect } from "next/navigation";
import { requireStaffWithPermission } from "@/lib/auth";
import {
  CONCERN_LABELS,
  DOC_LABELS,
  LEAD_STAGE_LABELS,
  LEAD_STAGE_ORDER,
  SEGMENT_META,
} from "@/lib/diagnostic/catalog";
import { getDictionary } from "@/lib/i18n/server";
import { getCustomerIntelligenceOverview } from "@/server/services/diagnostic.service";

export const dynamic = "force-dynamic";

export default async function AdminIntelligencePage() {
  const access = await requireStaffWithPermission("canView");
  if (!access.allowed) redirect("/dashboard");
  const [{ locale }, overview] = await Promise.all([
    getDictionary(),
    getCustomerIntelligenceOverview(),
  ]);
  const isAr = locale === "ar";
  const { funnel } = overview;

  const pct = (v: number | null) => (v === null ? "—" : `${v}%`);

  const kpis = [
    { label: isAr ? "زيارات التشخيص" : "Visits", value: funnel.visits },
    { label: isAr ? "بدأ التشخيص" : "Starts", value: funnel.starts },
    { label: isAr ? "أكمل التشخيص" : "Completed", value: funnel.completed },
    { label: isAr ? "معدل الإكمال" : "Completion Rate", value: pct(funnel.completionRate) },
    { label: isAr ? "مشاهدات التقارير" : "Report Views", value: funnel.reportViews },
    { label: isAr ? "نقرات التوصيات (CTA)" : "CTA Clicks", value: funnel.ctaClicks },
    { label: isAr ? "عملاء مؤهلون" : "Qualified Leads", value: funnel.qualifiedLeads },
    { label: isAr ? "طلبات خدمة" : "Service Requests", value: funnel.serviceRequests },
    { label: isAr ? "اهتمام مشاركة" : "Participation Interests", value: funnel.participationInterests },
    { label: isAr ? "طلبات مشاركة مسجلة" : "Participation Requests", value: funnel.confirmedParticipations },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy">
            MADAR Customer Intelligence
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isAr
              ? "تحليل فعلي لمسار التشخيص وتأهيل العملاء وتحفظات المشاركة التجارية (بدون أرقام تقديرية أو مفبركة)."
              : "Live diagnostic funnel, lead qualification, and commercial participation concern analytics."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/intelligence/leads"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-navy px-4 text-xs font-bold text-lime"
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? "إدارة العملاء المحتملين" : "Manage Leads"}</span>
          </Link>
          <Link
            href="/admin/intelligence/config"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-navy/20 bg-white px-4 text-xs font-semibold text-navy hover:bg-mist/40"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? "إعداد الأسئلة" : "Configure Questions"}</span>
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="rounded-2xl border border-navy/10 bg-white p-4 shadow-sm"
          >
            <p className="text-[11px] text-muted-foreground">{k.label}</p>
            <p className="mt-1.5 text-2xl font-bold text-navy">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Funnel Rates */}
      <section className="rounded-2xl border border-navy/10 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 text-navy">
          <BarChart3 className="h-5 w-5" aria-hidden="true" />
          <h2 className="text-base font-bold">
            {isAr ? "معدلات التحويل الفعلية (النسبة من المرحلة السابقة)" : "Actual Funnel Conversion Rates"}
          </h2>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            { label: isAr ? "إكمال التشخيص" : "Completion", val: pct(funnel.completionRate) },
            { label: isAr ? "تفاعل مع التقرير" : "Report Engagement", val: pct(funnel.reportEngagementRate) },
            { label: isAr ? "تحويل نقر CTA" : "CTA Click Rate", val: pct(funnel.ctaConversionRate) },
            { label: isAr ? "نسبة التأهيل" : "Qualified Rate", val: pct(funnel.qualifiedRate) },
            { label: isAr ? "طلب خدمة بعد النقر" : "Service Conv.", val: pct(funnel.serviceConversionRate) },
          ].map((m) => (
            <div key={m.label} className="rounded-xl bg-mist/40 p-3 text-center">
              <p className="text-[11px] text-muted-foreground">{m.label}</p>
              <p className="mt-1 text-lg font-bold text-navy">{m.val}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground">
          {isAr
            ? "الرمز (—) يعني عدم توفر بيانات كافية (المقام = 0) لتجنب عرض نسب مضللة."
            : '"—" indicates zero denominator (insufficient event data yet).'}
        </p>
      </section>

      {/* Segment Breakdown */}
      <section className="overflow-x-auto rounded-2xl border border-navy/10 bg-white p-5 shadow-sm">
        <h2 className="text-base font-bold text-navy">
          {isAr ? "الأداء والتحديات حسب شريحة العملاء (6 شرائح)" : "Performance & Challenges by Segment"}
        </h2>
        <table className="mt-4 w-full min-w-[700px] text-start text-xs">
          <thead>
            <tr className="border-b border-navy/10 text-muted-foreground">
              <th className="py-2.5 text-start font-semibold">{isAr ? "الشريحة" : "Segment"}</th>
              <th className="py-2.5 text-center font-semibold">{isAr ? "بدأ" : "Starts"}</th>
              <th className="py-2.5 text-center font-semibold">{isAr ? "مكتمل" : "Done"}</th>
              <th className="py-2.5 text-center font-semibold">{isAr ? "العملاء" : "Leads"}</th>
              <th className="py-2.5 text-center font-semibold">{isAr ? "تحويل" : "Conv."}</th>
              <th className="py-2.5 text-start font-semibold">{isAr ? "أبرز التحديات المرصودة" : "Top Challenges"}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/5">
            {overview.segmentBreakdown.map((row) => (
              <tr key={row.segment}>
                <td className="py-3 font-semibold text-navy">
                  {isAr
                    ? SEGMENT_META[row.segment].labelAr
                    : SEGMENT_META[row.segment].labelEn}
                </td>
                <td className="py-3 text-center">{row.starts}</td>
                <td className="py-3 text-center">{row.completed}</td>
                <td className="py-3 text-center">{row.leads}</td>
                <td className="py-3 text-center">{pct(row.conversionRate)}</td>
                <td className="py-3 text-muted-foreground">
                  {row.topConcerns.length === 0
                    ? "—"
                    : row.topConcerns
                        .map((c) => `${isAr ? CONCERN_LABELS[c.key]?.ar ?? c.key : CONCERN_LABELS[c.key]?.en ?? c.key} (${c.count})`)
                        .join(" · ")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Commercial Participant Insights */}
      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl border border-navy/10 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-navy">
            <ShieldAlert className="h-5 w-5 text-amber-600" aria-hidden="true" />
            <h2 className="text-base font-bold">
              {isAr ? "أكثر تحفظات المشاركين التجاريين" : "Top Participant Concerns"}
            </h2>
          </div>
          {overview.commercialParticipantInsights.concerns.length === 0 ? (
            <p className="mt-3 text-xs text-muted-foreground">
              {isAr ? "لا توجد بيانات بعد." : "No responses recorded yet."}
            </p>
          ) : (
            <ul className="mt-3 space-y-2 text-xs">
              {overview.commercialParticipantInsights.concerns.map((c) => (
                <li key={c.key} className="flex items-center justify-between rounded-lg bg-mist/40 px-3 py-2">
                  <span>{isAr ? CONCERN_LABELS[c.key]?.ar ?? c.key : CONCERN_LABELS[c.key]?.en ?? c.key}</span>
                  <span className="font-bold text-navy">{c.count}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-navy/10 bg-white p-5 shadow-sm">
          <h2 className="text-base font-bold text-navy">
            {isAr ? "أكثر المستندات طلباً قبل المشاركة" : "Most Requested Disclosures"}
          </h2>
          {overview.commercialParticipantInsights.requestedDocs.length === 0 ? (
            <p className="mt-3 text-xs text-muted-foreground">
              {isAr ? "لا توجد بيانات بعد." : "No responses recorded yet."}
            </p>
          ) : (
            <ul className="mt-3 space-y-2 text-xs">
              {overview.commercialParticipantInsights.requestedDocs.map((d) => (
                <li key={d.key} className="flex items-center justify-between rounded-lg bg-mist/40 px-3 py-2">
                  <span>{isAr ? DOC_LABELS[d.key]?.ar ?? d.key : DOC_LABELS[d.key]?.en ?? d.key}</span>
                  <span className="font-bold text-navy">{d.count}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Stage Distribution */}
      <section className="rounded-2xl border border-navy/10 bg-white p-5 shadow-sm">
        <h2 className="text-base font-bold text-navy">
          {isAr ? "توزيع العملاء المحتملين حسب المرحلة" : "Lead Pipeline Distribution"}
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
          {LEAD_STAGE_ORDER.map((stage) => (
            <Link
              key={stage}
              href={`/admin/intelligence/leads?stage=${stage}`}
              className="rounded-xl border border-navy/10 p-3 transition-colors hover:bg-mist/40"
            >
              <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${LEAD_STAGE_LABELS[stage].tone}`}>
                {isAr ? LEAD_STAGE_LABELS[stage].ar : LEAD_STAGE_LABELS[stage].en}
              </span>
              <p className="mt-2 text-lg font-bold text-navy">
                {overview.leadsByStage[stage] ?? 0}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
