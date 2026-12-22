import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { ProductionUpdateForm } from "@/components/admin/order-operations-forms";
import { Button } from "@/components/ui/button";
import { orderStatusLabel, orderStatusToneClass } from "@/lib/admin-labels";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { getEffectivePermissions } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { computeOrderAlerts } from "@/server/services/audit.service";

export const dynamic = "force-dynamic";

export default async function ProductionTrackingPage() {
  const [user, { locale }] = await Promise.all([requireUser(), getDictionary()]);
  const isAr = locale === "ar";
  const perms = await getEffectivePermissions(user.role);

  const orders = await prisma.order.findMany({
    where: { isArchived: false, status: { notIn: ["CANCELLED"] } },
    include: {
      productionManager: { select: { name: true } },
      qualityInspections: { select: { status: true } },
      productionUpdates: { orderBy: { recordedAt: "desc" }, take: 3 },
    },
    orderBy: { updatedAt: "desc" },
  });

  const alerts = computeOrderAlerts(orders);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy">
          {isAr ? "متابعة الإنتاج" : "Production Tracking"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {isAr
            ? "نسب الإنجاز تُحسب حصرياً من كميات الإنتاج الفعلية المسجلة."
            : "Progress percentages are calculated strictly from recorded production quantities."}
        </p>
      </div>

      {alerts.length > 0 ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-amber-900">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            {isAr ? `تنبيهات الإنتاج (${alerts.length})` : `Production Alerts (${alerts.length})`}
          </h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 text-xs">
            {alerts.map((a, idx) => (
              <Link key={`${a.orderId}-${idx}`} href={`/admin/orders/${a.orderId}`} className="rounded-lg border border-amber-200 bg-white p-2.5">
                <span className="font-mono font-bold text-navy" dir="ltr">{a.orderCode}</span>
                <p className="mt-0.5 text-muted-foreground">{isAr ? a.detailAr : a.detailEn}</p>
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      {orders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-navy/20 bg-white p-12 text-center text-sm text-muted-foreground">
          {isAr ? "لا توجد أوردرات إنتاج حالياً." : "No active production orders yet."}
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const pct =
              order.targetQuantity > 0
                ? Math.min(100, Math.floor((order.producedQuantity * 100) / order.targetQuantity))
                : 0;
            const remaining = Math.max(0, order.targetQuantity - order.producedQuantity);

            return (
              <article key={order.id} className="rounded-xl border border-navy/10 bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-navy" dir="ltr">{order.code}</span>
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${orderStatusToneClass(order.status)}`}>
                        {orderStatusLabel(order.status, locale)}
                      </span>
                    </div>
                    <h2 className="mt-1 text-base font-bold text-navy">
                      {isAr ? order.titleAr : order.titleEn}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {order.factoryName} · {order.city}
                      {order.productionManager ? ` · ${order.productionManager.name}` : ""}
                    </p>
                  </div>
                  <Link href={`/admin/orders/${order.id}`}>
                    <Button variant="outline" size="sm">{isAr ? "فتح الأوردر" : "Open Order"}</Button>
                  </Link>
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap justify-between text-xs font-medium text-navy">
                    <span dir="ltr">
                      {order.producedQuantity} / {order.targetQuantity} ({isAr ? `متبقي: ${remaining}` : `Remaining: ${remaining}`})
                    </span>
                    <span className="font-bold" dir="ltr">{pct}%</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-navy/10">
                    <div className="h-full rounded-full bg-lime" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                {order.delayReason ? (
                  <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
                    {isAr ? "سبب التأخير: " : "Delay reason: "}{order.delayReason}
                  </p>
                ) : null}

                {perms.canEdit ? (
                  <div className="border-t border-navy/10 pt-3">
                    <ProductionUpdateForm orderId={order.id} currentProduced={order.producedQuantity} locale={locale} />
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
