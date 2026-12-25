import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  TradeInquiryForm,
  TradeQuoteCalculatorForm,
} from "@/components/admin/trade-forms";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { getEffectivePermissions } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { QUOTE_STATUS_LABELS, TRADE_STAGE_LABELS } from "@/lib/trade-production";

export const dynamic = "force-dynamic";

export default async function TradeInquiriesPage() {
  const [user, { locale }] = await Promise.all([requireUser(), getDictionary()]);
  const isAr = locale === "ar";
  const perms = await getEffectivePermissions(user.role);
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const [customers, inquiries] = await prisma.$transaction([
    prisma.customer.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.tradeInquiry.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        customer: { select: { name: true } },
        quotes: { orderBy: { createdAt: "desc" } },
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/trade" className="inline-flex items-center gap-1 text-xs font-semibold text-navy hover:underline">
          <BackIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>MADAR Trade</span>
        </Link>
        <h1 className="mt-1 text-2xl font-bold text-navy">
          {isAr ? "طلبات التصنيع والتوريد وعروض الأسعار" : "Inquiries & Quotations"}
        </h1>
      </div>

      <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-3">
        <h2 className="text-sm font-bold text-navy">
          {isAr ? "استقبال طلب تصنيع / توريد جديد" : "New Manufacturing Inquiry"}
        </h2>
        {customers.length === 0 ? (
          <p className="text-xs text-amber-800">
            {isAr ? "أضف عميلاً أولاً من صفحة العملاء قبل تسجيل الطلب." : "Add a customer first."}{" "}
            <Link href="/admin/trade/customers" className="font-bold underline">
              {isAr ? "إضافة عميل" : "Add Customer"}
            </Link>
          </p>
        ) : (
          <TradeInquiryForm customers={customers} locale={locale} />
        )}
      </section>

      <section className="space-y-4">
        {inquiries.map((inq) => (
          <article key={inq.id} className="rounded-2xl border border-navy/10 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-navy" dir="ltr">{inq.code}</span>
                  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${TRADE_STAGE_LABELS[inq.stage].cls}`}>
                    {TRADE_STAGE_LABELS[inq.stage][locale]}
                  </span>
                </div>
                <h2 className="mt-1 text-lg font-bold text-navy">{inq.productName}</h2>
                <p className="text-xs text-muted-foreground">
                  {inq.customer.name} · {inq.quantity} {isAr ? "قطعة" : "pcs"} · {inq.deliveryLocation}
                  {inq.fabricType ? ` · ${inq.fabricType}` : ""}
                </p>
              </div>
              {inq.convertedOrderId ? (
                <Link href={`/admin/orders/${inq.convertedOrderId}`}>
                  <Button variant="accent" size="sm" className="font-bold">
                    {isAr ? "تم التحويل → فتح الأوردر" : "Converted → Open Order"}
                  </Button>
                </Link>
              ) : null}
            </div>

            {inq.quotes.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {inq.quotes.map((q) => (
                  <Link key={q.id} href={`/admin/trade/quotes/${q.id}`}>
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${QUOTE_STATUS_LABELS[q.status].cls}`}>
                      <span dir="ltr">{q.quoteCode}</span>
                      <span>· {QUOTE_STATUS_LABELS[q.status][locale]}</span>
                    </span>
                  </Link>
                ))}
              </div>
            ) : null}

            {!inq.convertedOrderId && perms.canViewMoney ? (
              <TradeQuoteCalculatorForm inquiryId={inq.id} quantity={inq.quantity} locale={locale} />
            ) : null}
          </article>
        ))}
      </section>
    </div>
  );
}
