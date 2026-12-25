import Link from "next/link";
import type { DiagnosticSegment } from "@prisma/client";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { DiagnosticWizard } from "@/components/diagnostic/diagnostic-wizard";
import { SEGMENT_ORDER } from "@/lib/diagnostic/catalog";
import { getDictionary } from "@/lib/i18n/server";
import { getAllDiagnosticQuestions } from "@/server/services/diagnostic.service";

export const dynamic = "force-dynamic";

export default async function DiagnosePage({
  searchParams,
}: {
  searchParams: Promise<{ segment?: string }>;
}) {
  const [{ locale, t }, params, questions] = await Promise.all([
    getDictionary(),
    searchParams,
    getAllDiagnosticQuestions(),
  ]);

  const isAr = locale === "ar";
  const rawSeg = params.segment?.toUpperCase() as DiagnosticSegment | undefined;
  const initialSegment =
    rawSeg && SEGMENT_ORDER.includes(rawSeg) ? rawSeg : null;
  const activeQuestions = questions.filter((q) => q.isActive);
  const isParticipantJourney = initialSegment === "COMMERCIAL_PARTICIPANT";

  return (
    <div className="flex min-h-dvh flex-col bg-mist/40">
      <Header t={t} locale={locale} />
      <main className="flex-1">
        <section className="bg-navy text-mist">
          <div className="mx-auto max-w-4xl px-4 py-10 text-center sm:px-6 sm:py-14">
            <span className="inline-block rounded-full border border-lime/40 bg-lime/10 px-3 py-1 text-xs font-semibold text-lime">
              {isAr ? "تشخيص احتياجاتك مجاناً · 5 أسئلة" : "Free 5-Question Diagnostic"}
            </span>
            <h1 className="mt-4 text-2xl font-bold leading-tight sm:text-3xl">
              {isParticipantJourney
                ? isAr
                  ? "عايز تشارك في أوردرات إنتاج ملابس، لكن عندك تحفظات؟"
                  : "Considering commercial participation in apparel orders, with questions?"
                : isAr
                  ? "نفهم وضعك أولاً قبل أن نوصي بأي خدمة"
                  : "We diagnose first, educate second, and recommend what fits"}
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-mist/80 sm:text-base">
              {isParticipantJourney
                ? isAr
                  ? "جاوب على 5 أسئلة واعرف إيه المعلومات والمستندات اللي محتاج تفهمها قبل اتخاذ قرار المشاركة التجارية."
                  : "Answer 5 questions to see the exact information and disclosures to review before deciding."
                : isAr
                  ? "أجب على 5 أسئلة سريعة لتحصل فوراً على تقرير تشخيصي واضح يحدد التحديات والمعلومات المطلوبة وأنسب خطوة عملية في مدار."
                  : "Answer 5 quick questions for an immediate structured report matching your real situation to MADAR services."}
            </p>
            {isParticipantJourney ? (
              <div className="mt-4">
                <Link
                  href="/participation-center"
                  className="text-xs font-semibold text-lime underline underline-offset-4 hover:opacity-90"
                >
                  {isAr
                    ? "أو انتقل مباشرة إلى مركز شفافية المشاركة التجارية"
                    : "Or jump directly to the Transparency Center"}
                </Link>
              </div>
            ) : null}
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
          <DiagnosticWizard
            allQuestions={activeQuestions}
            initialSegment={initialSegment}
            locale={locale}
          />
        </section>
      </main>
      <Footer t={t} year={new Date().getFullYear()} />
    </div>
  );
}
