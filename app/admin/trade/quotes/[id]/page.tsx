import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { QuotePrintButton } from "@/components/admin/trade-forms";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { decimalLikeToString, formatMoneyEgp } from "@/lib/money";
import { getEffectivePermissions } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { QUOTE_STATUS_LABELS } from "@/lib/trade-production";
import {
  convertQuoteToOrderAction,
  updateQuoteStatusAction,
} from "@/server/actions/trade";

export const dynamic = "force-dynamic";

export default async function TradeQuoteDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [user, { locale }] = await Promise.all([requireUser(), getDictionary()]);
  const isAr = locale === "ar";
  const perms = await getEffectivePermissions(user.role);
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const quote = await prisma.tradeQuote.findUnique({
    where: { id },
    include: {
      inquiry: { include: { customer: true } },
    },
  });

  if (!quote) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-navy/10 bg-white p-10 text-center">
        <h1 className="text-lg font-bold text-navy">
          {isAr ? "عرض السعر غير موجود" : "Quotation not found"}
        </h1>
      </div>
    );
  }

  const inq = quote.inquiry;
  const costRows = [
    { label: isAr ? "تكلفة الخامات" : "Raw Materials", val: decimalLikeToString(quote.materialsCost) },
    { label: isAr ? "تكلفة التصنيع" : "Manufacturing", val: decimalLikeToString(quote.manufacturingCost) },
    { label: isAr ? "التشطيب والطباعة والتطريز" : "Finishing / Print", val: decimalLikeToString(quote.finishingCost) },
    { label: isAr ? "التعبئة والتغليف" : "Packaging", val: decimalLikeToString(quote.packagingCost) },
    { label: isAr ? "النقل والشحن" : "Shipping", val: decimalLikeToString(quote.shippingCost) },
    { label: isAr ? "مصروفات تشغيلية" : "Operational", val: decimalLikeToString(quote.operationalCost) },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link href="/admin/trade/inquiries" className="inline-flex items-center gap-1 text-xs font-semibold text-navy hover:underline">
          <BackIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isAr ? "العودة للطلبات والعروض" : "Back to Inquiries"}</span>
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <QuotePrintButton label={isAr ? "تصدير PDF / طباعة" : "Export PDF / Print"} />
          {!inq.convertedOrderId && perms.canApprove ? (
            <form action={convertQuoteToOrderAction}>
              <input type="hidden" name="quoteId" value={quote.id} />
              <Button type="submit" variant="accent" size="sm" className="font-bold">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? "اعتماد وتحويل إلى أوردر إنتاج" : "Approve & Convert to Order"}</span>
              </Button>
            </form>
          ) : null}
        </div>
      </div>

      {/* Printable Quotation Card */}
      <article className="space-y-6 rounded-2xl border border-navy/10 bg-white p-6 sm:p-8 print:border-navy">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-navy/10 pb-5">
          <div>
            <Logo surface="light" className="max-h-10" />
            <p className="mt-2 font-mono text-sm font-bold text-navy" dir="ltr">{quote.quoteCode}</p>
            <span className={`mt-1 inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${QUOTE_STATUS_LABELS[quote.status].cls}`}>
              {QUOTE_STATUS_LABELS[quote.status][locale]}
            </span>
          </div>
          <div className="text-end text-xs">
            <p className="font-bold text-navy">{inq.customer.name}</p>
            <p className="text-muted-foreground">{inq.deliveryLocation}</p>
            <p className="mt-1 font-mono text-muted-foreground" dir="ltr">{inq.code}</p>
          </div>
        </div>

        <div className="grid gap-3 text-xs sm:grid-cols-3">
          <div className="rounded-xl bg-mist/50 p-3">
            <p className="text-muted-foreground">{isAr ? "المنتج" : "Product"}</p>
            <p className="mt-1 font-bold text-navy">{inq.productName}</p>
          </div>
          <div className="rounded-xl bg-mist/50 p-3">
            <p className="text-muted-foreground">{isAr ? "الكمية" : "Quantity"}</p>
            <p className="mt-1 font-bold text-navy" dir="ltr">{inq.quantity.toLocaleString("en-US")}</p>
          </div>
          <div className="rounded-xl bg-lime/30 p-3">
            <p className="text-navy/80">{isAr ? "سعر البيع للقطعة" : "Unit Price"}</p>
            <p className="mt-1 text-base font-bold text-navy" dir="ltr">
              {formatMoneyEgp(decimalLikeToString(quote.finalUnitPrice), locale)}
            </p>
          </div>
        </div>

        {perms.canViewMoney ? (
          <div className="space-y-2 text-xs print:hidden">
            <h2 className="font-bold text-navy">
              {isAr ? "تفاصيل التكلفة الداخلية (لا تظهر للعميل عند الطباعة)" : "Internal Cost Breakdown"}
            </h2>
            <ul className="divide-y divide-navy/10 rounded-xl border border-navy/10">
              {costRows.map((r) => (
                <li key={r.label} className="flex justify-between px-4 py-2.5">
                  <span className="text-navy">{r.label}</span>
                  <span className="font-mono font-semibold text-navy" dir="ltr">{formatMoneyEgp(r.val, locale)}</span>
                </li>
              ))}
              <li className="flex justify-between bg-mist/60 px-4 py-2.5 font-bold text-navy">
                <span>{isAr ? "إجمالي التكلفة" : "Total Cost"}</span>
                <span dir="ltr">{formatMoneyEgp(decimalLikeToString(quote.totalCost), locale)}</span>
              </li>
            </ul>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-navy p-5 text-mist">
          <span className="text-sm font-medium">
            {isAr ? "إجمالي قيمة عرض السعر" : "Total Quotation Value"}
          </span>
          <span className="text-2xl font-bold text-lime" dir="ltr">
            {formatMoneyEgp(decimalLikeToString(quote.totalOrderValue), locale)}
          </span>
        </div>

        {!inq.convertedOrderId && perms.canEdit ? (
          <form action={updateQuoteStatusAction} className="flex flex-wrap items-center gap-2 border-t border-navy/10 pt-4 print:hidden">
            <input type="hidden" name="quoteId" value={quote.id} />
            <select name="status" defaultValue={quote.status} className="h-9 rounded-lg border border-navy/20 bg-white px-3 text-xs text-navy">
              {(Object.keys(QUOTE_STATUS_LABELS) as (keyof typeof QUOTE_STATUS_LABELS)[]).map((s) => (
                <option key={s} value={s}>{QUOTE_STATUS_LABELS[s][locale]}</option>
              ))}
            </select>
            <Button type="submit" variant="outline" size="sm">
              {isAr ? "تحديث حالة العرض" : "Update Status"}
            </Button>
          </form>
        ) : null}

        {inq.convertedOrderId ? (
          <div className="rounded-xl border border-lime bg-lime/20 p-4 text-xs font-bold text-navy print:hidden">
            {isAr ? "تم تحويل هذا العرض إلى أوردر إنتاج فعلي — " : "Converted to live production order — "}
            <Link href={`/admin/orders/${inq.convertedOrderId}`} className="underline">
              {isAr ? "فتح الأوردر" : "Open Order"}
            </Link>
          </div>
        ) : null}
      </article>
    </div>
  );
}
