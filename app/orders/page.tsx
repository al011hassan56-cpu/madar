import Link from "next/link";
import { ArrowLeft, ArrowRight, Building2, Layers, MapPin } from "lucide-react";
import type { OrderStatus } from "@prisma/client";
import { PageShell } from "@/components/layout/page-shell";
import {
  StatusBadge,
  orderStatusTone,
} from "@/components/orders/status-badge";
import { Button } from "@/components/ui/button";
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
  const params = await searchParams;
  const parsedFilter = orderStatusFilterSchema.safeParse(params.status ?? "ALL");
  const activeFilter = parsedFilter.success ? parsedFilter.data : "ALL";
  const statusQuery: OrderStatus | undefined =
    activeFilter === "ALL" ? undefined : activeFilter;

  const result = await listOrders(statusQuery);
  const ArrowIcon = locale === "ar" ? ArrowLeft : ArrowRight;

  return (
    <PageShell locale={locale} t={t}>
      <section className="bg-navy text-mist">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <h1 className="text-3xl font-bold">{t.orders.title}</h1>
          <p className="mt-2 max-w-2xl text-sm text-mist/80 sm:text-base">
            {t.orders.subtitle}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-6 flex flex-wrap gap-2">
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
                    ? "rounded-full bg-navy px-4 py-1.5 text-xs font-semibold text-mist"
                    : "rounded-full border border-navy/15 bg-white px-4 py-1.5 text-xs font-medium text-navy transition-colors hover:bg-navy/5"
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
          <div className="rounded-xl border border-dashed border-navy/20 bg-white p-12 text-center">
            <h2 className="text-lg font-bold text-navy">{t.orders.emptyTitle}</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              {t.orders.emptyBody}
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {result.data.map((order) => {
              const title = locale === "ar" ? order.titleAr : order.titleEn;
              const desc =
                locale === "ar" ? order.descriptionAr : order.descriptionEn;

              return (
                <article
                  key={order.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-navy/10 bg-white shadow-sm transition-shadow hover:shadow-md"
                >
                  {order.imageUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={order.imageUrl}
                      alt={title}
                      className="aspect-[16/10] w-full border-b border-navy/10 bg-mist object-cover"
                    />
                  ) : null}
                  <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-navy/60" dir="ltr">
                      {order.code}
                    </span>
                    <StatusBadge
                      label={t.statuses.order[order.status]}
                      tone={orderStatusTone(order.status)}
                    />
                  </div>

                  <h2 className="mt-3 text-lg font-bold text-navy">{title}</h2>
                  <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
                    {desc}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {order.factoryName}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {order.city}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                      {order.completedStagesCount}/{order.stagesCount}
                    </span>
                  </div>

                  <div className="mt-5 space-y-2 border-t border-navy/10 pt-4 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        {t.orders.totalBudget}
                      </span>
                      <span className="font-semibold text-navy" dir="ltr">
                        {formatMoneyEgp(order.totalBudget, locale)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        {t.orders.funded}
                      </span>
                      <span className="font-semibold text-navy" dir="ltr">
                        {formatMoneyEgp(order.fundedAmount, locale)}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-navy/10">
                      <div
                        className="h-full rounded-full bg-lime"
                        style={{ width: `${order.fundingPercent}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-muted-foreground">
                      <span>{t.orders.fundingProgress}</span>
                      <span className="font-semibold text-navy" dir="ltr">
                        {order.fundingPercent}%
                      </span>
                    </div>
                  </div>

                  <div className="mt-5">
                    <Link href={`/orders/${order.id}`} className="block">
                      <Button variant="primary" size="sm" className="w-full">
                        <span>{t.common.details}</span>
                        <ArrowIcon className="h-4 w-4" aria-hidden="true" />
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
