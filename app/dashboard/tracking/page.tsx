import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Calendar,
  Check,
  CheckCheck,
  Clock,
  Play,
} from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import {
  StatusBadge,
  stageStatusTone,
} from "@/components/orders/status-badge";
import { Button } from "@/components/ui/button";
import { orderStatusLabel, orderStatusToneClass } from "@/lib/admin-labels";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";
import { markCustomerNotificationReadAction } from "@/server/actions/tracking";

export const dynamic = "force-dynamic";

export default async function CustomerOrderTrackingPage() {
  const [user, { locale, t }] = await Promise.all([
    requireUser(),
    getDictionary(),
  ]);
  const isAr = locale === "ar";
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const [participations, notifications] = await prisma.$transaction([
    prisma.orderParticipation.findMany({
      where: {
        userId: user.id,
        status: { in: ["PENDING", "APPROVED"] },
      },
      orderBy: { createdAt: "desc" },
      select: {
        orderId: true,
        order: {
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
            finalDeliveryDate: true,
            updatedAt: true,
            imageMime: true,
            stages: {
              orderBy: { sortOrder: "asc" },
              select: {
                id: true,
                sortOrder: true,
                titleAr: true,
                titleEn: true,
                status: true,
                startedAt: true,
                completedAt: true,
                updatedBy: { select: { name: true } },
              },
            },
            productionUpdates: {
              where: { isPublic: true },
              orderBy: { recordedAt: "desc" },
              take: 5,
              select: {
                id: true,
                producedQuantity: true,
                progressPercent: true,
                notes: true,
                delayReason: true,
                recordedAt: true,
                recordedBy: { select: { name: true } },
              },
            },
            documents: {
              where: { isPublic: true, category: "PRODUCTION_PHOTO" },
              orderBy: { createdAt: "desc" },
              take: 8,
              select: {
                id: true,
                fileName: true,
                mimeType: true,
                createdAt: true,
              },
            },
          },
        },
      },
    }),
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
  ]);

  // Deduplicate orders if the customer participated multiple times on the same order.
  const seen = new Set<string>();
  const orders = participations
    .map((p) => p.order)
    .filter((o) => {
      if (seen.has(o.id)) return false;
      seen.add(o.id);
      return true;
    });

  const fmtDate = (d: Date | null) =>
    d
      ? new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-GB", {
          dateStyle: "medium",
        }).format(d)
      : "—";

  const fmtDateTime = (d: Date) =>
    new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-GB", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(d);

  return (
    <PageShell locale={locale} t={t}>
      <section className="bg-navy text-mist">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-mist/80 hover:text-lime"
          >
            <BackIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.nav.dashboard}</span>
          </Link>
          <h1 className="mt-3 text-2xl font-bold sm:text-3xl">
            {isAr ? "متابعة أوردراتي" : "Track My Orders"}
          </h1>
          <p className="mt-1 text-sm text-mist/80">
            {isAr
              ? "تابع مراحل التصنيع، نسبة الإنجاز الحقيقية، آخر التحديثات والصور المنشورة لأوردراتك."
              : "Follow real manufacturing stages, verified progress, published updates, and photos for your orders."}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
        {/* Notifications Feed */}
        {notifications.length > 0 ? (
          <div className="rounded-2xl border border-navy/10 bg-white p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-bold text-navy">
                <Bell className="h-4 w-4" aria-hidden="true" />
                {isAr ? "إشعارات أوردراتي" : "Order Notifications"}
              </h2>
              <form action={markCustomerNotificationReadAction}>
                <input type="hidden" name="notificationId" value="ALL" />
                <Button type="submit" variant="outline" size="sm">
                  <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isAr ? "تحديد الكل كمقروء" : "Mark all read"}</span>
                </Button>
              </form>
            </div>
            <ul className="space-y-2 text-xs">
              {notifications.map((n) => (
                <li
                  key={n.id}
                  className={cn(
                    "flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3",
                    n.isRead
                      ? "border-navy/10 opacity-75"
                      : "border-lime bg-lime/15",
                  )}
                >
                  <div>
                    <p className="font-bold text-navy">
                      {isAr ? n.titleAr : n.titleEn}
                    </p>
                    <p className="text-muted-foreground">
                      {isAr ? n.bodyAr : n.bodyEn}
                    </p>
                  </div>
                  <span className="text-[11px] text-muted-foreground" dir="ltr">
                    {fmtDateTime(n.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {/* Tracked Orders */}
        {orders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-navy/20 bg-white p-12 text-center">
            <p className="text-sm text-muted-foreground">
              {isAr
                ? "لا توجد أوردرات مرتبطة بحسابك حالياً."
                : "No orders are linked to your account yet."}
            </p>
            <div className="mt-5">
              <Link href="/orders">
                <Button variant="primary" size="sm">
                  {t.nav.orders}
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => {
              const pct =
                order.targetQuantity > 0
                  ? Math.min(100, Math.floor((order.producedQuantity * 100) / order.targetQuantity))
                  : 0;
              const currentStage =
                order.stages.find((s) => s.status === "IN_PROGRESS") ??
                order.stages.find((s) => s.status === "PENDING") ??
                order.stages[order.stages.length - 1];
              const latestUpdate = order.productionUpdates[0];
              const due = order.finalDeliveryDate ?? order.expectedEndDate;

              return (
                <article
                  key={order.id}
                  className="space-y-5 rounded-2xl border border-navy/10 bg-white p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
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
                      <h2 className="text-lg font-bold text-navy">
                        {isAr ? order.titleAr : order.titleEn}
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        {order.factoryName} · {order.city}
                      </p>
                      <div className="pt-1">
                        <Link href={`/dashboard/orders/${order.id}/control-room`}>
                          <Button variant="accent" size="sm" className="font-bold">
                            {isAr
                              ? "فتح غرفة قيادة الأوردر"
                              : "Open Order Control Room"}
                          </Button>
                        </Link>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 text-xs">
                      <div className="rounded-xl bg-mist/60 px-3.5 py-2 text-center">
                        <p className="text-[11px] text-muted-foreground">
                          {isAr ? "المرحلة الحالية" : "Current Stage"}
                        </p>
                        <p className="mt-0.5 font-bold text-navy">
                          {currentStage
                            ? isAr
                              ? currentStage.titleAr
                              : currentStage.titleEn
                            : "—"}
                        </p>
                      </div>
                      <div className="rounded-xl bg-mist/60 px-3.5 py-2 text-center">
                        <p className="text-[11px] text-muted-foreground">
                          {isAr ? "موعد التسليم المتوقع" : "Expected Delivery"}
                        </p>
                        <p className="mt-0.5 inline-flex items-center gap-1 font-bold text-navy">
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                          {fmtDate(due)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Verified Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-navy">
                      <span>{isAr ? "نسبة الإنجاز الفعلية" : "Actual Progress"}</span>
                      <span dir="ltr">
                        {pct}% ({order.producedQuantity} / {order.targetQuantity})
                      </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-navy/10">
                      <div
                        className="h-full rounded-full bg-lime transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Latest Published Update */}
                  {latestUpdate ? (
                    <div className="rounded-xl border border-navy/10 bg-mist/40 p-4 text-xs space-y-1">
                      <div className="flex flex-wrap justify-between gap-2 font-bold text-navy">
                        <span>{isAr ? "آخر تحديث منشور" : "Latest Published Update"}</span>
                        <span className="font-normal text-muted-foreground" dir="ltr">
                          {fmtDateTime(latestUpdate.recordedAt)}
                        </span>
                      </div>
                      {latestUpdate.notes ? (
                        <p className="text-navy/85">{latestUpdate.notes}</p>
                      ) : null}
                      {latestUpdate.delayReason ? (
                        <p className="font-medium text-amber-800">
                          {isAr ? "ملاحظة تأخير: " : "Delay note: "}
                          {latestUpdate.delayReason}
                        </p>
                      ) : null}
                    </div>
                  ) : null}

                  {/* Published Progress Photos */}
                  {order.documents.length > 0 ? (
                    <div className="space-y-2">
                      <h3 className="text-sm font-bold text-navy">
                        {isAr ? "صور وتقارير التقدم المنشورة" : "Published Progress Photos"}
                      </h3>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {order.documents.map((doc) =>
                          doc.mimeType.startsWith("image/") ? (
                            <a
                              key={doc.id}
                              href={`/api/customer/documents/${doc.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="overflow-hidden rounded-xl border border-navy/10 bg-mist"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={`/api/customer/documents/${doc.id}`}
                                alt={doc.fileName}
                                loading="lazy"
                                className="aspect-square w-full object-cover"
                              />
                            </a>
                          ) : (
                            <a
                              key={doc.id}
                              href={`/api/customer/documents/${doc.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-center rounded-xl border border-navy/10 bg-mist p-3 text-center text-xs font-semibold text-navy underline"
                            >
                              {doc.fileName}
                            </a>
                          ),
                        )}
                      </div>
                    </div>
                  ) : null}

                  {/* Production Timeline */}
                  <div className="space-y-2.5">
                    <h3 className="text-sm font-bold text-navy">
                      {isAr ? "سجل مراحل التصنيع (Production Timeline)" : "Production Timeline"}
                    </h3>
                    <ol className="space-y-2">
                      {order.stages.map((stage) => {
                        const done = stage.status === "COMPLETED";
                        const active = stage.status === "IN_PROGRESS";
                        return (
                          <li
                            key={stage.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-navy/10 px-3.5 py-2.5 text-xs"
                          >
                            <div className="flex items-center gap-2.5">
                              <span
                                className={cn(
                                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                                  done && "bg-lime text-navy",
                                  active && "bg-navy text-lime",
                                  !done && !active && "bg-navy/10 text-navy/60",
                                )}
                              >
                                {done ? (
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : active ? (
                                  <Play className="h-3 w-3" aria-hidden="true" />
                                ) : (
                                  stage.sortOrder
                                )}
                              </span>
                              <span className="font-semibold text-navy">
                                {isAr ? stage.titleAr : stage.titleEn}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              {stage.startedAt ? (
                                <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                                  <Clock className="h-3 w-3" aria-hidden="true" />
                                  {fmtDate(stage.startedAt)}
                                </span>
                              ) : null}
                              {stage.completedAt ? (
                                <span className="text-[11px] font-medium text-navy">
                                  → {fmtDate(stage.completedAt)}
                                </span>
                              ) : null}
                              {stage.updatedBy?.name ? (
                                <span className="text-[11px] text-muted-foreground">
                                  · {stage.updatedBy.name}
                                </span>
                              ) : null}
                              <StatusBadge
                                label={t.statuses.stage[stage.status]}
                                tone={stageStatusTone(stage.status)}
                              />
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </div>

                  {/* Published Production Updates History */}
                  {order.productionUpdates.length > 1 ? (
                    <div className="space-y-2">
                      <h3 className="text-sm font-bold text-navy">
                        {isAr ? "سجل تحديثات الإنتاج المنشورة" : "Published Progress History"}
                      </h3>
                      <ul className="space-y-2 text-xs">
                        {order.productionUpdates.slice(1).map((upd) => (
                          <li
                            key={upd.id}
                            className="rounded-xl border border-navy/10 bg-mist/30 p-3 space-y-1"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-navy">
                              <span dir="ltr">
                                {upd.producedQuantity} / {order.targetQuantity} ({upd.progressPercent}%)
                              </span>
                              <span className="font-normal text-muted-foreground" dir="ltr">
                                {upd.recordedBy?.name ?? "—"} · {fmtDateTime(upd.recordedAt)}
                              </span>
                            </div>
                            {upd.notes ? <p className="text-navy/85">{upd.notes}</p> : null}
                            {upd.delayReason ? (
                              <p className="font-medium text-amber-800">
                                {isAr ? "سبب التأخير: " : "Delay: "}
                                {upd.delayReason}
                              </p>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </PageShell>
  );
}
