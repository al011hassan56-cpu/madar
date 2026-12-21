import Link from "next/link";
import { ArrowLeft, ArrowRight, Building2, Calendar, Users } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import {
  StatusBadge,
  reviewStatusTone,
} from "@/components/orders/status-badge";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { cancelAttendanceRequestAction } from "@/server/actions/attendance";
import { listUserAttendanceRequests } from "@/server/services/order.service";

export const dynamic = "force-dynamic";

export default async function DashboardAttendancePage() {
  const [user, { locale, t }] = await Promise.all([
    requireUser(),
    getDictionary(),
  ]);
  const result = await listUserAttendanceRequests(user.id);
  const BackIcon = locale === "ar" ? ArrowRight : ArrowLeft;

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
            {t.dashboard.attendanceTitle}
          </h1>
          <p className="mt-1 text-sm text-mist/80">
            {t.dashboard.attendanceSubtitle}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {!result.ok ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-8 text-center text-sm text-amber-900">
            {t.common.dbUnavailable}
          </div>
        ) : result.data.length === 0 ? (
          <div className="rounded-xl border border-dashed border-navy/20 bg-white p-12 text-center">
            <p className="text-sm text-muted-foreground">
              {t.dashboard.attendanceEmpty}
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
          <div className="space-y-4">
            {result.data.map((req) => (
              <article
                key={req.id}
                className="rounded-xl border border-navy/10 bg-white p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/orders/${req.orderId}`}
                        className="text-base font-bold text-navy hover:underline"
                      >
                        {locale === "ar" ? req.orderTitleAr : req.orderTitleEn}
                      </Link>
                      <span
                        className="font-mono text-xs text-muted-foreground"
                        dir="ltr"
                      >
                        {req.orderCode}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-4 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {req.factoryName}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        {new Intl.DateTimeFormat(
                          locale === "ar" ? "ar-EG" : "en-GB",
                          { dateStyle: "medium" },
                        ).format(new Date(req.requestedDate))}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        {req.attendeesCount}
                      </span>
                    </div>
                  </div>
                  <StatusBadge
                    label={t.statuses.attendance[req.status]}
                    tone={reviewStatusTone(req.status)}
                  />
                </div>

                <p className="mt-3 text-sm text-navy/85">{req.purpose}</p>

                {req.adminNote ? (
                  <div className="mt-3 rounded-lg bg-mist px-3.5 py-2.5 text-xs text-navy">
                    <span className="font-semibold">
                      {t.dashboard.adminNote}:{" "}
                    </span>
                    {req.adminNote}
                  </div>
                ) : null}

                {req.status === "PENDING" ? (
                  <form
                    action={cancelAttendanceRequestAction}
                    className="mt-4"
                  >
                    <input type="hidden" name="requestId" value={req.id} />
                    <Button type="submit" variant="outline" size="sm">
                      {t.dashboard.cancelRequest}
                    </Button>
                  </form>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </section>
    </PageShell>
  );
}
