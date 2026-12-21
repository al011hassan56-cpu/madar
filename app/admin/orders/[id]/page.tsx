import Link from "next/link";
import { ArrowLeft, ArrowRight, ShieldAlert } from "lucide-react";
import {
  CreateStageForm,
  OrderImageManager,
} from "@/components/admin/admin-forms";
import { PageShell } from "@/components/layout/page-shell";
import {
  StatusBadge,
  orderStatusTone,
  reviewStatusTone,
  stageStatusTone,
} from "@/components/orders/status-badge";
import { Button } from "@/components/ui/button";
import { isAdminRole, requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { formatMoneyEgp } from "@/lib/money";
import {
  reviewAttendanceRequestAction,
  reviewParticipationAction,
  updateOrderStatusAction,
  updateStageStatusAction,
} from "@/server/actions/admin";
import { getAdminOrderManagementData } from "@/server/services/order.service";

export const dynamic = "force-dynamic";

const ORDER_STATUSES = [
  "DRAFT",
  "OPEN",
  "IN_PRODUCTION",
  "QUALITY_CHECK",
  "READY",
  "COMPLETED",
  "CANCELLED",
] as const;

const STAGE_STATUSES = [
  "PENDING",
  "IN_PROGRESS",
  "COMPLETED",
  "SKIPPED",
] as const;

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [user, { locale, t }] = await Promise.all([
    requireUser(),
    getDictionary(),
  ]);
  const BackIcon = locale === "ar" ? ArrowRight : ArrowLeft;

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
          </div>
        </section>
      </PageShell>
    );
  }

  const result = await getAdminOrderManagementData(id);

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

  if (!result.data.order) {
    return (
      <PageShell locale={locale} t={t}>
        <section className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
          <h1 className="text-2xl font-bold text-navy">{t.orders.notFoundTitle}</h1>
          <div className="mt-6">
            <Link href="/admin">
              <Button variant="primary">{t.nav.admin}</Button>
            </Link>
          </div>
        </section>
      </PageShell>
    );
  }

  const { order, participations, attendanceRequests } = result.data;
  const nextSortOrder =
    order.stages.reduce((max, s) => Math.max(max, s.sortOrder), 0) + 1;

  return (
    <PageShell locale={locale} t={t}>
      <section className="bg-navy text-mist">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-mist/80 hover:text-lime"
          >
            <BackIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.nav.admin}</span>
          </Link>

          <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-lime" dir="ltr">
                  {order.code}
                </span>
                <StatusBadge
                  label={t.statuses.order[order.status]}
                  tone={orderStatusTone(order.status)}
                />
              </div>
              <h1 className="mt-1 text-2xl font-bold">
                {locale === "ar" ? order.titleAr : order.titleEn}
              </h1>
              <p className="mt-1 text-xs text-mist/75" dir="ltr">
                {formatMoneyEgp(order.fundedAmount, locale)} /{" "}
                {formatMoneyEgp(order.totalBudget, locale)} ({order.fundingPercent}%)
              </p>
            </div>

            <form
              action={updateOrderStatusAction}
              className="flex flex-wrap items-center gap-2"
            >
              <input type="hidden" name="orderId" value={order.id} />
              <select
                name="status"
                defaultValue={order.status}
                className="rounded-lg border border-mist/25 bg-navy px-3 py-2 text-xs text-mist outline-none focus:border-lime"
              >
                {ORDER_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {t.statuses.order[st]}
                  </option>
                ))}
              </select>
              <Button type="submit" variant="accent" size="sm">
                {t.common.save}
              </Button>
            </form>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
        <div className="rounded-xl border border-navy/10 bg-white p-6">
          <h2 className="mb-4 text-lg font-bold text-navy">
            {t.admin.modelImageTitle}
          </h2>
          <OrderImageManager
            orderId={order.id}
            imageUrl={order.imageUrl}
            alt={locale === "ar" ? order.titleAr : order.titleEn}
            t={t}
          />
        </div>

        <div className="rounded-xl border border-navy/10 bg-white p-6">
          <h2 className="text-lg font-bold text-navy">{t.admin.stagesTitle}</h2>
          <div className="mt-4 space-y-3">
            {order.stages.map((stage) => (
              <div
                key={stage.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-navy/10 p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-navy">
                      {stage.sortOrder}.{" "}
                      {locale === "ar" ? stage.titleAr : stage.titleEn}
                    </span>
                    <StatusBadge
                      label={t.statuses.stage[stage.status]}
                      tone={stageStatusTone(stage.status)}
                    />
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {locale === "ar" ? stage.descriptionAr : stage.descriptionEn}
                  </p>
                </div>

                <form
                  action={updateStageStatusAction}
                  className="flex items-center gap-2"
                >
                  <input type="hidden" name="stageId" value={stage.id} />
                  <input type="hidden" name="orderId" value={order.id} />
                  <select
                    name="status"
                    defaultValue={stage.status}
                    className="rounded-lg border border-navy/20 bg-white px-2.5 py-1.5 text-xs text-navy outline-none focus:border-navy"
                  >
                    {STAGE_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {t.statuses.stage[st]}
                      </option>
                    ))}
                  </select>
                  <Button type="submit" variant="outline" size="sm">
                    {t.common.save}
                  </Button>
                </form>
              </div>
            ))}
          </div>

          <div className="mt-6 border-t border-navy/10 pt-5">
            <h3 className="mb-3 text-sm font-bold text-navy">
              {t.admin.addStageTitle}
            </h3>
            <CreateStageForm
              orderId={order.id}
              nextSortOrder={nextSortOrder}
              t={t}
            />
          </div>
        </div>

        <div className="rounded-xl border border-navy/10 bg-white p-6">
          <h2 className="text-lg font-bold text-navy">
            {t.admin.participationsTitle}
          </h2>
          {participations.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              {t.admin.participationsEmpty}
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {participations.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-navy/10 p-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-navy">
                        {p.userName}
                      </span>
                      <span className="text-xs text-muted-foreground" dir="ltr">
                        {p.userEmail}
                      </span>
                      <StatusBadge
                        label={t.statuses.participation[p.status]}
                        tone={reviewStatusTone(p.status)}
                      />
                    </div>
                    <p className="mt-1 text-xs text-navy" dir="ltr">
                      {p.quantity.toLocaleString("en-US")} units ·{" "}
                      {formatMoneyEgp(p.amount, locale)}
                    </p>
                    {p.notes ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {p.notes}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <form action={reviewParticipationAction}>
                      <input type="hidden" name="participationId" value={p.id} />
                      <input type="hidden" name="orderId" value={order.id} />
                      <input type="hidden" name="status" value="APPROVED" />
                      <Button type="submit" variant="accent" size="sm">
                        {t.admin.approve}
                      </Button>
                    </form>
                    <form action={reviewParticipationAction}>
                      <input type="hidden" name="participationId" value={p.id} />
                      <input type="hidden" name="orderId" value={order.id} />
                      <input type="hidden" name="status" value="REJECTED" />
                      <Button type="submit" variant="outline" size="sm">
                        {t.admin.reject}
                      </Button>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-navy/10 bg-white p-6">
          <h2 className="text-lg font-bold text-navy">
            {t.admin.attendanceTitle}
          </h2>
          {attendanceRequests.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              {t.admin.attendanceEmpty}
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {attendanceRequests.map((req) => (
                <div
                  key={req.id}
                  className="rounded-lg border border-navy/10 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-navy">
                          {req.userName}
                        </span>
                        <span className="text-xs text-muted-foreground" dir="ltr">
                          {req.userEmail}
                        </span>
                        <StatusBadge
                          label={t.statuses.attendance[req.status]}
                          tone={reviewStatusTone(req.status)}
                        />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {t.common.date}:{" "}
                        {new Intl.DateTimeFormat(
                          locale === "ar" ? "ar-EG" : "en-GB",
                          { dateStyle: "medium" },
                        ).format(new Date(req.requestedDate))}{" "}
                        · {t.admin.attendees}: {req.attendeesCount}
                      </p>
                      <p className="mt-1 text-sm text-navy/90">{req.purpose}</p>
                    </div>
                  </div>

                  <form
                    action={reviewAttendanceRequestAction}
                    className="mt-3 flex flex-wrap items-center gap-2"
                  >
                    <input type="hidden" name="requestId" value={req.id} />
                    <input type="hidden" name="orderId" value={order.id} />
                    <input
                      name="adminNote"
                      defaultValue={req.adminNote ?? ""}
                      placeholder={t.admin.adminNotePlaceholder}
                      className="min-w-[200px] flex-1 rounded-lg border border-navy/20 bg-white px-3 py-1.5 text-xs text-navy outline-none focus:border-navy"
                    />
                    <select
                      name="status"
                      defaultValue={
                        req.status === "PENDING" ? "APPROVED" : req.status
                      }
                      className="rounded-lg border border-navy/20 bg-white px-2.5 py-1.5 text-xs text-navy outline-none focus:border-navy"
                    >
                      <option value="APPROVED">{t.admin.approve}</option>
                      <option value="REJECTED">{t.admin.reject}</option>
                      <option value="ATTENDED">{t.admin.markAttended}</option>
                    </select>
                    <Button type="submit" variant="primary" size="sm">
                      {t.common.save}
                    </Button>
                  </form>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </PageShell>
  );
}
