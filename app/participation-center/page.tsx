import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpenText,
  FileText,
  ShieldCheck,
} from "lucide-react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { TRANSPARENCY_SECTIONS } from "@/lib/diagnostic/catalog";
import { getDictionary } from "@/lib/i18n/server";
import { formatMoneyEgp } from "@/lib/money";
import { getPublishedEducation } from "@/server/services/diagnostic.service";
import { listActiveOrders } from "@/server/services/order.service";

export const dynamic = "force-dynamic";

export default async function ParticipationTransparencyCenterPage() {
  const [{ locale, t }, education, activeOrdersRes] = await Promise.all([
    getDictionary(),
    getPublishedEducation("COMMERCIAL_PARTICIPANT"),
    listActiveOrders(),
  ]);

  const isAr = locale === "ar";
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;
  const activeOrders = activeOrdersRes.ok ? activeOrdersRes.data.slice(0, 6) : [];

  return (
    <div className="flex min-h-dvh flex-col bg-mist/40">
      <Header t={t} locale={locale} />
      <main className="flex-1">
        {/* Hero */}
        <section className="bg-navy text-mist">
          <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-lime/40 bg-lime/10 px-3 py-1 text-xs font-semibold text-lime">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {isAr
                ? "مركز شفافية المشاركة التجارية"
                : "Commercial Participation Transparency Center"}
            </span>
            <h1 className="mt-4 max-w-3xl text-3xl font-bold leading-tight sm:text-4xl">
              {isAr
                ? "افهم كيف تعمل المشاركة التجارية والمخاطر المحتملة قبل اتخاذ أي قرار"
                : "Understand how commercial participation works—and its risks—before deciding"}
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-mist/80 sm:text-base">
              {isAr
                ? "هذا المركز مخصص لتقليل عدم اليقين بالشفافية الكاملة وليس بالوعود. لا نقدم أي عائد مضمون ولا نصف أي مشاركة تجارية بأنها خالية من المخاطر."
                : "Designed to replace uncertainty with transparency, never hype. MADAR makes no guaranteed-return or risk-free claims."}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/diagnose?segment=COMMERCIAL_PARTICIPANT">
                <Button variant="accent" size="lg" className="font-bold">
                  {isAr
                    ? "ابدأ تشخيص التحفظات (5 أسئلة)"
                    : "Take the 5-Question Readiness Check"}
                </Button>
              </Link>
              <Link href="/orders">
                <Button
                  variant="outline"
                  size="lg"
                  className="border-mist/35 text-mist hover:bg-mist/10"
                >
                  {isAr ? "استعرض الأوردرات النشطة" : "Browse Active Orders"}
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Risk Notice Banner */}
        <section className="mx-auto max-w-5xl px-4 pt-8 sm:px-6">
          <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950 sm:p-5 sm:text-sm">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
            <div>
              <p className="font-bold">
                {isAr ? "تنبيه مهم حول المخاطر والشفافية" : "Important Risk & Regulatory Disclosure"}
              </p>
              <p className="mt-1">
                {isAr
                  ? "المشاركة التجارية في أوردرات تصنيع الملابس تنطوي على مخاطر تشغيلية وتجارية تشمل التأخير أو تغيّر التكلفة أو مخاطر الجودة أو تعثر السداد. إرسال طلب إلكتروني لا يُعد عقداً نهائياً؛ وتتم كل التزامات الأطراف عبر عقود موثقة ومراجعة قانونية وتنظيمية مناسبة."
                  : "Commercial participation in apparel orders involves operational and market risks including delays, cost variance, quality issues, or buyer default. Online inquiries are not binding contracts; formal legal review is required before committing."}
              </p>
            </div>
          </div>
        </section>

        {/* 14 Required Transparency Sections */}
        <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
          <h2 className="text-xl font-bold text-navy sm:text-2xl">
            {isAr ? "دليل الشفافية الكامل (14 بنداً أساسياً)" : "Full Transparency Guide (14 Core Sections)"}
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {TRANSPARENCY_SECTIONS.map((sec) => (
              <article
                key={sec.num}
                className="rounded-2xl border border-navy/10 bg-white p-5 shadow-sm"
              >
                <span className="inline-block rounded-lg bg-navy px-2 py-0.5 text-[11px] font-bold text-lime">
                  {sec.num}
                </span>
                <h3 className="mt-3 text-base font-bold text-navy">
                  {isAr ? sec.titleAr : sec.titleEn}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-navy/75 sm:text-sm">
                  {isAr ? sec.bodyAr : sec.bodyEn}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Educational Content Library */}
        <section id="education" className="border-y border-navy/10 bg-white py-10">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="flex items-center gap-2 text-navy">
              <BookOpenText className="h-5 w-5" aria-hidden="true" />
              <h2 className="text-xl font-bold sm:text-2xl">
                {isAr ? "مواد تعليمية لفهم اقتصاديات الأوردرات" : "Educational Materials on Order Economics"}
              </h2>
            </div>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {education.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-navy/10 bg-mist/35 p-5"
                >
                  <h3 className="text-base font-bold text-navy">
                    {isAr ? item.titleAr : item.titleEn}
                  </h3>
                  <p className="mt-1.5 text-xs font-medium text-navy/70">
                    {isAr ? item.summaryAr : item.summaryEn}
                  </p>
                  <p className="mt-3 text-xs leading-relaxed text-navy/85 sm:text-sm">
                    {isAr ? item.bodyAr : item.bodyEn}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Order-Level Authorized Overview */}
        <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-navy sm:text-2xl">
                {isAr ? "نظرة شفافة على الأوردرات النشطة" : "Authorized Live Orders Overview"}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                {isAr
                  ? "الأرقام المعروضة من قاعدة البيانات الفعلية. البيانات المالية السرية والعقود التفصيلية تقتصر على الأطراف المصرح لها."
                  : "Figures pulled directly from the live database. Confidential costs and contracts require authorized access."}
              </p>
            </div>
            <Link
              href="/orders"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-navy hover:underline"
            >
              <span>{isAr ? "عرض جميع الأوردرات" : "View All Orders"}</span>
              <ArrowIcon className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {activeOrders.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-navy/20 bg-white p-8 text-center text-sm text-muted-foreground">
              {isAr
                ? "لا توجد أوردرات نشطة معروضة حالياً."
                : "No active orders are currently published."}
            </div>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {activeOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex flex-col justify-between rounded-2xl border border-navy/10 bg-white p-5 shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono font-semibold text-navy/70">
                        {order.code}
                      </span>
                      <span className="rounded-full bg-navy/10 px-2 py-0.5 font-semibold text-navy">
                        {order.status}
                      </span>
                    </div>
                    <h3 className="mt-2.5 text-sm font-bold text-navy">
                      {isAr ? order.titleAr : order.titleEn}
                    </h3>
                    <dl className="mt-3 space-y-1.5 text-xs text-navy/80">
                      <div className="flex justify-between">
                        <dt className="text-muted-foreground">
                          {isAr ? "الكمية المستهدفة:" : "Target Qty:"}
                        </dt>
                        <dd className="font-semibold">{order.targetQuantity}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted-foreground">
                          {isAr ? "سعر الوحدة (معلن):" : "Stated Unit Price:"}
                        </dt>
                        <dd className="font-semibold">
                          {formatMoneyEgp(order.unitPrice, locale)}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-muted-foreground">
                          {isAr ? "نسبة التقدم (مسجلة):" : "Logged Progress:"}
                        </dt>
                        <dd className="font-semibold">{order.progressPercent}%</dd>
                      </div>
                    </dl>
                  </div>
                  <Link
                    href={`/orders/${order.id}`}
                    className="mt-4 inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-navy px-3 text-xs font-bold text-lime hover:opacity-95"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isAr ? "مراجعة تفاصيل الأوردر" : "Inspect Order Details"}</span>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
      <Footer t={t} year={new Date().getFullYear()} />
    </div>
  );
}
