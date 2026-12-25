import Link from "next/link";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import {
  InspectorForm,
  QaasReportForm,
  QaasRequestForm,
} from "@/components/admin/ecosystem-forms";
import {
  QAAS_RESULT_LABELS,
  QAAS_SERVICE_LABELS,
  QAAS_STATUS_LABELS,
} from "@/lib/ecosystem-labels";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function QualityAsAServicePage() {
  await requireUser();
  const { locale } = await getDictionary();
  const isAr = locale === "ar";
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const [inspectors, requests] = await prisma.$transaction([
    prisma.inspectorProfile.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.qaasInspectionRequest.findMany({
      orderBy: { createdAt: "desc" },
      include: { inspector: { select: { name: true } }, report: true },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/ecosystem" className="inline-flex items-center gap-1 text-xs font-semibold text-navy hover:underline">
          <BackIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isAr ? "منظومة MADAR" : "Ecosystem"}</span>
        </Link>
        <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold text-navy">
          <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          {isAr ? "الجودة كخدمة (Quality as a Service)" : "Quality as a Service (QaaS)"}
        </h1>
        <p className="text-xs text-muted-foreground">
          {isAr
            ? "خدمة فحص جودة مستقلة للأوردرات الداخلية أو الخارجية (غير المنشأة عبر مدار). لا توجد أسعار ثابتة مفروضة؛ التسعير يُضبط إدارياً."
            : "Independent inspection service for internal or external orders."}
        </p>
      </div>

      <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-3">
        <h2 className="text-sm font-bold text-navy">{isAr ? "دليل المفتشين المعتمدين" : "Inspector Directory"}</h2>
        <InspectorForm locale={locale} />
        {inspectors.length > 0 ? (
          <div className="flex flex-wrap gap-2 pt-2 text-xs">
            {inspectors.map((i) => (
              <span key={i.id} className="rounded-full bg-mist px-3 py-1 font-semibold text-navy">
                {i.name} · {i.geographicCoverage} {i.isVerified ? "✓" : ""}
              </span>
            ))}
          </div>
        ) : null}
      </section>

      <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-3">
        <h2 className="text-sm font-bold text-navy">{isAr ? "تقديم طلب فحص جودة مستقل" : "New Inspection Request"}</h2>
        <QaasRequestForm locale={locale} />
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-navy">{isAr ? `طلبات وتقارير الفحص (${requests.length})` : `Inspections (${requests.length})`}</h2>
        {requests.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-navy/20 bg-white p-8 text-center text-xs text-muted-foreground">
            {isAr ? "لا توجد طلبات فحص بعد." : "No inspection requests yet."}
          </p>
        ) : (
          requests.map((r) => (
            <article key={r.id} className="space-y-3 rounded-2xl border border-navy/10 bg-white p-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono font-bold text-navy" dir="ltr">{r.requestCode}</span>
                  <h3 className="text-base font-bold text-navy">
                    {QAAS_SERVICE_LABELS[r.serviceType][locale]} — {r.factoryOrSupplier}
                  </h3>
                  <p className="text-muted-foreground">
                    {r.productCategory} · {r.inspectionLocation} · {r.quantity} {isAr ? "قطعة" : "pcs"}
                    {r.externalOrderRef ? ` · External: ${r.externalOrderRef}` : ""}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 font-bold ${QAAS_STATUS_LABELS[r.status].cls}`}>
                  {QAAS_STATUS_LABELS[r.status][locale]}
                </span>
              </div>

              {r.report ? (
                <div className="rounded-xl bg-mist/50 p-3 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 font-bold ${QAAS_RESULT_LABELS[r.report.result].cls}`}>
                      {QAAS_RESULT_LABELS[r.report.result][locale]}
                    </span>
                    <span className="font-mono font-bold text-navy" dir="ltr">
                      v{r.report.version} · Defect Rate: {r.report.defectRatePct.toString()}%
                    </span>
                  </div>
                  <p className="text-navy">{r.report.findingsSummary}</p>
                  <p className="text-muted-foreground">{isAr ? "اعتماد: " : "Approved by: "}{r.report.approvedByInspectorName}</p>
                </div>
              ) : (
                <QaasReportForm requestId={r.id} defaultQty={r.quantity} locale={locale} />
              )}
            </article>
          ))
        )}
      </section>
    </div>
  );
}
