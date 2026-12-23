import Link from "next/link";
import { ArrowLeft, ArrowRight, Building2, Calendar, MapPin } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import {
  AttendanceRequestForm,
} from "@/components/orders/order-forms";
import { ParticipationModal } from "@/components/orders/participation-modal";
import { OrderRoadmap } from "@/components/orders/order-roadmap";
import {
  StatusBadge,
  orderStatusTone,
} from "@/components/orders/status-badge";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { formatMoneyEgp } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { getOrderDetail } from "@/server/services/order.service";

export const dynamic = "force-dynamic";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [{ locale, t }, user, result] = await Promise.all([
    getDictionary(),
    getCurrentUser(),
    getOrderDetail(id),
  ]);
  const BackIcon = locale === "ar" ? ArrowRight : ArrowLeft;

  if (!result.ok) {
    return (
      <PageShell locale={locale} t={t}>
        <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-8 text-center text-sm text-amber-900">
            {t.common.dbUnavailable}
          </div>
        </section>
      </PageShell>
    );
  }

  if (!result.data) {
    return (
      <PageShell locale={locale} t={t}>
        <section className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
          <h1 className="text-2xl font-bold text-navy">{t.orders.notFoundTitle}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {t.orders.notFoundBody}
          </p>
          <div className="mt-6">
            <Link href="/orders">
              <Button variant="primary">{t.nav.orders}</Button>
            </Link>
          </div>
        </section>
      </PageShell>
    );
  }

  const order = result.data;
  const title = locale === "ar" ? order.titleAr : order.titleEn;
  const description = locale === "ar" ? order.descriptionAr : order.descriptionEn;
  const CLOSED_STATUSES = new Set(["CANCELLED", "COMPLETED", "DELIVERED", "ON_HOLD"]);
  const isClosed = CLOSED_STATUSES.has(order.status);

  const [extraOrder, reservedAgg] = await Promise.all([
    prisma.order
      .findUnique({
        where: { id: order.id },
        select: { minimumQuantity: true },
      })
      .catch(() => null),
    prisma.orderParticipation
      .aggregate({
        where: {
          orderId: order.id,
          status: { in: ["PENDING", "APPROVED"] },
        },
        _sum: { quantity: true },
      })
      .catch(() => ({ _sum: { quantity: 0 } })),
  ]);

  const reservedQty = reservedAgg._sum.quantity ?? 0;
  const availableQuantity = Math.max(0, order.targetQuantity - reservedQty);
  const minimumQuantity = extraOrder?.minimumQuantity ?? null;
  const closedReason = isClosed
    ? locale === "ar"
      ? `حالة الأوردر الحالية: ${t.statuses.order[order.status]}`
      : `Current order status: ${t.statuses.order[order.status]}`
    : undefined;

  return (
    <PageShell locale={locale} t={t}>
      <section className="bg-navy text-mist">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <Link
            href="/orders"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-mist/80 hover:text-lime"
          >
            <BackIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.nav.orders}</span>
          </Link>

          <div className="mt-4 flex flex-wrap items-start justify-between gap-6">
            <div className="flex max-w-2xl flex-col gap-4 sm:flex-row sm:items-start">
              {order.imageUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={order.imageUrl}
                  alt={title}
                  className="h-36 w-36 shrink-0 rounded-xl border border-mist/20 bg-mist/10 object-cover sm:h-40 sm:w-40"
                />
              ) : null}
              <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-lime" dir="ltr">
                  {order.code}
                </span>
                <StatusBadge
                  label={t.statuses.order[order.status]}
                  tone={orderStatusTone(order.status)}
                />
              </div>
              <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
              <p className="text-sm leading-relaxed text-mist/80">
                {description}
              </p>
              <div className="flex flex-wrap gap-4 pt-2 text-xs text-mist/75">
                <span className="inline-flex items-center gap-1">
                  <Building2 className="h-4 w-4 text-lime" aria-hidden="true" />
                  {order.factoryName}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-4 w-4 text-lime" aria-hidden="true" />
                  {order.city}
                </span>
                {order.expectedEndDate ? (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-4 w-4 text-lime" aria-hidden="true" />
                    {new Intl.DateTimeFormat(
                      locale === "ar" ? "ar-EG" : "en-GB",
                    ).format(new Date(order.expectedEndDate))}
                  </span>
                ) : null}
              </div>
              </div>
            </div>

            <div className="w-full max-w-xs rounded-xl border border-mist/15 bg-mist/5 p-5 text-xs">
              <div className="space-y-2.5">
                <div className="flex justify-between">
                  <span className="text-mist/70">{t.orders.targetQty}</span>
                  <span className="font-bold text-mist" dir="ltr">
                    {order.targetQuantity.toLocaleString("en-US")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-mist/70">{t.orders.unitPrice}</span>
                  <span className="font-bold text-mist" dir="ltr">
                    {formatMoneyEgp(order.unitPrice, locale)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-mist/70">{t.orders.totalBudget}</span>
                  <span className="font-bold text-mist" dir="ltr">
                    {formatMoneyEgp(order.totalBudget, locale)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-mist/70">{t.orders.funded}</span>
                  <span className="font-bold text-lime" dir="ltr">
                    {formatMoneyEgp(order.fundedAmount, locale)}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-mist/15">
                  <div
                    className="h-full rounded-full bg-lime"
                    style={{ width: `${order.fundingPercent}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-mist/75">
                  <span>{t.orders.fundingProgress}</span>
                  <span className="font-semibold text-lime" dir="ltr">
                    {order.fundingPercent}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-8 px-4 py-10 pb-24 sm:px-6 md:pb-10 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-navy">
              {t.orders.roadmapTitle}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t.orders.roadmapSubtitle}
            </p>
          </div>
          <OrderRoadmap stages={order.stages} locale={locale} t={t} />
        </div>

        <aside className="space-y-6">
          <div id="attendance" className="scroll-mt-20 rounded-xl border border-navy/10 bg-white p-6">
            <h2 className="text-base font-bold text-navy">
              {t.orders.attendanceTitle}
            </h2>
            <p className="mt-1 mb-4 text-xs leading-relaxed text-muted-foreground">
              {t.orders.attendanceSubtitle}
            </p>
            {user ? (
              <AttendanceRequestForm orderId={order.id} t={t} />
            ) : (
              <div className="space-y-3 rounded-lg bg-mist p-4 text-xs text-navy/80">
                <p>{t.orders.loginToInteract}</p>
                <Link
                  href={`/auth/login?next=${encodeURIComponent(`/orders/${order.id}#attendance`)}`}
                  className="block"
                >
                  <Button variant="accent" size="sm" className="min-h-[44px] w-full">
                    {t.orders.attendanceBtn}
                  </Button>
                </Link>
              </div>
            )}
          </div>

          <div id="participate" className="scroll-mt-20 rounded-xl border border-navy/10 bg-white p-6">
            <h2 className="text-base font-bold text-navy">
              {t.orders.participateTitle}
            </h2>
            <p className="mt-1 mb-4 text-xs leading-relaxed text-muted-foreground">
              {t.orders.participateSubtitle}
            </p>
            <ParticipationModal
              order={{
                id: order.id,
                code: order.code,
                productName: title,
                imageUrl: order.imageUrl,
                unitPrice: order.unitPrice,
                targetQuantity: order.targetQuantity,
                availableQuantity,
                minimumQuantity,
                isClosed,
                closedReason,
              }}
              locale={locale}
              isLoggedIn={Boolean(user)}
            />
          </div>
        </aside>
      </section>

      {/* Sticky Mobile Action Bar (above MobileBottomNav) */}
      <div className="fixed inset-x-0 bottom-16 z-30 border-t border-navy/10 bg-white/95 px-4 py-2.5 shadow-lg backdrop-blur md:hidden print:hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 text-xs">
            <p className="font-bold text-navy" dir="ltr">
              {formatMoneyEgp(order.unitPrice, locale)}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              {locale === "ar"
                ? `المتاح: ${availableQuantity.toLocaleString("en-US")} قطعة`
                : `Available: ${availableQuantity.toLocaleString("en-US")}`}
            </p>
          </div>
          <a href="#participate" className="shrink-0">
            <Button variant="accent" size="sm" className="min-h-[42px] px-4 font-bold">
              {locale === "ar" ? "طلب المشاركة" : "Participate"}
            </Button>
          </a>
        </div>
      </div>
    </PageShell>
  );
}
