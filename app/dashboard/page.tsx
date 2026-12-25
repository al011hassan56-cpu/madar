import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarCheck, Factory } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import {
  StatusBadge,
  reviewStatusTone,
} from "@/components/orders/status-badge";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { formatMoneyEgp } from "@/lib/money";
import { getUserDashboardData } from "@/server/services/order.service";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [user, { locale, t }] = await Promise.all([
    requireUser(),
    getDictionary(),
  ]);
  const result = await getUserDashboardData(user.id);
  const ArrowIcon = locale === "ar" ? ArrowLeft : ArrowRight;

  return (
    <PageShell locale={locale} t={t}>
      <section className="bg-navy text-mist">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-10 sm:px-6">
          <div>
            <p className="text-xs font-medium text-lime">
              {t.dashboard.welcome}, {user.name}
            </p>
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
              {t.dashboard.title}
            </h1>
            <p className="mt-1 text-sm text-mist/80">{t.dashboard.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/dashboard/tracking">
              <Button variant="accent" size="sm">
                <Factory className="h-4 w-4" aria-hidden="true" />
                <span>{locale === "ar" ? "متابعة أوردراتي" : "Track My Orders"}</span>
              </Button>
            </Link>
            <Link href="/dashboard/attendance">
              <Button
                variant="outline"
                size="sm"
                className="border-mist/30 text-mist hover:bg-mist/10"
              >
                <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                <span>{t.nav.attendance}</span>
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
        {!result.ok ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-8 text-center text-sm text-amber-900">
            {t.common.dbUnavailable}
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-navy/10 bg-white p-5">
                <p className="text-xs text-muted-foreground">
                  {t.dashboard.kpiParticipations}
                </p>
                <p className="mt-2 text-2xl font-bold text-navy" dir="ltr">
                  {result.data.participations.length}
                </p>
              </div>
              <div className="rounded-xl border border-navy/10 bg-white p-5">
                <p className="text-xs text-muted-foreground">
                  {t.dashboard.kpiApprovedAmount}
                </p>
                <p className="mt-2 text-xl font-bold text-navy" dir="ltr">
                  {formatMoneyEgp(result.data.approvedAmountEgp, locale)}
                </p>
              </div>
              <div className="rounded-xl border border-navy/10 bg-white p-5">
                <p className="text-xs text-muted-foreground">
                  {t.dashboard.kpiAttendance}
                </p>
                <p className="mt-2 text-2xl font-bold text-navy" dir="ltr">
                  {result.data.attendanceCount}
                </p>
              </div>
              <div className="rounded-xl border border-navy/10 bg-white p-5">
                <p className="text-xs text-muted-foreground">
                  {t.dashboard.kpiPendingAttendance}
                </p>
                <p className="mt-2 text-2xl font-bold text-navy" dir="ltr">
                  {result.data.pendingAttendanceCount}
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Link href="/dashboard/approvals" className="rounded-xl border border-navy/10 bg-white p-4 text-xs font-bold text-navy hover:border-navy/30">
                {locale === "ar" ? "مركز الموافقات والقرارات ←" : "Approvals Center →"}
              </Link>
              <Link href="/dashboard/documents" className="rounded-xl border border-navy/10 bg-white p-4 text-xs font-bold text-navy hover:border-navy/30">
                {locale === "ar" ? "مستنداتي وصور الإنتاج ←" : "My Documents →"}
              </Link>
              <Link href="/dashboard/notifications" className="rounded-xl border border-navy/10 bg-white p-4 text-xs font-bold text-navy hover:border-navy/30">
                {locale === "ar" ? "مركز الإشعارات ←" : "Notifications →"}
              </Link>
              <Link href="/request-manufacturing" className="rounded-xl border border-lime bg-lime/20 p-4 text-xs font-bold text-navy hover:bg-lime/30">
                {locale === "ar" ? "طلب تصنيع جديد ←" : "Request Manufacturing →"}
              </Link>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-navy/10 bg-white p-6">
                <div>
                  <h2 className="text-base font-bold text-navy">
                    {locale === "ar" ? "متابعة تصنيع أوردراتي" : "Track Manufacturing Progress"}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {locale === "ar"
                      ? "تابع المرحلة الحالية، نسبة الإنجاز الحقيقية، الصور، والتنبيهات المباشرة."
                      : "Follow current stage, actual progress, published photos, and live updates."}
                  </p>
                </div>
                <Link href="/dashboard/tracking">
                  <Button variant="accent" size="sm">
                    <span>{locale === "ar" ? "متابعة أوردراتي" : "Track My Orders"}</span>
                    <ArrowIcon className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-navy/10 bg-white p-6">
                <div>
                  <h2 className="text-base font-bold text-navy">
                    {t.dashboard.attendanceLinkTitle}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t.dashboard.attendanceLinkBody}
                  </p>
                </div>
                <Link href="/dashboard/attendance">
                  <Button variant="outline" size="sm">
                    <span>{t.nav.attendance}</span>
                    <ArrowIcon className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-navy/10 bg-white">
              <div className="flex items-center justify-between border-b border-navy/10 px-6 py-4">
                <h2 className="text-base font-bold text-navy">
                  {t.dashboard.participationsTitle}
                </h2>
                <Link
                  href="/orders"
                  className="text-xs font-semibold text-navy underline underline-offset-4"
                >
                  {t.nav.orders}
                </Link>
              </div>

              {result.data.participations.length === 0 ? (
                <p className="p-8 text-center text-sm text-muted-foreground">
                  {t.dashboard.participationsEmpty}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-mist/70 text-xs text-navy/70">
                      <tr>
                        <th className="px-6 py-3 text-start font-semibold">
                          {t.dashboard.orderCol}
                        </th>
                        <th className="px-4 py-3 text-start font-semibold">
                          {t.dashboard.qtyCol}
                        </th>
                        <th className="px-4 py-3 text-start font-semibold">
                          {t.dashboard.amountCol}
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
                      {result.data.participations.map((p) => (
                        <tr key={p.id}>
                          <td className="px-6 py-4">
                            <div className="font-semibold text-navy">
                              {locale === "ar" ? p.orderTitleAr : p.orderTitleEn}
                            </div>
                            <div className="font-mono text-xs text-muted-foreground" dir="ltr">
                              {p.orderCode}
                            </div>
                          </td>
                          <td className="px-4 py-4 font-medium text-navy" dir="ltr">
                            {p.quantity.toLocaleString("en-US")}
                          </td>
                          <td className="px-4 py-4 font-semibold text-navy" dir="ltr">
                            {formatMoneyEgp(p.amount, locale)}
                          </td>
                          <td className="px-4 py-4">
                            <StatusBadge
                              label={t.statuses.participation[p.status]}
                              tone={reviewStatusTone(p.status)}
                            />
                          </td>
                          <td className="px-6 py-4 text-end">
                            <Link
                              href={`/orders/${p.orderId}`}
                              className="text-xs font-semibold text-navy underline underline-offset-4"
                            >
                              {t.common.details}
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
