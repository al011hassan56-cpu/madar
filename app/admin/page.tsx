import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { CreateOrderForm } from "@/components/admin/admin-forms";
import { PageShell } from "@/components/layout/page-shell";
import {
  StatusBadge,
  orderStatusTone,
} from "@/components/orders/status-badge";
import { Button } from "@/components/ui/button";
import { isAdminRole, requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { formatMoneyEgp } from "@/lib/money";
import { getAdminOverview } from "@/server/services/order.service";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [user, { locale, t }] = await Promise.all([
    requireUser(),
    getDictionary(),
  ]);

  if (!isAdminRole(user.role)) {
    return (
      <PageShell locale={locale} t={t}>
        <section className="mx-auto max-w-lg px-4 py-20 text-center sm:px-6">
          <div className="rounded-2xl border border-navy/10 bg-white p-10">
            <ShieldAlert
              className="mx-auto h-10 w-10 text-navy"
              aria-hidden="true"
            />
            <h1 className="mt-4 text-xl font-bold text-navy">
              {t.common.accessDeniedTitle}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {t.common.accessDeniedBody}
            </p>
            <div className="mt-6">
              <Link href="/dashboard">
                <Button variant="primary" size="sm">
                  {t.nav.dashboard}
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </PageShell>
    );
  }

  const result = await getAdminOverview();

  return (
    <PageShell locale={locale} t={t}>
      <section className="bg-navy text-mist">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <h1 className="text-2xl font-bold sm:text-3xl">{t.admin.title}</h1>
          <p className="mt-1 text-sm text-mist/80">{t.admin.subtitle}</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
        {!result.ok ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-8 text-center text-sm text-amber-900">
            {t.common.dbUnavailable}
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-xl border border-navy/10 bg-white p-5">
                <p className="text-xs text-muted-foreground">{t.admin.kpiOrders}</p>
                <p className="mt-2 text-2xl font-bold text-navy" dir="ltr">
                  {result.data.ordersCount}
                </p>
              </div>
              <div className="rounded-xl border border-navy/10 bg-white p-5">
                <p className="text-xs text-muted-foreground">{t.admin.kpiBudget}</p>
                <p className="mt-2 text-xl font-bold text-navy" dir="ltr">
                  {formatMoneyEgp(result.data.totalBudgetEgp, locale)}
                </p>
              </div>
              <div className="rounded-xl border border-navy/10 bg-white p-5">
                <p className="text-xs text-muted-foreground">{t.admin.kpiFunded}</p>
                <p className="mt-2 text-xl font-bold text-navy" dir="ltr">
                  {formatMoneyEgp(result.data.totalFundedEgp, locale)}
                </p>
              </div>
              <div className="rounded-xl border border-navy/10 bg-white p-5">
                <p className="text-xs text-muted-foreground">
                  {t.admin.kpiPendingParticipations}
                </p>
                <p className="mt-2 text-2xl font-bold text-navy" dir="ltr">
                  {result.data.pendingParticipationsCount}
                </p>
              </div>
              <div className="rounded-xl border border-navy/10 bg-white p-5">
                <p className="text-xs text-muted-foreground">
                  {t.admin.kpiPendingAttendance}
                </p>
                <p className="mt-2 text-2xl font-bold text-navy" dir="ltr">
                  {result.data.pendingAttendanceCount}
                </p>
              </div>
              <div className="rounded-xl border border-navy/10 bg-white p-5">
                <p className="text-xs text-muted-foreground">{t.admin.kpiUsers}</p>
                <p className="mt-2 text-2xl font-bold text-navy" dir="ltr">
                  {result.data.usersCount}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-navy/10 bg-white p-6">
              <h2 className="text-lg font-bold text-navy">
                {t.admin.createOrderTitle}
              </h2>
              <p className="mt-1 mb-5 text-xs text-muted-foreground">
                {t.admin.createOrderSubtitle}
              </p>
              <CreateOrderForm t={t} />
            </div>

            <div className="overflow-hidden rounded-xl border border-navy/10 bg-white">
              <div className="border-b border-navy/10 px-6 py-4">
                <h2 className="text-base font-bold text-navy">
                  {t.admin.ordersListTitle}
                </h2>
              </div>

              {result.data.orders.length === 0 ? (
                <p className="p-8 text-center text-sm text-muted-foreground">
                  {t.admin.ordersListEmpty}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-mist/70 text-xs text-navy/70">
                      <tr>
                        <th className="px-6 py-3 text-start font-semibold">
                          {t.orders.code}
                        </th>
                        <th className="px-4 py-3 text-start font-semibold">
                          {t.dashboard.orderCol}
                        </th>
                        <th className="px-4 py-3 text-start font-semibold">
                          {t.orders.totalBudget}
                        </th>
                        <th className="px-4 py-3 text-start font-semibold">
                          {t.orders.funded}
                        </th>
                        <th className="px-4 py-3 text-start font-semibold">
                          {t.common.status}
                        </th>
                        <th className="px-6 py-3 text-end font-semibold">
                          {t.common.actions}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-navy/10">
                      {result.data.orders.map((order) => (
                        <tr key={order.id}>
                          <td className="px-6 py-4 font-mono text-xs text-navy" dir="ltr">
                            {order.code}
                          </td>
                          <td className="px-4 py-4 font-semibold text-navy">
                            {locale === "ar" ? order.titleAr : order.titleEn}
                          </td>
                          <td className="px-4 py-4 text-navy" dir="ltr">
                            {formatMoneyEgp(order.totalBudget, locale)}
                          </td>
                          <td className="px-4 py-4 font-semibold text-navy" dir="ltr">
                            {formatMoneyEgp(order.fundedAmount, locale)}
                          </td>
                          <td className="px-4 py-4">
                            <StatusBadge
                              label={t.statuses.order[order.status]}
                              tone={orderStatusTone(order.status)}
                            />
                          </td>
                          <td className="px-6 py-4 text-end">
                            <Link href={`/admin/orders/${order.id}`}>
                              <Button variant="outline" size="sm">
                                {t.common.manage}
                              </Button>
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </section>
    </PageShell>
  );
}
