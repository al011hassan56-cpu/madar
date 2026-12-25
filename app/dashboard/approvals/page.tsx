import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { ClientDecisionActions } from "@/components/control-room/control-room-client-widgets";
import { PageShell } from "@/components/layout/page-shell";
import { requireUser } from "@/lib/auth";
import { DECISION_STATUS_LABELS, DECISION_TYPE_LABELS } from "@/lib/control-room";
import { getDictionary } from "@/lib/i18n/server";
import { decimalLikeToString, formatMoneyEgp } from "@/lib/money";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function CustomerApprovalsPage() {
  const [user, { locale, t }] = await Promise.all([requireUser(), getDictionary()]);
  const isAr = locale === "ar";
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const participations = await prisma.orderParticipation.findMany({
    where: { userId: user.id, status: { in: ["PENDING", "APPROVED"] } },
    select: { orderId: true },
    distinct: ["orderId"],
  });
  const orderIds = participations.map((p) => p.orderId);

  const decisions =
    orderIds.length > 0
      ? await prisma.orderDecisionRequest.findMany({
          where: { orderId: { in: orderIds } },
          orderBy: { createdAt: "desc" },
          include: {
            order: { select: { id: true, code: true, titleAr: true, titleEn: true } },
            decidedBy: { select: { name: true } },
          },
        })
      : [];

  return (
    <PageShell locale={locale} t={t}>
      <section className="bg-navy text-mist">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
          <Link href="/dashboard" className="inline-flex items-center gap-1 text-xs text-mist/80 hover:text-lime">
            <BackIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.nav.dashboard}</span>
          </Link>
          <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold sm:text-3xl">
            <CheckCircle2 className="h-6 w-6 text-lime" aria-hidden="true" />
            {isAr ? "مركز الموافقات والقرارات" : "Approvals Center"}
          </h1>
          <p className="mt-1 text-sm text-mist/80">
            {isAr
              ? "لا يتم تنفيذ أي تغيير على الخامة أو السعر أو الموعد قبل تسجيل موافقتك هنا."
              : "No material, price, or schedule change executes without your logged approval."}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl space-y-4 px-4 py-10 sm:px-6">
        {decisions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-navy/20 bg-white p-12 text-center text-sm text-muted-foreground">
            {isAr ? "لا توجد طلبات موافقة مرتبطة بأوردراتك حالياً." : "No approval requests right now."}
          </div>
        ) : (
          decisions.map((d) => (
            <article key={d.id} className="space-y-3 rounded-2xl border border-navy/10 bg-white p-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/dashboard/orders/${d.order.id}/control-room`} className="font-mono font-bold text-navy underline" dir="ltr">
                    {d.order.code}
                  </Link>
                  <span className="rounded bg-mist px-2 py-0.5 font-semibold text-navy">
                    {DECISION_TYPE_LABELS[d.type][locale]}
                  </span>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 font-bold ${DECISION_STATUS_LABELS[d.status].cls}`}>
                  {DECISION_STATUS_LABELS[d.status][locale]}
                </span>
              </div>
              <h2 className="text-base font-bold text-navy">{d.title}</h2>
              <p className="text-navy/85">{d.description}</p>
              {d.costImpactEgp ? (
                <p className="font-bold text-navy" dir="ltr">
                  {isAr ? "الأثر المالي: " : "Cost Impact: "}
                  {formatMoneyEgp(decimalLikeToString(d.costImpactEgp), locale)}
                </p>
              ) : null}
              {d.decidedAt ? (
                <p className="text-[11px] text-muted-foreground">
                  {d.decidedBy?.name ?? "—"} ·{" "}
                  {new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-GB", { dateStyle: "medium" }).format(d.decidedAt)}
                  {d.clientNote ? ` · ${d.clientNote}` : ""}
                </p>
              ) : (
                <ClientDecisionActions decisionId={d.id} orderId={d.orderId} locale={locale} />
              )}
            </article>
          ))
        )}
      </section>
    </PageShell>
  );
}
