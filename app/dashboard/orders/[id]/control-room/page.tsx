import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Landmark,
  LifeBuoy,
  Play,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import {
  AskMadarOrderAi,
  ClientDecisionActions,
  ClientSupportTicketForm,
  ValueReportPrintButton,
} from "@/components/control-room/control-room-client-widgets";
import {
  StatusBadge,
  stageStatusTone,
} from "@/components/orders/status-badge";
import { Button } from "@/components/ui/button";
import {
  EXPENSE_CATEGORY_LABELS,
  QUALITY_STATUS_LABELS,
  orderStatusLabel,
  orderStatusToneClass,
} from "@/lib/admin-labels";
import { requireUser } from "@/lib/auth";
import {
  DECISION_STATUS_LABELS,
  DECISION_TYPE_LABELS,
  TICKET_STATUS_LABELS,
  WHY_MADAR_COMPARISON,
  WORK_LOG_STATUS_LABELS,
  WORK_LOG_TYPE_LABELS,
  buildPassportBarcodeSvg,
} from "@/lib/control-room";
import { getDictionary } from "@/lib/i18n/server";
import {
  decimalLikeToString,
  formatMoneyEgp,
  subtractMoneyStrings,
  sumMoneyStrings,
} from "@/lib/money";
import { isStaffRole } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ClientOrderControlRoomPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [user, { locale, t }] = await Promise.all([
    requireUser(),
    getDictionary(),
  ]);
  const isAr = locale === "ar";
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  // Strict client-level isolation: staff OR linked OrderParticipation ONLY
  const staff = isStaffRole(user.role);
  if (!staff) {
    const part = await prisma.orderParticipation.findFirst({
      where: {
        orderId: id,
        userId: user.id,
        status: { in: ["PENDING", "APPROVED"] },
      },
      select: { id: true },
    });
    if (!part) {
      return (
        <PageShell locale={locale} t={t}>
          <div className="mx-auto max-w-md px-4 py-16 text-center">
            <ShieldAlert className="mx-auto h-10 w-10 text-navy" aria-hidden="true" />
            <h1 className="mt-3 text-lg font-bold text-navy">
              {isAr
                ? "غير مصرح لك بالوصول لغرفة قيادة هذا الأوردر"
                : "You do not have access to this Order Control Room"}
            </h1>
            <Link href="/dashboard/tracking" className="mt-4 inline-block">
              <Button variant="primary" size="sm">
                {isAr ? "العودة لمتابعة أوردراتي" : "Back to My Orders"}
              </Button>
            </Link>
          </div>
        </PageShell>
      );
    }
  }

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      productionManager: { select: { name: true } },
      stages: {
        orderBy: { sortOrder: "asc" },
        include: { updatedBy: { select: { name: true } } },
      },
      workLogs: {
        where: staff ? undefined : { isPublic: true },
        orderBy: { createdAt: "desc" },
        include: { employee: { select: { name: true } } },
      },
      documents: {
        where: { isPublic: true, category: "PRODUCTION_PHOTO" },
        orderBy: { createdAt: "desc" },
        select: { id: true, fileName: true, mimeType: true, createdAt: true },
      },
      expenses: { orderBy: { expenseDate: "desc" } },
      paymentLedger: {
        where: { partyType: { in: ["CUSTOMER_RECEIVABLE", "DEPOSIT"] } },
        orderBy: { createdAt: "desc" },
      },
      qualityInspections: { orderBy: { inspectionDate: "desc" } },
      decisionRequests: {
        orderBy: { createdAt: "desc" },
        include: { decidedBy: { select: { name: true } } },
      },
      supportTickets: {
        orderBy: { createdAt: "desc" },
        include: {
          author: { select: { name: true } },
          repliedBy: { select: { name: true } },
        },
      },
      deliveries: { orderBy: { deliveryDate: "desc" } },
    },
  });

  if (!order) {
    return (
      <PageShell locale={locale} t={t}>
        <div className="mx-auto max-w-md px-4 py-16 text-center">
          <h1 className="text-xl font-bold text-navy">{t.orders.notFoundTitle}</h1>
        </div>
      </PageShell>
    );
  }

  const pct =
    order.targetQuantity > 0
      ? Math.min(100, Math.floor((order.producedQuantity * 100) / order.targetQuantity))
      : 0;
  const barcodeSvg = buildPassportBarcodeSvg(order.code);
  const actualCostEgp = sumMoneyStrings(order.expenses.map((e) => decimalLikeToString(e.amount)));
  const estCostEgp = decimalLikeToString(order.totalEstimatedCost);
  const paidEgp = sumMoneyStrings(
    order.paymentLedger
      .filter((l) => l.direction === "IN" && l.status === "SETTLED")
      .map((l) => decimalLikeToString(l.amount)),
  );
  const totalPriceEgp = decimalLikeToString(order.totalBudget);
  const outstandingEgp = subtractMoneyStrings(totalPriceEgp, paidEgp);
  const completedStages = order.stages.filter((s) => s.status === "COMPLETED").length;
  const resolvedTickets = order.supportTickets.filter((tk) => tk.status === "RESOLVED").length;
  const approvedDecisions = order.decisionRequests.filter((d) => d.status === "APPROVED").length;

  const fmtDate = (d: Date | null) =>
    d ? new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-GB", { dateStyle: "medium" }).format(d) : "—";

  const imageUrl = order.imageMime ? `/api/orders/${order.id}/image?v=${order.updatedAt.getTime()}` : null;

  return (
    <PageShell locale={locale} t={t}>
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 print:space-y-4 print:px-0">
        {/* Top Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
          <Link
            href={staff ? `/admin/control-room/${order.id}` : "/dashboard/tracking"}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy hover:underline"
          >
            <BackIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {staff
                ? isAr ? "إدارة غرفة القيادة (Admin)" : "Admin Control Center"
                : isAr ? "متابعة أوردراتي" : "My Orders"}
            </span>
          </Link>
          <ValueReportPrintButton
            label={isAr ? "تقرير قيمة MADAR (PDF / طباعة)" : "MADAR Value Report (PDF)"}
          />
        </div>

        {/* A. ORDER IDENTITY & DIGITAL PASSPORT */}
        <section className="rounded-2xl bg-navy p-5 text-mist sm:p-6 print:border print:border-navy print:bg-white print:text-navy">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              {imageUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={imageUrl}
                  alt={isAr ? order.titleAr : order.titleEn}
                  className="h-28 w-28 shrink-0 rounded-xl border border-mist/20 object-cover"
                />
              ) : null}
              <div className="space-y-2">
                <p className="text-[11px] font-bold tracking-wide text-lime print:text-navy">
                  MADAR ORDER CONTROL ROOM
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-bold text-lime print:text-navy" dir="ltr">
                    {order.code}
                  </span>
                  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${orderStatusToneClass(order.status)}`}>
                    {orderStatusLabel(order.status, locale)}
                  </span>
                </div>
                <h1 className="text-xl font-bold sm:text-2xl">
                  {isAr ? order.titleAr : order.titleEn}
                </h1>
                <p className="text-xs text-mist/80 print:text-muted-foreground">
                  {order.targetQuantity} {isAr ? "قطعة" : "pcs"}
                  {order.productColors ? ` · ${order.productColors}` : ""}
                  {order.availableSizes ? ` · ${order.availableSizes}` : ""}
                  {order.fabricType ? ` · ${order.fabricType}` : ""}
                </p>
                <p className="text-xs text-mist/75 print:text-muted-foreground">
                  {isAr ? "مدير الأوردر: " : "Manager: "}
                  <strong>{order.productionManager?.name ?? (isAr ? "فريق عمليات مدار" : "MADAR Ops Team")}</strong>
                  {" · "}
                  {isAr ? "التسليم المتوقع: " : "Expected Delivery: "}
                  <strong>{fmtDate(order.finalDeliveryDate ?? order.expectedEndDate)}</strong>
                </p>
              </div>
            </div>

            {/* Digital Order Passport + Scannable Code-39 Barcode */}
            <div className="rounded-xl bg-white p-3.5 text-center text-navy shadow-xs">
              <p className="text-[10px] font-bold tracking-wide text-navy/70">
                {isAr ? "جواز الأوردر الرقمي" : "DIGITAL ORDER PASSPORT"}
              </p>
              <div
                className="mt-1.5 flex justify-center"
                dangerouslySetInnerHTML={{ __html: barcodeSvg }}
              />
              <p className="mt-1 font-mono text-[11px] font-bold text-navy" dir="ltr">
                {order.code}
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-3 border-t border-mist/15 pt-4 text-xs sm:grid-cols-4">
            <div>
              <p className="text-mist/65 print:text-muted-foreground">{isAr ? "السعر المتفق عليه" : "Agreed Price"}</p>
              <p className="mt-0.5 text-base font-bold" dir="ltr">{formatMoneyEgp(totalPriceEgp, locale)}</p>
            </div>
            <div>
              <p className="text-mist/65 print:text-muted-foreground">{isAr ? "التكلفة التقديرية" : "Est. Cost"}</p>
              <p className="mt-0.5 text-base font-bold" dir="ltr">{formatMoneyEgp(estCostEgp, locale)}</p>
            </div>
            <div>
              <p className="text-mist/65 print:text-muted-foreground">{isAr ? "نسبة الإنجاز الفعلية" : "Actual Progress"}</p>
              <p className="mt-0.5 text-base font-bold text-lime print:text-navy" dir="ltr">
                {pct}% ({order.producedQuantity}/{order.targetQuantity})
              </p>
            </div>
            <div>
              <p className="text-mist/65 print:text-muted-foreground">{isAr ? "المراحل المكتملة" : "Stages Done"}</p>
              <p className="mt-0.5 text-base font-bold" dir="ltr">
                {completedStages}/{order.stages.length}
              </p>
            </div>
          </div>
        </section>

        {/* B. PRODUCTION JOURNEY (Actual OrderStage Records) */}
        <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-4">
          <h2 className="text-base font-bold text-navy">
            {isAr ? "رحلة التصنيع (Production Journey)" : "Production Journey"}
          </h2>
          <ol className="space-y-2.5 text-xs">
            {order.stages.map((st) => {
              const done = st.status === "COMPLETED";
              const active = st.status === "IN_PROGRESS";
              return (
                <li
                  key={st.id}
                  className={cn(
                    "flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3",
                    done ? "border-lime bg-lime/10" : active ? "border-navy bg-navy/5" : "border-navy/10",
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <span className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                      done && "bg-lime text-navy",
                      active && "bg-navy text-lime",
                      !done && !active && "bg-navy/10 text-navy/60",
                    )}>
                      {done ? <Check className="h-3.5 w-3.5" /> : active ? <Play className="h-3 w-3" /> : st.sortOrder}
                    </span>
                    <div>
                      <p className="font-bold text-navy">{isAr ? st.titleAr : st.titleEn}</p>
                      {st.notes ? <p className="text-muted-foreground">{st.notes}</p> : null}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {st.startedAt ? <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"><Clock className="h-3 w-3" />{fmtDate(st.startedAt)}</span> : null}
                    {st.completedAt ? <span className="text-[11px] font-semibold text-navy">→ {fmtDate(st.completedAt)}</span> : null}
                    {st.updatedBy?.name ? <span className="text-[11px] text-muted-foreground">· {st.updatedBy.name}</span> : null}
                    <StatusBadge label={t.statuses.stage[st.status]} tone={stageStatusTone(st.status)} />
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        {/* C. MADAR WORK LOG */}
        <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-navy">
            <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
            {isAr ? "سجل عمل MADAR التشغيلي (MADAR Work Log)" : "MADAR Operational Work Log"}
          </h2>
          {order.workLogs.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              {isAr ? "لا توجد أنشطة تشغيلية موثقة بعد." : "No operational activities documented yet."}
            </p>
          ) : (
            <ul className="divide-y divide-navy/10 text-xs">
              {order.workLogs.map((wl) => (
                <li key={wl.id} className="space-y-1 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-mist px-2 py-0.5 font-semibold text-navy">
                        {WORK_LOG_TYPE_LABELS[wl.activityType][locale]}
                      </span>
                      <span className="font-bold text-navy">{wl.title}</span>
                    </div>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${WORK_LOG_STATUS_LABELS[wl.status].cls}`}>
                      {WORK_LOG_STATUS_LABELS[wl.status][locale]}
                    </span>
                  </div>
                  <p className="text-navy/85">{wl.description}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {wl.employee?.name ?? "MADAR"} · {fmtDate(wl.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* D. FACTORY INSIDE GALLERY */}
        <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-navy">
            <Camera className="h-4 w-4" aria-hidden="true" />
            {isAr ? "داخل المصنع (Factory Inside)" : "Factory Inside"}
          </h2>
          {order.documents.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              {isAr ? "لا توجد صور أو أدلة تصنيع منشورة بعد." : "No published production photos yet."}
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {order.documents.map((doc) => (
                <a
                  key={doc.id}
                  href={`/api/customer/documents/${doc.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="overflow-hidden rounded-xl border border-navy/10 bg-mist"
                >
                  {doc.mimeType.startsWith("image/") ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={`/api/customer/documents/${doc.id}`}
                      alt={doc.fileName}
                      loading="lazy"
                      className="aspect-square w-full object-cover"
                    />
                  ) : (
                    <div className="flex aspect-square items-center justify-center p-3 text-center text-xs font-bold text-navy underline">
                      {doc.fileName}
                    </div>
                  )}
                </a>
              ))}
            </div>
          )}
        </section>

        {/* E. COST TRANSPARENCY */}
        <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-4">
          <h2 className="flex items-center gap-2 text-base font-bold text-navy">
            <Landmark className="h-4 w-4" aria-hidden="true" />
            {isAr ? "الشفافية المالية للأوردر (Cost Transparency)" : "Cost Transparency"}
          </h2>
          <div className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-mist/60 p-3.5">
              <p className="text-muted-foreground">{isAr ? "التكلفة التقديرية" : "Estimated Cost"}</p>
              <p className="mt-1 text-base font-bold text-navy" dir="ltr">{formatMoneyEgp(estCostEgp, locale)}</p>
            </div>
            <div className="rounded-xl bg-mist/60 p-3.5">
              <p className="text-muted-foreground">{isAr ? "المصروف الفعلي المسجل" : "Actual Recorded"}</p>
              <p className="mt-1 text-base font-bold text-navy" dir="ltr">{formatMoneyEgp(actualCostEgp, locale)}</p>
            </div>
            <div className="rounded-xl bg-lime/25 p-3.5">
              <p className="text-navy/80">{isAr ? "المدفوع (دفتر التسويات)" : "Paid"}</p>
              <p className="mt-1 text-base font-bold text-navy" dir="ltr">{formatMoneyEgp(paidEgp, locale)}</p>
            </div>
            <div className="rounded-xl bg-mist/60 p-3.5">
              <p className="text-muted-foreground">{isAr ? "المتبقي المستحق" : "Outstanding"}</p>
              <p className="mt-1 text-base font-bold text-navy" dir="ltr">{formatMoneyEgp(outstandingEgp, locale)}</p>
            </div>
          </div>
          {order.expenses.length > 0 ? (
            <ul className="divide-y divide-navy/10 text-xs">
              {order.expenses.map((e) => (
                <li key={e.id} className="flex justify-between py-2">
                  <span>{EXPENSE_CATEGORY_LABELS[e.category][locale]} · {e.description}</span>
                  <span className="font-mono font-bold text-navy" dir="ltr">{formatMoneyEgp(decimalLikeToString(e.amount), locale)}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        {/* F. QUALITY LAB */}
        <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-3">
          <h2 className="text-base font-bold text-navy">{isAr ? "معمل الجودة (Quality Lab)" : "Quality Lab"}</h2>
          {order.qualityInspections.length === 0 ? (
            <p className="text-xs text-muted-foreground">{isAr ? "لم يتم تسجيل تقارير فحص جودة بعد." : "No QC reports yet."}</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {order.qualityInspections.map((q) => (
                <li key={q.id} className="rounded-xl border border-navy/10 p-3">
                  <div className="flex flex-wrap justify-between gap-2 font-bold text-navy">
                    <span>{QUALITY_STATUS_LABELS[q.status][locale]} · {q.inspectorName}</span>
                    <span dir="ltr">{fmtDate(q.inspectionDate)}</span>
                  </div>
                  <p className="mt-1" dir="ltr">Inspected: {q.inspectedQuantity} | Accepted: {q.acceptedQuantity} | Rejected: {q.rejectedQuantity}</p>
                  {q.defectNotes ? <p className="mt-1 text-muted-foreground">{q.defectNotes}</p> : null}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* G. DECISION CENTER */}
        <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-navy">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {isAr ? "مركز القرارات والموافقات (Decision Center)" : "Client Decision Center"}
          </h2>
          {order.decisionRequests.length === 0 ? (
            <p className="text-xs text-muted-foreground">{isAr ? "لا توجد طلبات موافقة معلّقة." : "No decision requests yet."}</p>
          ) : (
            <div className="space-y-3">
              {order.decisionRequests.map((d) => (
                <div key={d.id} className="space-y-2 rounded-xl border border-navy/10 p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="rounded bg-mist px-2 py-0.5 font-semibold text-navy">{DECISION_TYPE_LABELS[d.type][locale]}</span>
                      <span className="ms-2 text-sm font-bold text-navy">{d.title}</span>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 font-bold ${DECISION_STATUS_LABELS[d.status].cls}`}>
                      {DECISION_STATUS_LABELS[d.status][locale]}
                    </span>
                  </div>
                  <p className="text-navy/85">{d.description}</p>
                  {(d.previousSpec || d.proposedSpec) ? (
                    <p className="text-muted-foreground">
                      {d.previousSpec ? `${d.previousSpec} → ` : ""}
                      <strong>{d.proposedSpec ?? ""}</strong>
                    </p>
                  ) : null}
                  {d.costImpactEgp ? (
                    <p className="font-bold text-navy" dir="ltr">
                      Cost impact: {formatMoneyEgp(decimalLikeToString(d.costImpactEgp), locale)}
                    </p>
                  ) : null}
                  {d.decidedAt ? (
                    <p className="text-[11px] text-muted-foreground">
                      {d.decidedBy?.name ?? "—"} · {fmtDate(d.decidedAt)}
                      {d.clientNote ? ` · ${d.clientNote}` : ""}
                    </p>
                  ) : (
                    <ClientDecisionActions decisionId={d.id} orderId={order.id} locale={locale} />
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* H. MADAR SUPPORT */}
        <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-4 print:hidden">
          <h2 className="flex items-center gap-2 text-base font-bold text-navy">
            <LifeBuoy className="h-4 w-4" aria-hidden="true" />
            {isAr ? "الدعم والتصعيد الخاص بالأوردر (MADAR Support)" : "Order Support & Escalation"}
          </h2>
          <ClientSupportTicketForm orderId={order.id} locale={locale} />
          {order.supportTickets.length > 0 ? (
            <ul className="divide-y divide-navy/10 text-xs">
              {order.supportTickets.map((tk) => (
                <li key={tk.id} className="space-y-1 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-navy">{tk.subject}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${TICKET_STATUS_LABELS[tk.status].cls}`}>
                      {TICKET_STATUS_LABELS[tk.status][locale]}
                    </span>
                  </div>
                  <p className="text-muted-foreground">{tk.message}</p>
                  {tk.replyText ? (
                    <p className="rounded-lg bg-lime/20 p-2 text-navy">
                      <strong>{tk.repliedBy?.name ?? "MADAR"}:</strong> {tk.replyText}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        {/* I. WHY MADAR? — ليه MADAR؟ */}
        <section className="space-y-4 rounded-2xl border border-lime bg-lime/10 p-5 sm:p-6">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-navy">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
              WHY MADAR? — ليه MADAR؟
            </h2>
            <p className="text-xs text-navy/80">
              {isAr
                ? "قيمة حقيقية موثقة بالعمل الفعلي المسجل على هذا الأوردر — بدون أي أرقام توفير تقديرية أو مفبركة."
                : "Documented operational value backed strictly by real records on this order."}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: isAr ? "مهام موثقة" : "Work Logs", val: order.workLogs.length },
              { label: isAr ? "مراحل مكتملة" : "Stages Done", val: completedStages },
              { label: isAr ? "صور وأدلة" : "Evidence", val: order.documents.length },
              { label: isAr ? "فحوصات جودة" : "QC Reports", val: order.qualityInspections.length },
              { label: isAr ? "قرارات معتمدة" : "Approvals", val: approvedDecisions },
              { label: isAr ? "تذاكر تم حلها" : "Resolved Tickets", val: resolvedTickets },
            ].map((s) => (
              <div key={s.label} className="rounded-xl bg-white p-3 text-center">
                <p className="text-xl font-bold text-navy" dir="ltr">{s.val}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>
          <div className="overflow-hidden rounded-xl border border-navy/10 bg-white">
            <table className="w-full text-xs">
              <thead className="bg-navy text-mist">
                <tr>
                  <th className="px-4 py-2.5 text-start">{isAr ? "المسؤولية التشغيلية" : "Responsibility"}</th>
                  <th className="px-3 py-2.5 text-center">{isAr ? "تديرها بنفسك" : "Manage Yourself"}</th>
                  <th className="px-3 py-2.5 text-center">{isAr ? "عبر MADAR" : "Through MADAR"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/10">
                {WHY_MADAR_COMPARISON.map((row) => (
                  <tr key={row.en}>
                    <td className="px-4 py-2 font-medium text-navy">{isAr ? row.ar : row.en}</td>
                    <td className="px-3 py-2 text-center text-muted-foreground">{isAr ? "عبء تشغيلي عليك" : "Manual burden"}</td>
                    <td className="px-3 py-2 text-center font-bold text-navy">{isAr ? "مُدارة وموثّقة" : "Managed & logged"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* J. ASK MADAR AI */}
        <AskMadarOrderAi orderId={order.id} locale={locale} />
      </div>
    </PageShell>
  );
}
