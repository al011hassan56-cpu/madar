import { Factory, ShieldAlert } from "lucide-react";
import {
  FactoryProgressForm,
  FactoryStageUpdateForm,
} from "@/components/admin/factory-forms";
import {
  StatusBadge,
  stageStatusTone,
} from "@/components/orders/status-badge";
import { orderStatusLabel, orderStatusToneClass } from "@/lib/admin-labels";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function FactoryPortalPage() {
  const [user, { locale, t }] = await Promise.all([
    requireUser(),
    getDictionary(),
  ]);
  const isAr = locale === "ar";

  const isGlobalOps =
    user.role === "SUPER_ADMIN" ||
    user.role === "ADMIN" ||
    user.role === "OPERATIONS_MANAGER" ||
    user.role === "QUALITY_CONTROL";
  const isFactoryRole = user.role === "FACTORY_MANAGER";

  if (!isGlobalOps && !isFactoryRole) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-navy/10 bg-white p-10 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-navy" aria-hidden="true" />
        <h1 className="mt-3 text-lg font-bold text-navy">
          {isAr ? "لوحة المصنع غير متاحة لهذا الدور" : "Factory portal unavailable for this role"}
        </h1>
      </div>
    );
  }

  const dbUser = isFactoryRole
    ? await prisma.user.findUnique({
        where: { id: user.id },
        select: { assignedFactoryId: true },
      })
    : null;

  // Factory users strictly see ONLY orders assigned to their factory or managed by them.
  // No pricing, selling values, margins, or customer contact data are queried or exposed here.
  const where = isFactoryRole
    ? {
        isArchived: false,
        status: { notIn: ["CANCELLED" as const] },
        OR: [
          { productionManagerId: user.id },
          ...(dbUser?.assignedFactoryId
            ? [{ factoryId: dbUser.assignedFactoryId }]
            : []),
        ],
      }
    : {
        isArchived: false,
        status: { notIn: ["CANCELLED" as const] },
      };

  const orders = await prisma.order.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      code: true,
      titleAr: true,
      titleEn: true,
      factoryName: true,
      city: true,
      status: true,
      targetQuantity: true,
      producedQuantity: true,
      expectedEndDate: true,
      delayReason: true,
      stages: {
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          sortOrder: true,
          titleAr: true,
          titleEn: true,
          status: true,
          notes: true,
          startedAt: true,
          completedAt: true,
        },
      },
    },
  });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-navy p-5 text-mist sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-lime text-navy">
            <Factory className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-bold sm:text-2xl">
              {isAr ? "لوحة المصنع لتحديث التصنيع" : "Factory Production Portal"}
            </h1>
            <p className="text-xs text-mist/80">
              {isAr
                ? "تحديث المراحل، تسجيل الكميات المنفذة، رفع صور التقدم، والإبلاغ عن التأخير أو المشاكل. (لا تظهر الأسعار أو البيانات التجارية)"
                : "Update stages, record produced quantities, upload progress photos, and report delays. Financial data is hidden."}
            </p>
          </div>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-navy/20 bg-white p-12 text-center text-sm text-muted-foreground">
          {isAr
            ? "لا توجد أوردرات مسندة إلى مصنعك حالياً."
            : "No orders are currently assigned to your factory."}
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => {
            const pct =
              order.targetQuantity > 0
                ? Math.min(100, Math.floor((order.producedQuantity * 100) / order.targetQuantity))
                : 0;
            const remaining = Math.max(0, order.targetQuantity - order.producedQuantity);

            return (
              <article
                key={order.id}
                className="space-y-5 rounded-2xl border border-navy/10 bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-navy" dir="ltr">
                        {order.code}
                      </span>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${orderStatusToneClass(order.status)}`}
                      >
                        {orderStatusLabel(order.status, locale)}
                      </span>
                    </div>
                    <h2 className="mt-1 text-lg font-bold text-navy">
                      {isAr ? order.titleAr : order.titleEn}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {order.factoryName} · {order.city}
                    </p>
                  </div>
                  <div className="text-end text-xs">
                    <p className="font-bold text-navy" dir="ltr">
                      {order.producedQuantity} / {order.targetQuantity} ({pct}%)
                    </p>
                    <p className="text-muted-foreground">
                      {isAr ? `المتبقي: ${remaining}` : `Remaining: ${remaining}`}
                    </p>
                  </div>
                </div>

                <div className="h-2.5 w-full overflow-hidden rounded-full bg-navy/10">
                  <div
                    className="h-full rounded-full bg-lime"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                {/* Progress & Photo Update Form */}
                <div className="rounded-xl border border-navy/10 bg-mist/40 p-4 space-y-3">
                  <h3 className="text-sm font-bold text-navy">
                    {isAr ? "تسجيل تقدم العمل والكميات والصور" : "Log Progress, Quantity & Photos"}
                  </h3>
                  <FactoryProgressForm
                    orderId={order.id}
                    currentProduced={order.producedQuantity}
                    targetQuantity={order.targetQuantity}
                    defaultExpectedEnd={
                      order.expectedEndDate
                        ? order.expectedEndDate.toISOString().slice(0, 10)
                        : ""
                    }
                    locale={locale}
                  />
                </div>

                {/* Stage-by-stage updates */}
                <div className="space-y-2.5">
                  <h3 className="text-sm font-bold text-navy">
                    {isAr ? "مراحل التصنيع" : "Manufacturing Stages"}
                  </h3>
                  {order.stages.map((stage) => (
                    <div
                      key={stage.id}
                      className="space-y-2 rounded-xl border border-navy/10 p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-navy">
                          {stage.sortOrder}. {isAr ? stage.titleAr : stage.titleEn}
                        </span>
                        <StatusBadge
                          label={t.statuses.stage[stage.status]}
                          tone={stageStatusTone(stage.status)}
                        />
                      </div>
                      <FactoryStageUpdateForm
                        orderId={order.id}
                        stageId={stage.id}
                        currentStatus={stage.status}
                        defaultNotes={stage.notes ?? ""}
                        locale={locale}
                      />
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
