import Link from "next/link";
import type { OrderStatus } from "@prisma/client";
import { PageShell } from "@/components/layout/page-shell";
import { OrderCard } from "@/components/orders/order-card";
import { getDictionary } from "@/lib/i18n/server";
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
            {result.data.map((order) => (
              <OrderCard key={order.id} order={order} locale={locale} t={t} />
            ))}
          </div>
        )}
      </section>
    </PageShell>
  );
}
