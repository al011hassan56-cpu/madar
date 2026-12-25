import Link from "next/link";
import { Briefcase, Boxes, Factory, Handshake } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { WHOLESALE_STATUS_LABELS } from "@/lib/ecosystem-labels";
import { getDictionary } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function PublicTradePage() {
  const { locale, t } = await getDictionary();
  const isAr = locale === "ar";

  const [opportunities, activeOrdersCount, factoriesCount] = await prisma.$transaction([
    prisma.wholesaleOpportunity.findMany({
      where: { status: { in: ["OPEN", "THRESHOLD_REACHED"] } },
      orderBy: { createdAt: "desc" },
      take: 12,
      // Strictly NO buyer identities or confidential terms exposed publicly!
      select: {
        id: true,
        code: true,
        title: true,
        productCategory: true,
        minViableQty: true,
        confirmedQty: true,
        expectedDeliveryWindow: true,
        status: true,
      },
    }),
    prisma.order.count({
      where: { isArchived: false, status: { notIn: ["CANCELLED", "COMPLETED"] } },
    }),
    prisma.factory.count(),
  ]);

  return (
    <PageShell locale={locale} t={t}>
      <section className="bg-navy text-mist">
        <div className="mx-auto max-w-6xl space-y-5 px-4 py-14 sm:px-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-lime/40 bg-lime/10 px-3 py-1 text-xs font-bold text-lime">
            <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
            MADAR TRADE
          </div>
          <h1 className="max-w-3xl text-3xl font-bold sm:text-4xl">
            {isAr
              ? "إدارة الطلبات التجارية والتصنيع الجماعي والتوريد"
              : "Commercial Orders, Collective Demand & Wholesale Supply"}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-mist/80 sm:text-base">
            {isAr
              ? "نربط أصحاب البراندات والتجار بشبكة المصانع والورش المعتمدة، عبر تسعير شفاف، ومراحل تنفيذ موثّقة."
              : "Connecting brands and wholesale buyers with vetted factories through structured costing and transparent execution."}
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link href="/request-manufacturing">
              <Button variant="accent" size="lg" className="font-bold">
                {isAr ? "اطلب تصنيع منتجك" : "Request Manufacturing"}
              </Button>
            </Link>
            <Link href="/orders">
              <Button variant="outline" size="lg" className="border-mist/30 text-mist hover:bg-mist/10">
                {isAr ? "استكشف الأوردرات المتاحة" : "Explore Available Orders"}
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-navy/10 bg-white p-5">
            <Boxes className="h-5 w-5 text-navy" aria-hidden="true" />
            <p className="mt-3 text-2xl font-bold text-navy" dir="ltr">{activeOrdersCount}</p>
            <p className="text-xs text-muted-foreground">{isAr ? "أوردرات نشطة حالياً" : "Active Orders"}</p>
          </div>
          <div className="rounded-2xl border border-navy/10 bg-white p-5">
            <Factory className="h-5 w-5 text-navy" aria-hidden="true" />
            <p className="mt-3 text-2xl font-bold text-navy" dir="ltr">{factoriesCount}</p>
            <p className="text-xs text-muted-foreground">{isAr ? "مصانع وورش مسجلة" : "Registered Factories"}</p>
          </div>
          <div className="rounded-2xl border border-navy/10 bg-white p-5">
            <Handshake className="h-5 w-5 text-navy" aria-hidden="true" />
            <p className="mt-3 text-2xl font-bold text-navy" dir="ltr">{opportunities.length}</p>
            <p className="text-xs text-muted-foreground">{isAr ? "فرص تجميع جملة مفتوحة" : "Open Wholesale Opportunities"}</p>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-bold text-navy">
            {isAr ? "فرص تجميع الطلب بالجملة المفتوحة" : "Open Wholesale Demand Opportunities"}
          </h2>
          {opportunities.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-navy/20 bg-white p-10 text-center text-sm text-muted-foreground">
              {isAr
                ? "لا توجد فرص جملة مفتوحة حالياً. يمكنك إرسال طلب تصنيع مخصص مباشرةً."
                : "No open wholesale opportunities right now."}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {opportunities.map((opp) => {
                const pct =
                  opp.minViableQty > 0
                    ? Math.min(100, Math.floor((opp.confirmedQty * 100) / opp.minViableQty))
                    : 0;
                return (
                  <article key={opp.id} className="space-y-3 rounded-2xl border border-navy/10 bg-white p-5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-navy" dir="ltr">{opp.code}</span>
                      <span className={`rounded-full px-2.5 py-0.5 font-bold ${WHOLESALE_STATUS_LABELS[opp.status].cls}`}>
                        {WHOLESALE_STATUS_LABELS[opp.status][locale]}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-navy">{opp.title}</h3>
                    <p className="text-muted-foreground">{opp.productCategory}</p>
                    <div className="space-y-1">
                      <div className="flex justify-between font-semibold text-navy">
                        <span>{isAr ? "تقدم التجميع" : "Demand Progress"}</span>
                        <span dir="ltr">{opp.confirmedQty}/{opp.minViableQty} ({pct}%)</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-navy/10">
                        <div className="h-full rounded-full bg-lime" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <Link href="/request-manufacturing" className="block pt-1">
                      <Button variant="primary" size="sm" className="w-full">
                        {isAr ? "اطلب الانضمام أو التصنيع" : "Inquire Now"}
                      </Button>
                    </Link>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </PageShell>
  );
}
