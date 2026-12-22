import Link from "next/link";
import { AlertTriangle, PlusCircle } from "lucide-react";
import { DashboardCharts } from "@/components/admin/dashboard-charts";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { formatMoneyEgp } from "@/lib/money";
import { getEffectivePermissions } from "@/lib/permissions";
import { getEnterpriseDashboard } from "@/server/services/admin.service";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [user, { locale }] = await Promise.all([requireUser(), getDictionary()]);
  const isAr = locale === "ar";
  const perms = await getEffectivePermissions(user.role);
  const data = await getEnterpriseDashboard(perms.canViewMoney);

  const kpiCards = [
    { label: isAr ? "إجمالي الأوردرات" : "Total Orders", value: data.kpis.totalOrders.toLocaleString("en-US") },
    { label: isAr ? "الأوردرات النشطة" : "Active Orders", value: data.kpis.activeOrders.toLocaleString("en-US") },
    { label: isAr ? "بانتظار المراجعة" : "Pending Review", value: data.kpis.pendingReview.toLocaleString("en-US") },
    { label: isAr ? "قيد الإنتاج" : "In Production", value: data.kpis.inProduction.toLocaleString("en-US") },
    { label: isAr ? "متأخرة" : "Delayed Orders", value: data.kpis.delayedOrders.toLocaleString("en-US"), highlight: data.kpis.delayedOrders > 0 },
    { label: isAr ? "مكتملة" : "Completed Orders", value: data.kpis.completedOrders.toLocaleString("en-US") },
    { label: isAr ? "إجمالي الإنتاج (وحدة)" : "Total Produced Qty", value: data.kpis.totalProductionQuantity.toLocaleString("en-US") },
    { label: isAr ? "إجمالي المسلَّم (وحدة)" : "Total Delivered Qty", value: data.kpis.totalDeliveredQuantity.toLocaleString("en-US") },
    ...(perms.canViewMoney
      ? [
          {
            label: isAr ? "إجمالي قيمة البيع" : "Total Sales Value",
            value: formatMoneyEgp(data.kpis.totalSalesValueEgp ?? "0.00", locale),
          },
          {
            label: isAr ? "التكاليف التقديرية" : "Est. Production Costs",
            value: formatMoneyEgp(data.kpis.estimatedProductionCostEgp ?? "0.00", locale),
          },
          {
            label: isAr ? "التكاليف الفعلية المسجلة" : "Actual Production Costs",
            value: formatMoneyEgp(data.kpis.actualProductionCostEgp ?? "0.00", locale),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy">
            {isAr ? "لوحة مؤشرات مدار" : "MADAR Operations Dashboard"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isAr
              ? "كل المؤشرات والرسوم البيانية محسوبة مباشرة من قاعدة بيانات PostgreSQL."
              : "All metrics and charts are computed live from PostgreSQL."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/orders">
            <Button variant="outline" size="sm">
              {isAr ? "إدارة الأوردرات" : "Manage Orders"}
            </Button>
          </Link>
          {perms.canCreate ? (
            <Link href="/admin/orders/new">
              <Button variant="primary" size="sm">
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? "أوردر جديد" : "New Order"}</span>
              </Button>
            </Link>
          ) : null}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className={
              card.highlight
                ? "rounded-xl border border-amber-300 bg-amber-50 p-4"
                : "rounded-xl border border-navy/10 bg-white p-4"
            }
          >
            <p className="text-xs font-medium text-muted-foreground">
              {card.label}
            </p>
            <p className="mt-2 text-xl font-bold text-navy" dir="ltr">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Active Alerts */}
      {data.alerts.length > 0 ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-amber-900">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            {isAr ? "تنبيهات تحتاج متابعة" : "Active Operational Alerts"}
          </h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {data.alerts.slice(0, 6).map((alert, idx) => (
              <Link
                key={`${alert.orderId}-${alert.kind}-${idx}`}
                href={`/admin/orders/${alert.orderId}`}
                className="rounded-lg border border-amber-200 bg-white p-3 text-xs hover:border-amber-400"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-navy" dir="ltr">
                    {alert.orderCode}
                  </span>
                  <span className="font-semibold text-amber-900">
                    {isAr ? alert.titleAr : alert.titleEn}
                  </span>
                </div>
                <p className="mt-1 text-muted-foreground">
                  {isAr ? alert.detailAr : alert.detailEn}
                </p>
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      {/* 6 Charts */}
      <DashboardCharts charts={data.charts} locale={locale} />

      {/* Recent Activities */}
      <div className="rounded-xl border border-navy/10 bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-navy">
            {isAr ? "أحدث الأنشطة (Recent Activities)" : "Recent Activities"}
          </h2>
          <Link
            href="/admin/activity"
            className="text-xs font-semibold text-navy underline underline-offset-4"
          >
            {isAr ? "عرض السجل الكامل" : "View full log"}
          </Link>
        </div>

        {data.recentActivities.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">
            {isAr
              ? "لا توجد أنشطة مسجلة بعد."
              : "No recorded activities yet."}
          </p>
        ) : (
          <ul className="divide-y divide-navy/10 text-xs">
            {data.recentActivities.map((act) => (
              <li
                key={act.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-navy/10 px-2 py-0.5 font-mono font-semibold text-navy">
                    {act.action}
                  </span>
                  <span className="text-navy font-medium">
                    {act.entityType}
                  </span>
                  <span className="font-mono text-muted-foreground" dir="ltr">
                    {act.entityId.slice(0, 10)}
                  </span>
                  {act.userName ? (
                    <span className="text-muted-foreground">
                      · {act.userName}
                    </span>
                  ) : null}
                </div>
                <span className="text-muted-foreground" dir="ltr">
                  {new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-GB", {
                    dateStyle: "short",
                    timeStyle: "short",
                  }).format(new Date(act.createdAt))}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
