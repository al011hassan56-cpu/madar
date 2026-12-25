import Link from "next/link";
import { Briefcase, FileSpreadsheet, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { decimalLikeToString, formatMoneyEgp, sumMoneyStrings } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import {
  QUOTE_STATUS_LABELS,
  TRADE_STAGE_LABELS,
  TRADE_STAGES,
} from "@/lib/trade-production";

export const dynamic = "force-dynamic";

export default async function MadarTradeHubPage() {
  await requireUser();
  const { locale } = await getDictionary();
  const isAr = locale === "ar";

  const [customersCount, inquiries, quotes, orders] = await prisma.$transaction([
    prisma.customer.count(),
    prisma.tradeInquiry.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      include: {
        customer: { select: { name: true } },
        quotes: { orderBy: { createdAt: "desc" }, take: 1, select: { id: true, quoteCode: true, status: true, totalOrderValue: true } },
      },
    }),
    prisma.tradeQuote.findMany({
      select: { status: true, totalOrderValue: true },
    }),
    prisma.order.findMany({
      where: { isArchived: false },
      select: { id: true, code: true, titleAr: true, tradeStage: true, totalBudget: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  const pendingQuotes = quotes.filter((q) => ["DRAFT", "SENT", "NEGOTIATING"].includes(q.status)).length;
  const approvedQuotes = quotes.filter((q) => q.status === "APPROVED").length;
  const totalOrdersValue = sumMoneyStrings(orders.map((o) => decimalLikeToString(o.totalBudget)));

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl bg-navy p-5 text-mist sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-lime text-navy">
            <Briefcase className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[11px] font-bold tracking-wide text-lime">MADAR TRADE</p>
            <h1 className="text-xl font-bold sm:text-2xl">
              {isAr ? "إدارة الأعمال التجارية والعملاء والعروض" : "Commercial & Order Management"}
            </h1>
            <p className="mt-1 text-xs text-mist/80">
              {isAr
                ? "استقبال الطلبات، التسعير وإصدار عروض الأسعار، وتحويلها تلقائياً إلى أوردرات إنتاج."
                : "Receive inquiries, issue quotes, and convert approved deals straight into production orders."}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/trade/customers">
            <Button variant="outline" size="sm" className="border-mist/30 text-mist hover:bg-mist/10">
              <Users className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? "العملاء" : "Customers"}</span>
            </Button>
          </Link>
          <Link href="/admin/trade/inquiries">
            <Button variant="accent" size="sm" className="font-bold">
              <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? "الطلبات وعروض الأسعار" : "Inquiries & Quotes"}</span>
            </Button>
          </Link>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-navy/10 bg-white p-4">
          <p className="text-xs text-muted-foreground">{isAr ? "إجمالي العملاء" : "Customers"}</p>
          <p className="mt-1.5 text-2xl font-bold text-navy" dir="ltr">{customersCount}</p>
        </div>
        <div className="rounded-xl border border-navy/10 bg-white p-4">
          <p className="text-xs text-muted-foreground">{isAr ? "طلبات التصنيع النشطة" : "Active Inquiries"}</p>
          <p className="mt-1.5 text-2xl font-bold text-navy" dir="ltr">{inquiries.length}</p>
        </div>
        <div className="rounded-xl border border-navy/10 bg-white p-4">
          <p className="text-xs text-muted-foreground">{isAr ? "عروض معلّقة / معتمدة" : "Pending / Approved Quotes"}</p>
          <p className="mt-1.5 text-2xl font-bold text-navy" dir="ltr">{pendingQuotes} / {approvedQuotes}</p>
        </div>
        <div className="rounded-xl border border-navy/10 bg-white p-4">
          <p className="text-xs text-muted-foreground">{isAr ? "قيمة الأوردرات المسجلة" : "Orders Pipeline Value"}</p>
          <p className="mt-1.5 text-lg font-bold text-navy" dir="ltr">{formatMoneyEgp(totalOrdersValue, locale)}</p>
        </div>
      </div>

      {/* 11-Stage Trade Pipeline Overview */}
      <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-3">
        <h2 className="text-base font-bold text-navy">
          {isAr ? "مراحل المتابعة التجارية للأوردرات والطلبات" : "11-Stage Commercial Pipeline"}
        </h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {TRADE_STAGES.map((st) => {
            const cnt =
              inquiries.filter((i) => !i.convertedOrderId && i.stage === st).length +
              orders.filter((o) => o.tradeStage === st).length;
            return (
              <div key={st} className="rounded-xl border border-navy/10 bg-mist/40 p-3 text-xs">
                <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${TRADE_STAGE_LABELS[st].cls}`}>
                  {TRADE_STAGE_LABELS[st][locale]}
                </span>
                <p className="mt-2 text-lg font-bold text-navy" dir="ltr">{cnt}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Inquiries */}
      <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-navy">
            {isAr ? "أحدث طلبات التصنيع والتوريد" : "Recent Manufacturing Inquiries"}
          </h2>
          <Link href="/admin/trade/inquiries" className="text-xs font-semibold text-navy underline">
            {isAr ? "إدارة الكل" : "Manage All"}
          </Link>
        </div>
        {inquiries.length === 0 ? (
          <p className="py-8 text-center text-xs text-muted-foreground">
            {isAr ? "لا توجد طلبات مسجلة بعد. ابدأ بإضافة عميل ثم تسجيل طلب تصنيع." : "No inquiries recorded yet."}
          </p>
        ) : (
          <div className="divide-y divide-navy/10 text-xs">
            {inquiries.slice(0, 10).map((inq) => {
              const latestQuote = inq.quotes[0];
              return (
                <div key={inq.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-navy" dir="ltr">{inq.code}</span>
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${TRADE_STAGE_LABELS[inq.stage].cls}`}>
                        {TRADE_STAGE_LABELS[inq.stage][locale]}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-navy">{inq.productName}</p>
                    <p className="text-muted-foreground">{inq.customer.name} · {inq.quantity} {isAr ? "قطعة" : "pcs"}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {latestQuote ? (
                      <Link href={`/admin/trade/quotes/${latestQuote.id}`}>
                        <Button variant="outline" size="sm">
                          {latestQuote.quoteCode} · {QUOTE_STATUS_LABELS[latestQuote.status][locale]}
                        </Button>
                      </Link>
                    ) : null}
                    {inq.convertedOrderId ? (
                      <Link href={`/admin/orders/${inq.convertedOrderId}`}>
                        <Button variant="accent" size="sm">{isAr ? "عرض الأوردر" : "View Order"}</Button>
                      </Link>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
