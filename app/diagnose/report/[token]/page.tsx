import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertCircle,
  BookOpenText,
  CheckCircle2,
  ClipboardList,
  Compass,
  FileSearch,
  Info,
} from "lucide-react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import {
  ReportFollowUpForm,
  ReportRecommendations,
  ReportToolbar,
} from "@/components/diagnostic/report-actions";
import type { ComputedDiagnosticReport, RecommendationItem } from "@/lib/diagnostic/engine";
import { getDictionary } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";
import {
  getPublishedEducation,
  trackDiagnosticEvent,
} from "@/server/services/diagnostic.service";

export const dynamic = "force-dynamic";

export default async function DiagnosticReportPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const [{ locale, t }, { token }] = await Promise.all([
    getDictionary(),
    params,
  ]);
  const isAr = locale === "ar";

  const report = await prisma.diagnosticReport.findUnique({
    where: { shareToken: token },
    include: {
      session: {
        select: { id: true, lead: { select: { id: true, stage: true } } },
      },
    },
  });

  if (!report) {
    notFound();
  }

  // Record view non-destructively
  const isFirstView = !report.viewedAt;
  await prisma.diagnosticReport.update({
    where: { id: report.id },
    data: {
      viewedAt: report.viewedAt ?? new Date(),
      viewCount: { increment: 1 },
    },
  });
  await trackDiagnosticEvent({
    sessionId: report.session.id,
    segment: report.segment,
    eventType: "REPORT_VIEWED",
    metadata: { shareToken: report.shareToken },
  });
  if (isFirstView && report.session.lead?.stage === "DIAGNOSTIC_COMPLETED") {
    await prisma.customerLead.update({
      where: { id: report.session.lead.id },
      data: { stage: "REPORT_VIEWED" },
    });
  }

  const profile = (report.profileJson ?? {}) as ComputedDiagnosticReport["profile"];
  const challenges = (Array.isArray(report.challengesJson) ? report.challengesJson : []) as Array<{ key: string; ar: string; en: string }>;
  const opportunities = (Array.isArray(report.opportunitiesJson) ? report.opportunitiesJson : []) as Array<{ ar: string; en: string }>;
  const missingInfo = (Array.isArray(report.missingInfoJson) ? report.missingInfoJson : []) as Array<{ key: string; ar: string; en: string }>;
  const recommendations = (Array.isArray(report.recommendationsJson) ? report.recommendationsJson : []) as RecommendationItem[];
  const eduItems = await getPublishedEducation(report.segment);

  const readinessLabel =
    profile.readinessLevel === "READY"
      ? isAr
        ? "جاهز لمراجعة فرصة عملية"
        : "Ready to review next step"
      : profile.readinessLevel === "NEEDS_INFO"
        ? isAr
          ? "يحتاج معلومات ومراجعة أولاً"
          : "Needs disclosures & review first"
        : isAr
          ? "مرحلة استكشاف"
          : "Exploratory stage";

  return (
    <div className="flex min-h-dvh flex-col bg-mist/40">
      <Header t={t} locale={locale} />
      <main className="flex-1">
        <section className="bg-navy text-mist">
          <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-lime" dir="ltr">
                  {report.shareToken}
                </p>
                <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
                  {isAr ? report.titleAr : report.titleEn}
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-mist/80">
                  {isAr ? report.summaryAr : report.summaryEn}
                </p>
              </div>
              <ReportToolbar isAr={isAr} />
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-mist/15 bg-mist/5 p-3.5">
                <p className="text-[11px] text-mist/65">
                  {isAr ? "نسبة اكتمال الإجابات" : "Response Completeness"}
                </p>
                <p className="mt-1 text-xl font-bold text-lime">
                  {profile.completenessPercent ?? 0}%
                </p>
              </div>
              <div className="rounded-2xl border border-mist/15 bg-mist/5 p-3.5">
                <p className="text-[11px] text-mist/65">
                  {isAr ? "التقييم المرحلي" : "Stage Assessment"}
                </p>
                <p className="mt-1 text-sm font-bold text-mist">{readinessLabel}</p>
              </div>
              <div className="col-span-2 rounded-2xl border border-mist/15 bg-mist/5 p-3.5 sm:col-span-1">
                <p className="text-[11px] text-mist/65">
                  {isAr ? "تحديات / تحفظات مرصودة" : "Identified Points"}
                </p>
                <p className="mt-1 text-xl font-bold text-mist">
                  {challenges.length}
                </p>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
          {/* Challenges & Missing Info */}
          <div className="grid gap-4 md:grid-cols-2">
            <section className="rounded-2xl border border-navy/10 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-navy">
                <AlertCircle className="h-5 w-5 text-amber-600" aria-hidden="true" />
                <h2 className="text-base font-bold">
                  {isAr ? "التحديات والتحفظات المحددة" : "Identified Challenges"}
                </h2>
              </div>
              {challenges.length === 0 ? (
                <p className="mt-3 text-xs text-muted-foreground">
                  {isAr
                    ? "لم تُسجل تحفظات حرجة في إجاباتك الحالية."
                    : "No critical concerns flagged in your current answers."}
                </p>
              ) : (
                <ul className="mt-3 space-y-2 text-sm text-navy/85">
                  {challenges.map((c) => (
                    <li key={c.key} className="flex items-start gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                      <span>{isAr ? c.ar : c.en}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-navy/10 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-navy">
                <FileSearch className="h-5 w-5 text-navy" aria-hidden="true" />
                <h2 className="text-base font-bold">
                  {isAr ? "المعلومات والمستندات المطلوب مراجعتها" : "Information to Review"}
                </h2>
              </div>
              {missingInfo.length === 0 ? (
                <p className="mt-3 text-xs text-muted-foreground">
                  {isAr
                    ? "يُنصح دائماً بمراجعة المواصفات والتكاليف التفصيلية قبل أي اعتماد."
                    : "Always review full technical specs and itemized costs before approval."}
                </p>
              ) : (
                <ul className="mt-3 space-y-2 text-sm text-navy/85">
                  {missingInfo.map((d) => (
                    <li key={d.key} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-navy/60" aria-hidden="true" />
                      <span>{isAr ? d.ar : d.en}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Opportunities */}
          {opportunities.length > 0 ? (
            <section className="rounded-2xl border border-navy/10 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-navy">
                <Compass className="h-5 w-5 text-navy" aria-hidden="true" />
                <h2 className="text-base font-bold">
                  {isAr ? "خطوات وفرص عملية مقترحة" : "Practical Opportunities"}
                </h2>
              </div>
              <ul className="mt-3 space-y-2 text-sm text-navy/85">
                {opportunities.map((op, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-lime" />
                    <span>{isAr ? op.ar : op.en}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {/* Service Matching Recommendations */}
          <section>
            <h2 className="mb-4 text-lg font-bold text-navy">
              {isAr ? "الخطوات والخدمات المناسبة في مدار" : "Matched MADAR Services"}
            </h2>
            <ReportRecommendations
              shareToken={report.shareToken}
              recommendations={recommendations}
              isAr={isAr}
            />
          </section>

          {/* Educational Pathway */}
          {eduItems.length > 0 ? (
            <section>
              <div className="mb-3 flex items-center gap-2 text-navy">
                <BookOpenText className="h-5 w-5" aria-hidden="true" />
                <h2 className="text-lg font-bold">
                  {isAr ? "محتوى توضيحي موصى به لك" : "Recommended Educational Reading"}
                </h2>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {eduItems.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-navy/10 bg-white p-4 shadow-sm"
                  >
                    <h3 className="text-sm font-bold text-navy">
                      {isAr ? item.titleAr : item.titleEn}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                      {isAr ? item.summaryAr : item.summaryEn}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-navy/80">
                      {isAr ? item.bodyAr : item.bodyEn}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {/* Customer-provided answers breakdown */}
          {Array.isArray(profile.customerAnswers) && profile.customerAnswers.length > 0 ? (
            <section className="rounded-2xl border border-navy/10 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-navy">
                <ClipboardList className="h-5 w-5" aria-hidden="true" />
                <h2 className="text-base font-bold">
                  {isAr ? "ملخص إجاباتك (بيانات أدخلتها بنفسك)" : "Your Responses (Customer-Provided)"}
                </h2>
              </div>
              <dl className="mt-4 divide-y divide-navy/10 text-xs">
                {profile.customerAnswers.map((ans) => (
                  <div key={ans.code} className="py-3">
                    <dt className="font-semibold text-navy">
                      {isAr ? ans.questionAr : ans.questionEn}
                    </dt>
                    <dd className="mt-1 text-muted-foreground">
                      {(isAr ? ans.valuesAr : ans.valuesEn).join(" · ") || "—"}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          {/* Methodology & Honesty Disclaimer */}
          <section className="rounded-2xl border border-navy/15 bg-navy/5 p-4 text-xs leading-relaxed text-navy/85">
            <div className="flex items-start gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-navy" aria-hidden="true" />
              <p>
                {isAr ? report.methodologyNoteAr : report.methodologyNoteEn}
              </p>
            </div>
          </section>

          {/* Optional Consent-Gated Follow-Up Form */}
          <ReportFollowUpForm
            shareToken={report.shareToken}
            isParticipant={report.segment === "COMMERCIAL_PARTICIPANT"}
            isAr={isAr}
          />

          <div className="flex justify-center pb-4 print:hidden">
            <Link
              href="/diagnose"
              className="text-xs font-semibold text-navy underline underline-offset-4 hover:opacity-80"
            >
              {isAr ? "إجراء تشخيص جديد" : "Start a new diagnostic"}
            </Link>
          </div>
        </div>
      </main>
      <Footer t={t} year={new Date().getFullYear()} />
    </div>
  );
}
