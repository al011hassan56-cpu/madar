import Link from "next/link";
import { Briefcase, Factory, Landmark, LayoutGrid, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import {
  decimalLikeToString,
  formatMoneyEgp,
  sumMoneyStrings,
} from "@/lib/money";
import { getEffectivePermissions } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function MadarControlCenterPage() {
  const [user, { locale }] = await Promise.all([requireUser(), getDictionary()]);
  const isAr = locale === "ar";
  const perms = await getEffectivePermissions(user.role);

  if (!perms.canView) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-navy/10 bg-white p-10 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-navy" aria-hidden="true" />
        <h1 className="mt-3 text-lg font-bold text-navy">
          {isAr ? "غير مصرح بالوصول" : "Access restricted"}
        </h1>
      </div>
    );
  }

  const [orders, customersCount, pendingQuotesCount, totalQuotesCount, convertedInquiriesCount, qcAgg, expensesAgg, ledgerRows] =
    await prisma.$transaction([
      prisma.order.findMany({
        where: { isArchived: false },
        select: {
          id: true,
          status: true,
          totalBudget: true,
          estimatedGrossMargin: true,
          startDate: true,
          expectedEndDate: true,
          finalDeliveryDate: true,
          actualCompletionDate: true,
          createdAt: true,
        },
      }),
      prisma.customer.count(),
      prisma.tradeQuote.count({ where: { status: { in: ["DRAFT", "SENT", "NEGOTIATING"] } } }),
      prisma.tradeQuote.count(),
      prisma.tradeInquiry.count({ where: { convertedOrderId: { not: null } } }),
      prisma.qualityInspection.aggregate({
        _sum: { inspectedQuantity: true, rejectedQuantity: true },
      }),
      prisma.orderExpense.groupBy({
        by: ["category"],
        orderBy: { category: "asc" },
        _sum: { amount: true },
      }),
      prisma.orderPaymentLedger.findMany({
        select: { partyType: true, direction: true, status: true, amount: true },
      }),
    ]);

  const nonCancelled = orders.filter((o) => o.status !== "CANCELLED");
  const salesOrders = orders.filter((o) => ["DELIVERED", "COMPLETED"].includes(o.status));
  const inProdCount = orders.filter((o) =>
    ["PRODUCTION_PLANNING", "RAW_MATERIALS_PREPARATION", "IN_PRODUCTION"].includes(o.status),
  ).length;
  const nowMs = Date.now();
  const delayedCount = nonCancelled.filter((o) => {
    if (["COMPLETED", "DELIVERED"].includes(o.status)) return false;
    const due = o.finalDeliveryDate ?? o.expectedEndDate;
    return due ? due.getTime() < nowMs : false;
  }).length;

  const totalOrderValue = sumMoneyStrings(nonCancelled.map((o) => decimalLikeToString(o.totalBudget)));
  const totalSales = sumMoneyStrings(salesOrders.map((o) => decimalLikeToString(o.totalBudget)));
  const totalEstProfit = sumMoneyStrings(nonCancelled.map((o) => decimalLikeToString(o.estimatedGrossMargin)));

  const quoteConversionRate =
    totalQuotesCount > 0 ? `${Math.round((convertedInquiriesCount * 100) / totalQuotesCount)}%` : "—";

  const inspected = qcAgg._sum.inspectedQuantity ?? 0;
  const rejected = qcAgg._sum.rejectedQuantity ?? 0;
  const rejectionRate = inspected > 0 ? `${Math.round((rejected * 100) / inspected)}%` : "—";

  const rawMaterialsCost = decimalLikeToString(
    expensesAgg.find((e) => e.category === "RAW_MATERIALS")?._sum?.amount,
  );
  const mfgCost = decimalLikeToString(
    expensesAgg.find((e) => e.category === "MANUFACTURING")?._sum?.amount,
  );
  const collectedTotal = sumMoneyStrings(
    ledgerRows
      .filter((r) => r.direction === "IN" && r.status === "SETTLED")
      .map((r) => decimalLikeToString(r.amount)),
  );
  const customerDue = sumMoneyStrings(
    ledgerRows
      .filter((r) => r.partyType === "CUSTOMER_RECEIVABLE" && r.status === "PENDING")
      .map((r) => decimalLikeToString(r.amount)),
  );
  const factoryDue = sumMoneyStrings(
    ledgerRows
      .filter((r) => r.partyType === "FACTORY_PAYABLE" && r.status === "PENDING")
      .map((r) => decimalLikeToString(r.amount)),
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl bg-navy p-5 text-mist sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-lime text-navy">
            <LayoutGrid className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[11px] font-bold tracking-wide text-lime">MADAR CONTROL CENTER</p>
            <h1 className="text-xl font-bold sm:text-2xl">
              {isAr ? "لوحة التحكم المركزية (Trade + Production)" : "Unified Trade & Production Control Center"}
            </h1>
            <p className="mt-1 text-xs text-mist/80">
              {isAr
                ? "مؤشرات حقيقية موحّدة تربط الطلب التجاري بالتنفيذ الصناعي والماليات."
                : "Unified live KPIs connecting commercial demand, factory production, and internal finance."}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/trade">
            <Button variant="outline" size="sm" className="border-mist/30 text-mist hover:bg-mist/10">
              <Briefcase className="h-4 w-4" aria-hidden="true" />
              <span>MADAR Trade</span>
            </Button>
          </Link>
          <Link href="/admin/production">
            <Button variant="accent" size="sm" className="font-bold">
              <Factory className="h-4 w-4" aria-hidden="true" />
              <span>MADAR Production</span>
            </Button>
          </Link>
        </div>
      </header>

      {/* Commercial Indicators */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-navy">
          <Briefcase className="h-4 w-4" aria-hidden="true" />
          {isAr ? "المؤشرات التجارية (Trade)" : "Commercial Indicators"}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Link href="/admin/orders" className="rounded-xl border border-navy/10 bg-white p-4 hover:border-navy/30">
            <p className="text-xs text-muted-foreground">{isAr ? "إجمالي قيمة الأوردرات" : "Total Order Value"}</p>
            <p className="mt-1.5 text-lg font-bold text-navy" dir="ltr">{formatMoneyEgp(totalOrderValue, locale)}</p>
          </Link>
          <Link href="/admin/orders?status=COMPLETED" className="rounded-xl border border-navy/10 bg-white p-4 hover:border-navy/30">
            <p className="text-xs text-muted-foreground">{isAr ? "إجمالي المبيعات (مكتمل/مسلّم)" : "Total Sales"}</p>
            <p className="mt-1.5 text-lg font-bold text-navy" dir="ltr">{formatMoneyEgp(totalSales, locale)}</p>
          </Link>
          <Link href="/admin/orders" className="rounded-xl border border-navy/10 bg-white p-4 hover:border-navy/30">
            <p className="text-xs text-muted-foreground">{isAr ? "إجمالي الأرباح التقديرية" : "Estimated Profits"}</p>
            <p className="mt-1.5 text-lg font-bold text-navy" dir="ltr">{formatMoneyEgp(totalEstProfit, locale)}</p>
          </Link>
          <Link href="/admin/trade/customers" className="rounded-xl border border-navy/10 bg-white p-4 hover:border-navy/30">
            <p className="text-xs text-muted-foreground">{isAr ? "العملاء المسجلون" : "Customers"}</p>
            <p className="mt-1.5 text-xl font-bold text-navy" dir="ltr">{customersCount}</p>
          </Link>
          <Link href="/admin/trade/inquiries" className="rounded-xl border border-navy/10 bg-white p-4 hover:border-navy/30">
            <p className="text-xs text-muted-foreground">{isAr ? "عروض الأسعار المعلّقة" : "Pending Quotes"}</p>
            <p className="mt-1.5 text-xl font-bold text-navy" dir="ltr">{pendingQuotesCount}</p>
          </Link>
          <Link href="/admin/trade" className="rounded-xl border border-navy/10 bg-white p-4 hover:border-navy/30">
            <p className="text-xs text-muted-foreground">{isAr ? "معدل تحويل العروض لأوردرات" : "Quote Conversion Rate"}</p>
            <p className="mt-1.5 text-xl font-bold text-navy" dir="ltr">{quoteConversionRate}</p>
          </Link>
        </div>
      </section>

      {/* Operational Indicators */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-navy">
          <Factory className="h-4 w-4" aria-hidden="true" />
          {isAr ? "المؤشرات التشغيلية (Production)" : "Operational Indicators"}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link href="/admin/production" className="rounded-xl border border-navy/10 bg-white p-4 hover:border-navy/30">
            <p className="text-xs text-muted-foreground">{isAr ? "قيد التنفيذ" : "In Production"}</p>
            <p className="mt-1.5 text-xl font-bold text-navy" dir="ltr">{inProdCount}</p>
          </Link>
          <Link href="/admin/orders?overdue=true" className="rounded-xl border border-amber-300 bg-amber-50 p-4 hover:border-amber-400">
            <p className="text-xs text-amber-900">{isAr ? "الأوردرات المتعثرة / المتأخرة" : "Delayed Orders"}</p>
            <p className="mt-1.5 text-xl font-bold text-amber-900" dir="ltr">{delayedCount}</p>
          </Link>
          <Link href="/admin/quality" className="rounded-xl border border-navy/10 bg-white p-4 hover:border-navy/30">
            <p className="text-xs text-muted-foreground">{isAr ? "نسبة رفض الجودة" : "QC Rejection Rate"}</p>
            <p className="mt-1.5 text-xl font-bold text-navy" dir="ltr">{rejectionRate}</p>
          </Link>
          <Link href="/admin/production/factories" className="rounded-xl border border-navy/10 bg-white p-4 hover:border-navy/30">
            <p className="text-xs text-muted-foreground">{isAr ? "إجمالي الأوردرات النشطة" : "Active Orders"}</p>
            <p className="mt-1.5 text-xl font-bold text-navy" dir="ltr">{nonCancelled.length}</p>
          </Link>
        </div>
      </section>

      {/* Financial Indicators (RBAC gated) */}
      {perms.canViewMoney ? (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-navy">
            <Landmark className="h-4 w-4" aria-hidden="true" />
            {isAr ? "المؤشرات المالية الداخلية (Finance)" : "Internal Financial Indicators"}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-xl border border-navy/10 bg-white p-4">
              <p className="text-xs text-muted-foreground">{isAr ? "المبالغ المحصّلة (دفتر)" : "Collected (Ledger)"}</p>
              <p className="mt-1.5 text-base font-bold text-navy" dir="ltr">{formatMoneyEgp(collectedTotal, locale)}</p>
            </div>
            <div className="rounded-xl border border-navy/10 bg-white p-4">
              <p className="text-xs text-muted-foreground">{isAr ? "مستحقات العملاء" : "Customer Receivables"}</p>
              <p className="mt-1.5 text-base font-bold text-navy" dir="ltr">{formatMoneyEgp(customerDue, locale)}</p>
            </div>
            <div className="rounded-xl border border-navy/10 bg-white p-4">
              <p className="text-xs text-muted-foreground">{isAr ? "مستحقات المصانع" : "Factory Payables"}</p>
              <p className="mt-1.5 text-base font-bold text-navy" dir="ltr">{formatMoneyEgp(factoryDue, locale)}</p>
            </div>
            <div className="rounded-xl border border-navy/10 bg-white p-4">
              <p className="text-xs text-muted-foreground">{isAr ? "تكلفة الخامات" : "Materials Cost"}</p>
              <p className="mt-1.5 text-base font-bold text-navy" dir="ltr">{formatMoneyEgp(rawMaterialsCost, locale)}</p>
            </div>
            <div className="rounded-xl border border-navy/10 bg-white p-4">
              <p className="text-xs text-muted-foreground">{isAr ? "تكلفة التصنيع" : "Manufacturing Cost"}</p>
              <p className="mt-1.5 text-base font-bold text-navy" dir="ltr">{formatMoneyEgp(mfgCost, locale)}</p>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
