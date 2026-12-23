import Link from "next/link";
import type { OrderStatus } from "@prisma/client";
import {
  AlertTriangle,
  BarChart3,
  Building2,
  Factory,
  Landmark,
  Megaphone,
  Package,
  ShieldAlert,
  TrendingUp,
  Users,
} from "lucide-react";
import { BiFiltersBar } from "@/components/admin/bi-filters-bar";
import { CeoAssistantPanel } from "@/components/admin/ceo-assistant";
import { Button } from "@/components/ui/button";
import {
  CUSTOMER_TYPE_LABELS,
  EXPENSE_CATEGORY_LABELS,
  orderStatusLabel,
  orderStatusToneClass,
} from "@/lib/admin-labels";
import { ALL_ORDER_STATUS_ENUM } from "@/lib/admin-validation";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { formatMoneyEgp, parseMoneyToMinor } from "@/lib/money";
import {
  getCeoBiReport,
  type BiComparisonGranularity,
  type BiFilters,
  type BiPeriodPreset,
} from "@/server/services/bi.service";

export const dynamic = "force-dynamic";

const ALLOWED_PERIODS = new Set<BiPeriodPreset>(["all", "7d", "30d", "90d", "ytd", "custom"]);
const ALLOWED_COMPARISONS = new Set<BiComparisonGranularity>(["monthly", "quarterly", "yearly"]);

export default async function CeoBiDashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [user, { locale }, rawParams] = await Promise.all([
    requireUser(),
    getDictionary(),
    searchParams,
  ]);
  const isAr = locale === "ar";

  // Strictly restricted to CEO (SUPER_ADMIN) only.
  if (user.role !== "SUPER_ADMIN") {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-navy/10 bg-white p-10 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-navy" aria-hidden="true" />
        <h1 className="mt-3 text-lg font-bold text-navy">
          {isAr
            ? "لوحة تحليلات CEO مخصصة لحساب الـ CEO فقط"
            : "CEO BI Dashboard is restricted to the CEO account"}
        </h1>
        <Link href="/admin" className="mt-4 inline-block">
          <Button variant="primary" size="sm">
            {isAr ? "العودة للوحة الإدارة" : "Back to Admin"}
          </Button>
        </Link>
      </div>
    );
  }

  const pick = (k: string) => {
    const v = rawParams[k];
    return typeof v === "string" && v.trim() ? v.trim() : undefined;
  };
  const rawPeriod = pick("period") as BiPeriodPreset | undefined;
  const rawComparison = pick("comparison") as BiComparisonGranularity | undefined;
  const statusParsed = ALL_ORDER_STATUS_ENUM.safeParse(pick("status"));

  const filters: BiFilters = {
    period: rawPeriod && ALLOWED_PERIODS.has(rawPeriod) ? rawPeriod : "all",
    comparison:
      rawComparison && ALLOWED_COMPARISONS.has(rawComparison)
        ? rawComparison
        : "monthly",
    dateFrom: pick("dateFrom"),
    dateTo: pick("dateTo"),
    category: pick("category"),
    factory: pick("factory"),
    city: pick("city"),
    status: statusParsed.success ? (statusParsed.data as OrderStatus) : undefined,
  };

  const report = await getCeoBiReport(filters);
  const exportParams = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) {
    if (v) exportParams.set(k, String(v));
  }
  const periodLabel = isAr ? report.meta.periodLabelAr : report.meta.periodLabelEn;
  const maxSeriesOrders = Math.max(1, ...report.timeSeries.map((s) => s.ordersCount));
  const maxStatusCount = Math.max(1, ...report.ordersAnalytics.byStatus.map((s) => s.count));

  const pctText = (val: number | null) =>
    val === null ? (isAr ? "غير كافٍ" : "N/A") : `${val}%`;

  const execCards = [
    { label: isAr ? "إجمالي الأوردرات" : "Total Orders", value: report.executive.totalOrders.toLocaleString("en-US") },
    { label: isAr ? "الأوردرات النشطة" : "Active Orders", value: report.executive.activeOrders.toLocaleString("en-US") },
    { label: isAr ? "الأوردرات المكتملة" : "Completed Orders", value: report.executive.completedOrders.toLocaleString("en-US") },
    {
      label: isAr ? "الأوردرات المتأخرة" : "Delayed Orders",
      value: report.executive.delayedOrders.toLocaleString("en-US"),
      warn: report.executive.delayedOrders > 0,
    },
    {
      label: isAr ? "إجمالي قيمة الأوردرات (غير الملغاة)" : "Total Order Value (Pipeline)",
      value: formatMoneyEgp(report.executive.totalOrderValueEgp, locale),
      sub: isAr ? "يشمل الأوردرات المفتوحة وقيد التنفيذ" : "Includes active pipeline orders",
    },
    {
      label: isAr ? "المبيعات المسجلة (مسلّم/مكتمل)" : "Recorded Sales (Delivered/Completed)",
      value: formatMoneyEgp(report.executive.recordedSalesValueEgp, locale),
      sub: isAr ? "مفصولة عن قيمة الأوردرات المفتوحة" : "Separate from open order value",
    },
    {
      label: isAr ? "المبالغ المحصّلة فعلياً" : "Collected Revenue (Captured)",
      value: formatMoneyEgp(report.executive.collectedRevenueEgp, locale),
      sub: isAr ? "من payment_transactions (CAPTURED)" : "From captured transactions only",
    },
    {
      label: isAr ? "متوسط قيمة الأوردر" : "Average Order Value",
      value: formatMoneyEgp(report.executive.avgOrderValueEgp, locale),
    },
    {
      label: isAr ? "العملاء النشطون / المسجلون" : "Active / Registered Customers",
      value: `${report.executive.activeCustomersCount} / ${report.executive.registeredCustomersCount}`,
    },
    {
      label: isAr ? "المصانع المسجلة" : "Registered Factories",
      value: report.executive.registeredFactoriesCount.toLocaleString("en-US"),
    },
    {
      label: isAr ? "معدل إكمال الأوردرات" : "Order Completion Rate",
      value: pctText(report.executive.completionRatePct),
    },
    {
      label: isAr ? "هامش الربح الفعلي" : "Actual Gross Margin",
      value:
        report.financialAnalytics.actualGrossMarginEgp === null
          ? isAr
            ? "بيانات غير كافية"
            : "Insufficient Data"
          : formatMoneyEgp(report.financialAnalytics.actualGrossMarginEgp, locale),
      sub:
        report.financialAnalytics.actualGrossMarginEgp === null
          ? isAr
            ? `التقديري: ${formatMoneyEgp(report.executive.estimatedGrossMarginEgp, locale)}`
            : `Est.: ${formatMoneyEgp(report.executive.estimatedGrossMarginEgp, locale)}`
          : undefined,
    },
  ];

  const fmtDate = (iso: string) =>
    new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-GB", { dateStyle: "medium" }).format(
      new Date(iso),
    );

  return (
    <div className="space-y-6 print:space-y-4">
      {/* Header Banner */}
      <header className="rounded-2xl bg-navy p-5 text-mist sm:p-6 print:border print:border-navy print:bg-white print:text-navy">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-lime text-navy print:hidden">
              <BarChart3 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-lime print:text-navy">
                {isAr ? "للـ CEO فقط · بيانات فعلية 100%" : "CEO ONLY · 100% LIVE DATA"}
              </p>
              <h1 className="text-xl font-bold sm:text-2xl">
                {isAr
                  ? "لوحة الذكاء والتحليلات التنفيذية (CEO BI)"
                  : "CEO Business Intelligence & Analytics"}
              </h1>
              <p className="mt-1 text-xs text-mist/80 print:text-muted-foreground">
                {isAr
                  ? `الفترة: ${periodLabel} · إجمالي الأوردرات المطابقة: ${report.meta.ordersMatched}`
                  : `Period: ${periodLabel} · Matched orders: ${report.meta.ordersMatched}`}
              </p>
            </div>
          </div>

          <Link href="/admin" className="print:hidden">
            <Button
              variant="outline"
              size="sm"
              className="border-mist/30 text-mist hover:bg-mist/10"
            >
              {isAr ? "لوحة العمليات" : "Operations Dashboard"}
            </Button>
          </Link>
        </div>
      </header>

      {/* Filters & Exports */}
      <BiFiltersBar
        locale={locale}
        filters={filters}
        facets={report.facets}
        exportQuery={exportParams.toString()}
        periodSummary={`${periodLabel} | ${report.meta.comparison} | matched=${report.meta.ordersMatched}`}
      />

      {/* 1. Executive Overview */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-navy">
          <TrendingUp className="h-4 w-4" aria-hidden="true" />
          {isAr ? "1. النظرة التنفيذية الشاملة (Executive Overview)" : "1. Executive Overview"}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {execCards.map((c) => (
            <div
              key={c.label}
              className={
                c.warn
                  ? "rounded-xl border border-amber-300 bg-amber-50 p-4"
                  : "rounded-xl border border-navy/10 bg-white p-4"
              }
            >
              <p className="text-[11px] font-medium text-muted-foreground">{c.label}</p>
              <p className="mt-1.5 text-lg font-bold text-navy" dir="ltr">
                {c.value}
              </p>
              {c.sub ? (
                <p className="mt-1 text-[10px] text-muted-foreground">{c.sub}</p>
              ) : null}
            </div>
          ))}
        </div>
      </section>

      {/* Time Series Comparison */}
      <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-4">
        <h2 className="text-sm font-bold text-navy">
          {isAr
            ? `مقارنة الفترات (${filters.comparison === "yearly" ? "سنوية" : filters.comparison === "quarterly" ? "ربع سنوية" : "شهرية"})`
            : `Period Comparison (${filters.comparison})`}
        </h2>
        {report.timeSeries.length === 0 ? (
          <p className="rounded-lg border border-dashed border-navy/15 py-8 text-center text-xs text-muted-foreground">
            {isAr ? "لا توجد بيانات كافية في الفترة المحددة." : "No data in selected period."}
          </p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="flex h-44 items-end justify-around gap-2 rounded-xl bg-mist/40 px-3 pt-6 pb-3">
              {report.timeSeries.map((s) => {
                const h = Math.max(10, Math.round((s.ordersCount / maxSeriesOrders) * 100));
                return (
                  <div key={s.bucket} className="flex flex-1 flex-col items-center gap-1.5">
                    <span className="text-xs font-bold text-navy" dir="ltr">
                      {s.ordersCount}
                    </span>
                    <div className="flex h-28 w-full max-w-[48px] items-end rounded-t-md bg-navy/10">
                      <div className="w-full rounded-t-md bg-navy" style={{ height: `${h}%` }} />
                    </div>
                    <span className="font-mono text-[10px] text-muted-foreground" dir="ltr">
                      {s.bucket}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-mist/60 text-navy/70">
                  <tr>
                    <th className="px-3 py-2 text-start">{isAr ? "الفترة" : "Period"}</th>
                    <th className="px-3 py-2 text-end">{isAr ? "أوردرات" : "Orders"}</th>
                    <th className="px-3 py-2 text-end">{isAr ? "قيمة الأوردرات" : "Order Value"}</th>
                    <th className="px-3 py-2 text-end">{isAr ? "المبيعات المسجلة" : "Sales"}</th>
                    <th className="px-3 py-2 text-end">{isAr ? "المصروفات" : "Expenses"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy/10">
                  {report.timeSeries.map((s) => (
                    <tr key={s.bucket}>
                      <td className="px-3 py-2 font-mono font-semibold text-navy" dir="ltr">{s.bucket}</td>
                      <td className="px-3 py-2 text-end font-bold text-navy" dir="ltr">{s.ordersCount}</td>
                      <td className="px-3 py-2 text-end text-navy" dir="ltr">{formatMoneyEgp(s.orderValueEgp, locale)}</td>
                      <td className="px-3 py-2 text-end text-navy" dir="ltr">{formatMoneyEgp(s.salesValueEgp, locale)}</td>
                      <td className="px-3 py-2 text-end text-muted-foreground" dir="ltr">{formatMoneyEgp(s.expensesEgp, locale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* 2. Order Analytics */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-base font-bold text-navy">
          <Package className="h-4 w-4" aria-hidden="true" />
          {isAr ? "2. تحليلات الأوردرات (Order Analytics)" : "2. Order Analytics"}
        </h2>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-navy/10 bg-white p-4 text-xs">
            <p className="text-muted-foreground">{isAr ? "متوسط مدة التنفيذ" : "Avg. Execution Time"}</p>
            <p className="mt-1.5 text-lg font-bold text-navy" dir="ltr">
              {report.ordersAnalytics.avgExecutionDays === null
                ? isAr ? "غير كافٍ" : "N/A"
                : `${report.ordersAnalytics.avgExecutionDays} ${isAr ? "يوم" : "days"}`}
            </p>
          </div>
          <div className="rounded-xl border border-navy/10 bg-white p-4 text-xs">
            <p className="text-muted-foreground">{isAr ? "معدل التأخير" : "Delay Rate"}</p>
            <p className="mt-1.5 text-lg font-bold text-navy" dir="ltr">
              {pctText(report.ordersAnalytics.delayRatePct)}
            </p>
          </div>
          <div className="rounded-xl border border-navy/10 bg-white p-4 text-xs">
            <p className="text-muted-foreground">{isAr ? "معدل الإلغاء" : "Cancellation Rate"}</p>
            <p className="mt-1.5 text-lg font-bold text-navy" dir="ltr">
              {pctText(report.ordersAnalytics.cancellationRatePct)}
            </p>
          </div>
          <div className="rounded-xl border border-navy/10 bg-white p-4 text-xs">
            <p className="text-muted-foreground">{isAr ? "المطلوب / المنفّذ / المتبقي" : "Target / Produced / Remaining"}</p>
            <p className="mt-1.5 text-base font-bold text-navy" dir="ltr">
              {report.ordersAnalytics.quantities.target} / {report.ordersAnalytics.quantities.produced} / {report.ordersAnalytics.quantities.remaining}
            </p>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-navy/10 bg-white p-5 space-y-3">
            <h3 className="text-sm font-bold text-navy">
              {isAr ? "الأوردرات حسب الحالة" : "Orders by Status"}
            </h3>
            {report.ordersAnalytics.byStatus.length === 0 ? (
              <p className="text-xs text-muted-foreground">{isAr ? "لا توجد أوردرات." : "No orders."}</p>
            ) : (
              <div className="space-y-2.5">
                {report.ordersAnalytics.byStatus.map((s) => (
                  <div key={s.status} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`inline-flex rounded-full px-2 py-0.5 font-semibold ${orderStatusToneClass(s.status)}`}>
                        {orderStatusLabel(s.status, locale)}
                      </span>
                      <span className="font-bold text-navy" dir="ltr">
                        {s.count} · {formatMoneyEgp(s.valueEgp, locale)}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-navy/10">
                      <div
                        className="h-full rounded-full bg-navy"
                        style={{ width: `${Math.max(5, Math.round((s.count / maxStatusCount) * 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-navy/10 bg-white p-5 space-y-3">
            <h3 className="text-sm font-bold text-navy">
              {isAr ? "المنتجات الأكثر طلباً" : "Most Demanded Products"}
            </h3>
            {report.ordersAnalytics.topProducts.length === 0 ? (
              <p className="text-xs text-muted-foreground">{isAr ? "لا توجد منتجات." : "No products."}</p>
            ) : (
              <ul className="divide-y divide-navy/10 text-xs">
                {report.ordersAnalytics.topProducts.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <div>
                      <Link href={`/admin/orders/${p.id}`} className="font-bold text-navy hover:underline">
                        {isAr ? p.titleAr : p.titleEn}
                      </Link>
                      <p className="font-mono text-[11px] text-muted-foreground" dir="ltr">{p.code}</p>
                    </div>
                    <div className="text-end" dir="ltr">
                      <p className="font-bold text-navy">{p.targetQty} target · {p.participationQty} req</p>
                      <p className="text-[11px] text-muted-foreground">{formatMoneyEgp(p.valueEgp, locale)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* 3. Customer Analytics */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-base font-bold text-navy">
          <Users className="h-4 w-4" aria-hidden="true" />
          {isAr ? "3. تحليلات العملاء (Customer Analytics)" : "3. Customer Analytics"}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-navy/10 bg-white p-4 text-xs">
            <p className="text-muted-foreground">{isAr ? "إجمالي العملاء المسجلين" : "Total Customers"}</p>
            <p className="mt-1.5 text-lg font-bold text-navy" dir="ltr">{report.customerAnalytics.totalCustomers}</p>
          </div>
          <div className="rounded-xl border border-navy/10 bg-white p-4 text-xs">
            <p className="text-muted-foreground">{isAr ? "العملاء الجدد في الفترة" : "New in Period"}</p>
            <p className="mt-1.5 text-lg font-bold text-navy" dir="ltr">{report.customerAnalytics.newCustomersInPeriod}</p>
          </div>
          <div className="rounded-xl border border-navy/10 bg-white p-4 text-xs">
            <p className="text-muted-foreground">{isAr ? "معدل تكرار الشراء" : "Repeat Purchase Rate"}</p>
            <p className="mt-1.5 text-lg font-bold text-navy" dir="ltr">{pctText(report.customerAnalytics.repeatPurchaseRatePct)}</p>
          </div>
          <div className="rounded-xl border border-navy/10 bg-white p-4 text-xs">
            <p className="text-muted-foreground">{isAr ? "مشاركون عبر المنصة (حسابات)" : "Platform Participants"}</p>
            <p className="mt-1.5 text-lg font-bold text-navy" dir="ltr">{report.customerAnalytics.platformParticipantsCount}</p>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-navy/10 bg-white p-5 space-y-3">
            <h3 className="text-sm font-bold text-navy">
              {isAr ? "التوزيع حسب المحافظات / المدن" : "Distribution by City / Governorate"}
            </h3>
            {report.customerAnalytics.byCity.length === 0 ? (
              <p className="text-xs text-muted-foreground">{isAr ? "لا توجد بيانات." : "No data."}</p>
            ) : (
              <ul className="divide-y divide-navy/10 text-xs">
                {report.customerAnalytics.byCity.map((c) => (
                  <li key={c.city} className="flex items-center justify-between gap-2 py-2">
                    <span className="font-semibold text-navy">{c.city}</span>
                    <span className="text-muted-foreground" dir="ltr">
                      {c.customersCount} cust · {c.ordersCount} orders · {formatMoneyEgp(c.valueEgp, locale)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="rounded-xl border border-navy/10 bg-white p-5 space-y-3">
            <h3 className="text-sm font-bold text-navy">
              {isAr ? "أكثر العملاء نشاطاً" : "Top Active Customers"}
            </h3>
            {report.customerAnalytics.topCustomers.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                {isAr ? "لا توجد أوردرات مرتبطة بعملاء في هذه الفترة." : "No customer-linked orders in period."}
              </p>
            ) : (
              <ul className="divide-y divide-navy/10 text-xs">
                {report.customerAnalytics.topCustomers.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <div>
                      <p className="font-bold text-navy">{c.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {CUSTOMER_TYPE_LABELS[c.type as keyof typeof CUSTOMER_TYPE_LABELS]?.[locale] ?? c.type}
                        {c.city ? ` · ${c.city}` : ""}
                      </p>
                    </div>
                    <span className="font-bold text-navy" dir="ltr">
                      {c.ordersCount} orders · {formatMoneyEgp(c.totalValueEgp, locale)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* 4. Factory Performance */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-navy">
          <Factory className="h-4 w-4" aria-hidden="true" />
          {isAr ? "4. أداء المصانع (Factory Performance)" : "4. Factory Performance"}
        </h2>
        <div className="overflow-x-auto rounded-2xl border border-navy/10 bg-white">
          <table className="w-full text-xs">
            <thead className="bg-mist/70 text-navy/70">
              <tr>
                <th className="px-4 py-3 text-start">{isAr ? "المصنع" : "Factory"}</th>
                <th className="px-3 py-3 text-end">{isAr ? "الأوردرات" : "Orders"}</th>
                <th className="px-3 py-3 text-end">{isAr ? "الالتزام بالموعد" : "On-Time"}</th>
                <th className="px-3 py-3 text-end">{isAr ? "متوسط المدة" : "Avg Days"}</th>
                <th className="px-3 py-3 text-end">{isAr ? "اجتياز الجودة" : "QC Pass"}</th>
                <th className="px-3 py-3 text-end">{isAr ? "المنفّذ / المستهدف" : "Produced / Target"}</th>
                <th className="px-4 py-3 text-end">{isAr ? "متأخرة" : "Delayed"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {report.factoryPerformance.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                    {isAr ? "لا توجد مصانع مسجلة." : "No factories registered."}
                  </td>
                </tr>
              ) : (
                report.factoryPerformance.map((f) => (
                  <tr key={f.name}>
                    <td className="px-4 py-3">
                      <p className="inline-flex items-center gap-1.5 font-bold text-navy">
                        <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {f.name}
                      </p>
                      <p className="text-[11px] text-muted-foreground">{f.city}</p>
                    </td>
                    <td className="px-3 py-3 text-end font-bold text-navy" dir="ltr">{f.totalOrders}</td>
                    <td className="px-3 py-3 text-end text-navy" dir="ltr">{pctText(f.onTimeRatePct)}</td>
                    <td className="px-3 py-3 text-end text-navy" dir="ltr">
                      {f.avgProductionDays === null ? "—" : `${f.avgProductionDays}d`}
                    </td>
                    <td className="px-3 py-3 text-end text-navy" dir="ltr">{pctText(f.qcPassRatePct)}</td>
                    <td className="px-3 py-3 text-end text-navy" dir="ltr">{f.producedQty} / {f.targetQty}</td>
                    <td className="px-4 py-3 text-end font-bold text-navy" dir="ltr">{f.delayedOrders}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 5. Financial Analytics */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-base font-bold text-navy">
          <Landmark className="h-4 w-4" aria-hidden="true" />
          {isAr ? "5. التحليلات المالية (Financial Analytics)" : "5. Financial Analytics"}
        </h2>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { label: isAr ? "تكلفة التصنيع التقديرية" : "Est. Manufacturing Cost", value: report.financialAnalytics.estimatedManufacturingCostEgp },
            { label: isAr ? "المصروفات التقديرية الإضافية" : "Est. Additional Expenses", value: report.financialAnalytics.estimatedExpensesEgp },
            { label: isAr ? "المصروفات الفعلية المسجلة" : "Actual Recorded Expenses", value: report.financialAnalytics.recordedExpensesTotalEgp },
            { label: isAr ? "المبيعات المسجلة (مسلّم/مكتمل)" : "Recorded Sales Value", value: report.financialAnalytics.recordedSalesValueEgp },
            { label: isAr ? "المبالغ المحصّلة" : "Collected Payments", value: report.financialAnalytics.collectedPaymentsEgp },
            { label: isAr ? "المبالغ المستحقة على المبيعات المسجلة" : "Outstanding Receivables", value: report.financialAnalytics.outstandingSalesEgp },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-navy/10 bg-white p-4">
              <p className="text-[11px] text-muted-foreground">{item.label}</p>
              <p className="mt-1.5 text-lg font-bold text-navy" dir="ltr">
                {formatMoneyEgp(item.value, locale)}
              </p>
            </div>
          ))}
        </div>

        {(isAr ? report.financialAnalytics.missingDataNotesAr : report.financialAnalytics.missingDataNotesEn).length > 0 ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 space-y-1.5">
            <p className="flex items-center gap-1.5 font-bold">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {isAr ? "توضيح البيانات الناقصة والافتراضات:" : "Missing data notes & assumptions:"}
            </p>
            <ul className="list-disc space-y-1 ps-5">
              {(isAr
                ? report.financialAnalytics.missingDataNotesAr
                : report.financialAnalytics.missingDataNotesEn
              ).map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-navy/10 bg-white p-5 space-y-2.5">
            <h3 className="text-sm font-bold text-navy">
              {isAr ? "توزيع المصروفات الفعلية حسب الفئة" : "Recorded Expenses by Category"}
            </h3>
            <ul className="divide-y divide-navy/10 text-xs">
              {report.financialAnalytics.expensesByCategory.map((e) => (
                <li key={e.category} className="flex items-center justify-between py-2">
                  <span className="font-medium text-navy">{EXPENSE_CATEGORY_LABELS[e.category][locale]}</span>
                  <span className="font-mono font-bold text-navy" dir="ltr">{formatMoneyEgp(e.amountEgp, locale)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-navy/10 bg-white p-5 space-y-2.5">
            <h3 className="text-sm font-bold text-navy">
              {isAr ? "مقارنة المتوقع مقابل الفعلي" : "Expected vs. Actual Cost"}
            </h3>
            {report.financialAnalytics.expectedVsActual.length === 0 ? (
              <p className="text-xs text-muted-foreground">{isAr ? "لا توجد أوردرات." : "No orders."}</p>
            ) : (
              <ul className="divide-y divide-navy/10 text-xs">
                {report.financialAnalytics.expectedVsActual.slice(0, 8).map((row) => (
                  <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <div>
                      <span className="font-mono font-bold text-navy" dir="ltr">{row.code}</span>
                      <span className="ms-2 text-[11px] text-muted-foreground">
                        {row.hasActualExpenses ? (isAr ? "مسجّل" : "Actual") : (isAr ? "بدون مصروفات فعلية" : "No expenses")}
                      </span>
                    </div>
                    <div className="text-end font-mono" dir="ltr">
                      <span className="text-muted-foreground">Est {formatMoneyEgp(row.estCostEgp, locale)}</span>
                      <span className="mx-1.5">/</span>
                      <span className="font-bold text-navy">Act {formatMoneyEgp(row.actualCostEgp, locale)}</span>
                      {parseMoneyToMinor(row.actualCostEgp) > BigInt(0) ? (
                        <span className="ms-2 text-[10px] text-muted-foreground">({formatMoneyEgp(row.varianceEgp, locale)})</span>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* 6. Marketing Analytics (Honest Missing-Schema Reporting) */}
      <section className="space-y-3 rounded-2xl border border-navy/10 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-navy">
            <Megaphone className="h-4 w-4" aria-hidden="true" />
            {isAr ? "6. تحليلات التسويق (Marketing Analytics)" : "6. Marketing Analytics"}
          </h2>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold text-amber-900">
            {isAr ? "بيانات الحملات غير متوفرة بعد" : "Campaign schema not active"}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <div className="rounded-xl bg-mist/50 p-4">
            <p className="text-muted-foreground">{isAr ? "طلبات المشاركة عبر المنصة" : "Platform Participations"}</p>
            <p className="mt-1 text-lg font-bold text-navy" dir="ltr">{report.marketingAnalytics.participationRequestsTotal}</p>
          </div>
          <div className="rounded-xl bg-mist/50 p-4">
            <p className="text-muted-foreground">{isAr ? "المحوّلة إلى واتساب" : "WhatsApp Redirected"}</p>
            <p className="mt-1 text-lg font-bold text-navy" dir="ltr">{report.marketingAnalytics.whatsappRedirectedCount}</p>
          </div>
          <div className="rounded-xl bg-mist/50 p-4">
            <p className="text-muted-foreground">{isAr ? "معدل اعتماد الطلبات" : "Approval Rate"}</p>
            <p className="mt-1 text-lg font-bold text-navy" dir="ltr">{pctText(report.marketingAnalytics.participationApprovalRatePct)}</p>
          </div>
          <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50 p-4">
            <p className="text-amber-900">{isAr ? "تكلفة العميل المحتمل (CPL) / الاستحواذ (CAC)" : "CPL / CAC & Campaigns"}</p>
            <p className="mt-1 text-sm font-bold text-amber-900">
              {isAr ? "بيانات غير كافية" : "Insufficient data"}
            </p>
          </div>
        </div>

        <ul className="list-disc space-y-1 ps-5 text-xs text-muted-foreground">
          {(isAr ? report.marketingAnalytics.missingSourcesAr : report.marketingAnalytics.missingSourcesEn).map((msg) => (
            <li key={msg}>{msg}</li>
          ))}
        </ul>
      </section>

      {/* 7. Smart CEO Assistant */}
      <CeoAssistantPanel locale={locale} filters={filters} />

      <p className="text-center text-[11px] text-muted-foreground print:text-start">
        {isAr
          ? `تم توليد هذا التقرير بتاريخ ${fmtDate(report.meta.generatedAt)} — جميع الأرقام مشتقة مباشرة من قاعدة البيانات دون أي بيانات تقديرية أو تجريبية مخفية.`
          : `Report generated on ${fmtDate(report.meta.generatedAt)} — all figures are queried directly from PostgreSQL with no fabricated data.`}
      </p>
    </div>
  );
}
