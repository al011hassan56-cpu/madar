import Link from "next/link";
import { AlertTriangle, Building2, Factory, Layers } from "lucide-react";
import { ProductionUpdateForm } from "@/components/admin/order-operations-forms";
import { AssignFactoryForm } from "@/components/admin/trade-forms";
import { Button } from "@/components/ui/button";
import { orderStatusLabel, orderStatusToneClass } from "@/lib/admin-labels";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { getEffectivePermissions } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { SEVEN_PRODUCTION_STAGES } from "@/lib/trade-production";
import { applySevenStageWorkflowAction } from "@/server/actions/production";
import { computeOrderAlerts } from "@/server/services/audit.service";

export const dynamic = "force-dynamic";

export default async function ProductionTrackingPage() {
  const [user, { locale }] = await Promise.all([requireUser(), getDictionary()]);
  const isAr = locale === "ar";
  const perms = await getEffectivePermissions(user.role);

  const [orders, factories, qcRejectedAgg] = await prisma.$transaction([
    prisma.order.findMany({
      where: { isArchived: false, status: { notIn: ["CANCELLED"] } },
      include: {
        productionManager: { select: { name: true } },
        stages: { orderBy: { sortOrder: "asc" }, select: { id: true, sortOrder: true, titleAr: true, status: true } },
        qualityInspections: { select: { status: true } },
        productionAssignments: {
          orderBy: { createdAt: "desc" },
          include: { factory: { select: { name: true } } },
        },
        productionUpdates: { orderBy: { recordedAt: "desc" }, take: 3 },
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.factory.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, city: true, monthlyCapacity: true, avgLeadDays: true },
    }),
    prisma.qualityInspection.aggregate({ _sum: { rejectedQuantity: true } }),
  ]);

  const alerts = computeOrderAlerts(orders);
  const readyForAssignment = orders.filter(
    (o) =>
      o.status === "APPROVED" &&
      o.productionAssignments.length === 0,
  );
  const inProdCount = orders.filter((o) =>
    ["PRODUCTION_PLANNING", "RAW_MATERIALS_PREPARATION", "IN_PRODUCTION"].includes(o.status),
  ).length;
  const awaitingMaterialsCount = orders.filter(
    (o) => o.status === "RAW_MATERIALS_PREPARATION",
  ).length;
  const totalProduced = orders.reduce((s, o) => s + o.producedQuantity, 0);
  const totalRejected = qcRejectedAgg._sum.rejectedQuantity ?? 0;
  const nowMs = Date.now();
  const delayedCount = orders.filter((o) => {
    if (["COMPLETED", "DELIVERED"].includes(o.status)) return false;
    const due = o.finalDeliveryDate ?? o.expectedEndDate;
    return due ? due.getTime() < nowMs : false;
  }).length;

  // Group orders into the 7 Kanban manufacturing stages based on their current active stage
  const kanbanBuckets = SEVEN_PRODUCTION_STAGES.map((st) => ({
    ...st,
    orders: orders.filter((o) => {
      const active =
        o.stages.find((s) => s.status === "IN_PROGRESS") ??
        o.stages.find((s) => s.status === "PENDING");
      return active?.sortOrder === st.sortOrder;
    }),
  }));

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl bg-navy p-5 text-mist sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-lime text-navy">
            <Factory className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[11px] font-bold tracking-wide text-lime">MADAR PRODUCTION</p>
            <h1 className="text-xl font-bold sm:text-2xl">
              {isAr ? "إدارة التصنيع ومتابعة الإنتاج" : "Manufacturing & Production Management"}
            </h1>
            <p className="mt-1 text-xs text-mist/80">
              {isAr
                ? "إسناد الأوردرات المعتمدة للمصانع، لوحة Kanban للمراحل الـ 7، ومتابعة الكميات الفعلية."
                : "Assign approved orders, track the 7-stage Kanban workflow, and monitor actual quantities."}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/production/factories">
            <Button variant="accent" size="sm" className="font-bold">
              <Building2 className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? "شبكة المصانع والورش" : "Factories Network"}</span>
            </Button>
          </Link>
        </div>
      </header>

      {/* KPIs */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-navy/10 bg-white p-4">
          <p className="text-[11px] text-muted-foreground">{isAr ? "قيد التصنيع" : "In Production"}</p>
          <p className="mt-1 text-xl font-bold text-navy" dir="ltr">{inProdCount}</p>
        </div>
        <div className="rounded-xl border border-navy/10 bg-white p-4">
          <p className="text-[11px] text-muted-foreground">{isAr ? "بانتظار خامات" : "Awaiting Materials"}</p>
          <p className="mt-1 text-xl font-bold text-navy" dir="ltr">{awaitingMaterialsCount}</p>
        </div>
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
          <p className="text-[11px] text-amber-900">{isAr ? "أوردرات متأخرة" : "Delayed"}</p>
          <p className="mt-1 text-xl font-bold text-amber-900" dir="ltr">{delayedCount}</p>
        </div>
        <div className="rounded-xl border border-navy/10 bg-white p-4">
          <p className="text-[11px] text-muted-foreground">{isAr ? "الكميات المنتجة" : "Produced Qty"}</p>
          <p className="mt-1 text-xl font-bold text-navy" dir="ltr">{totalProduced.toLocaleString("en-US")}</p>
        </div>
        <div className="rounded-xl border border-navy/10 bg-white p-4">
          <p className="text-[11px] text-muted-foreground">{isAr ? "الكميات المرفوضة (QC)" : "Rejected Qty"}</p>
          <p className="mt-1 text-xl font-bold text-navy" dir="ltr">{totalRejected.toLocaleString("en-US")}</p>
        </div>
      </div>

      {/* Approved from MADAR Trade — Ready for Manual Factory Assignment */}
      {readyForAssignment.length > 0 ? (
        <section className="rounded-2xl border border-lime bg-lime/15 p-5 space-y-4">
          <div>
            <h2 className="text-base font-bold text-navy">
              {isAr
                ? `أوردرات معتمدة من MADAR Trade جاهزة لإسناد مصنع (${readyForAssignment.length})`
                : `Approved Trade Orders Ready for Assignment (${readyForAssignment.length})`}
            </h2>
            <p className="text-xs text-navy/80">
              {isAr
                ? "لا يتم إسناد أي أوردر تلقائياً؛ يرجى اختيار المصنع وتسجيل سبب الاختيار والتكلفة."
                : "Orders are never auto-assigned without manager approval."}
            </p>
          </div>
          <div className="space-y-3">
            {readyForAssignment.map((o) => (
              <div key={o.id} className="rounded-xl border border-navy/10 bg-white p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-mono font-bold text-navy" dir="ltr">{o.code}</span>
                    <span className="ms-2 font-bold text-navy">{isAr ? o.titleAr : o.titleEn}</span>
                    <span className="ms-2 text-muted-foreground">{o.targetQuantity} {isAr ? "قطعة" : "pcs"} · {o.city}</span>
                  </div>
                  <Link href={`/admin/orders/${o.id}`} className="font-semibold text-navy underline">
                    {isAr ? "تفاصيل الأوردر" : "Order Details"}
                  </Link>
                </div>
                {perms.canApprove && factories.length > 0 ? (
                  <AssignFactoryForm orderId={o.id} defaultQty={o.targetQuantity} factories={factories} locale={locale} />
                ) : (
                  <p className="text-xs text-amber-800">
                    {factories.length === 0
                      ? isAr ? "أضف مصنعاً أولاً من صفحة شبكة المصانع." : "Add a factory first."
                      : isAr ? "الإسناد يتطلب صلاحية اعتماد الإنتاج." : "Requires approval permission."}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* 7-Stage Manufacturing Kanban Board */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-navy">
          <Layers className="h-4 w-4" aria-hidden="true" />
          {isAr ? "لوحة Kanban لمراحل التصنيع (7 مراحل)" : "7-Stage Manufacturing Kanban"}
        </h2>
        <div className="flex gap-3 overflow-x-auto pb-3">
          {kanbanBuckets.map((col) => (
            <div key={col.sortOrder} className="w-60 shrink-0 rounded-2xl border border-navy/10 bg-mist/60 p-3 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-navy">
                <span>{col.sortOrder}. {isAr ? col.titleAr : col.titleEn}</span>
                <span className="rounded-full bg-navy px-2 py-0.5 text-[10px] text-lime">
                  {col.orders.length}
                </span>
              </div>
              {col.orders.length === 0 ? (
                <p className="rounded-lg border border-dashed border-navy/15 py-6 text-center text-[11px] text-muted-foreground">
                  —
                </p>
              ) : (
                col.orders.map((ord) => (
                  <Link
                    key={ord.id}
                    href={`/admin/orders/${ord.id}`}
                    className="block rounded-xl border border-navy/10 bg-white p-3 text-xs shadow-xs hover:border-navy/30"
                  >
                    <p className="font-mono font-bold text-navy" dir="ltr">{ord.code}</p>
                    <p className="mt-0.5 truncate font-semibold text-navy">{isAr ? ord.titleAr : ord.titleEn}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {ord.factoryName} · {ord.producedQuantity}/{ord.targetQuantity}
                    </p>
                  </Link>
                ))
              )}
            </div>
          ))}
        </div>
      </section>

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

      {/* Active Orders List (preserved existing forms) */}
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
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {order.stages.length < 7 && perms.canEdit ? (
                    <form action={applySevenStageWorkflowAction}>
                      <input type="hidden" name="orderId" value={order.id} />
                      <Button type="submit" variant="ghost" size="sm">
                        {isAr ? "تفعيل 7 مراحل" : "Add 7 Stages"}
                      </Button>
                    </form>
                  ) : null}
                  <Link href={`/admin/orders/${order.id}`}>
                    <Button variant="outline" size="sm">{isAr ? "فتح الأوردر" : "Open Order"}</Button>
                  </Link>
                </div>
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

              {perms.canEdit ? (
                <div className="border-t border-navy/10 pt-3">
                  <ProductionUpdateForm orderId={order.id} currentProduced={order.producedQuantity} locale={locale} />
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </div>
  );
}
