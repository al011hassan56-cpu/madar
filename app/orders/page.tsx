import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  Layers,
  MapPin,
} from "lucide-react";
import type { OrderStatus } from "@prisma/client";
import { PageShell } from "@/components/layout/page-shell";
import {
  StatusBadge,
  orderStatusTone,
} from "@/components/orders/status-badge";
import { Button } from "@/components/ui/button";
import { orderStatusLabel } from "@/lib/admin-labels";
import { getDictionary } from "@/lib/i18n/server";
import { formatMoneyEgp } from "@/lib/money";
import { orderStatusFilterSchema } from "@/lib/validation";
import { listOrders } from "@/server/services/order.service";

export const dynamic = "force-dynamic";

const FILTER_OPTIONS = [
  "ALL",
  "OPEN",
  "IN_PRODUCTION",
  "QUALITY_CHECK",
  "READY",
  "COMPLETED",
] as const;

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { locale, t } = await getDictionary();
  const isAr = locale === "ar";
  const params = await searchParams;
  const parsedFilter = orderStatusFilterSchema.safeParse(params.status ?? "ALL");
  const activeFilter = parsedFilter.success ? parsedFilter.data : "ALL";
  const statusQuery: OrderStatus | undefined =
    activeFilter === "ALL" ? undefined : activeFilter;

  const result = await listOrders(statusQuery);
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  return (
    <PageShell locale={locale} t={t}>
      <section className="bg-navy text-mist">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          <h1 className="text-2xl font-bold sm:text-3xl">{t.orders.title}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mist/80 sm:text-base">
            {t.orders.subtitle}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        <div className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {FILTER_OPTIONS.map((option) => {
            const isActive = activeFilter === option;
            const label =
              option === "ALL" ? t.common.all : t.statuses.order[option];
            return (
              <Link
                key={option}
                href={option === "ALL" ? "/orders" : `/orders?status=${option}`}
                className={
                  isActive
                    ? "inline-flex min-h-[40px] shrink-0 items-center rounded-full bg-navy px-4 text-xs font-semibold text-mist"
                    : "inline-flex min-h-[40px] shrink-0 items-center rounded-full border border-navy/15 bg-white px-4 text-xs font-medium text-navy transition-colors hover:bg-navy/5"
                }
              >
                {label}
              </Link>
            );
          })}
        </div>

        {!result.ok ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-8 text-center text-sm text-amber-900">
            {t.common.dbUnavailable}
          </div>
        ) : result.data.length === 0 ? (
          <div className="rounded-xl border border-dashed border-navy/20 bg-white p-10 text-center sm:p-12">
            <h2 className="text-lg font-bold text-navy">{t.orders.emptyTitle}</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              {t.orders.emptyBody}
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {result.data.map((order) => {
              const title = isAr ? order.titleAr : order.titleEn;
              const desc = isAr ? order.descriptionAr : order.descriptionEn;
              const deliveryDate = order.finalDeliveryDate ?? order.expectedEndDate;

              return (
                <article
                  key={order.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-navy/10 bg-white shadow-xs transition-shadow hover:shadow-md"
                >
                  {order.imageUrl ? (
                    <div className="aspect-[16/10] w-full overflow-hidden border-b border-navy/10 bg-mist">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={order.imageUrl}
                        alt={title}
                        width={640}
                        height={400}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : null}

                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className="font-mono text-xs font-bold text-navy/65"
                        dir="ltr"
                      >
                        {order.code}
                      </span>
                      <StatusBadge
                        label={orderStatusLabel(order.status, locale)}
                        tone={orderStatusTone(order.status)}
                      />
                    </div>

                    <h2 className="mt-2.5 text-base font-bold leading-snug text-navy sm:text-lg">
                      {title}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                      {desc}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate max-w-[140px]">{order.factoryName}</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {order.city}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {order.completedStagesCount}/{order.stagesCount}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-mist/60 p-3 text-center">
                      <div>
                        <p className="text-[11px] text-muted-foreground">
                          {isAr ? "السعر" : "Price"}
                        </p>
                        <p className="mt-0.5 text-xs font-bold text-navy" dir="ltr">
                          {formatMoneyEgp(order.unitPrice, locale)}
                        </p>
                      </div>
                      <div className="border-x border-navy/10 px-1">
                        <p className="text-[11px] text-muted-foreground">
                          {isAr ? "المستهدف" : "Target"}
                        </p>
                        <p className="mt-0.5 text-xs font-bold text-navy" dir="ltr">
                          {order.targetQuantity.toLocaleString("en-US")}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-muted-foreground">
                          {isAr ? "المتبقي" : "Remaining"}
                        </p>
                        <p className="mt-0.5 text-xs font-bold text-navy" dir="ltr">
                          {order.remainingQuantity.toLocaleString("en-US")}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3.5 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">
                          {isAr ? "نسبة الإنجاز" : "Progress"}
                        </span>
                        <span className="font-bold text-navy" dir="ltr">
                          {order.progressPercent}%
                        </span>
                      </div>
                      <div
                        className="h-2.5 w-full overflow-hidden rounded-full bg-navy/10"
                        role="progressbar"
                        aria-valuenow={order.progressPercent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <div
                          className="h-full rounded-full bg-lime transition-all"
                          style={{ width: `${order.progressPercent}%` }}
                        />
                      </div>
                      {deliveryDate ? (
                        <p className="inline-flex items-center gap-1 pt-0.5 text-[11px] text-muted-foreground">
                          <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>
                            {isAr ? "التسليم: " : "Delivery: "}
                            {new Intl.DateTimeFormat(
                              isAr ? "ar-EG" : "en-GB",
                              { dateStyle: "medium" },
                            ).format(new Date(deliveryDate))}
                          </span>
                        </p>
                      ) : null}
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 pt-1">
                      <Link href={`/orders/${order.id}`} className="block">
                        <Button
                          variant="primary"
                          size="sm"
                          className="min-h-[44px] w-full text-xs"
                        >
                          <span>{t.common.details}</span>
                          <ArrowIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </Link>
                      <Link href={`/orders/${order.id}#participate`} className="block">
                        <Button
                          variant="accent"
                          size="sm"
                          className="min-h-[44px] w-full text-xs font-bold"
                        >
                          {isAr ? "طلب المشاركة" : "Participate"}
                        </Button>
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </PageShell>
  );
}
