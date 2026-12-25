import Link from "next/link";
import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
import {
  AdminDecisionForm,
  AdminEvidenceUploadForm,
  AdminTicketReplyForm,
  AdminWorkLogForm,
} from "@/components/control-room/control-room-admin-forms";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import {
  DECISION_STATUS_LABELS,
  DECISION_TYPE_LABELS,
  TICKET_STATUS_LABELS,
  WORK_LOG_STATUS_LABELS,
  WORK_LOG_TYPE_LABELS,
} from "@/lib/control-room";
import { getDictionary } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminOrderControlRoomManagePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireUser();
  const { locale } = await getDictionary();
  const isAr = locale === "ar";
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      workLogs: { orderBy: { createdAt: "desc" }, include: { employee: { select: { name: true } } } },
      decisionRequests: { orderBy: { createdAt: "desc" } },
      supportTickets: { orderBy: { createdAt: "desc" }, include: { author: { select: { name: true } } } },
      documents: {
        where: { isPublic: true, category: "PRODUCTION_PHOTO" },
        orderBy: { createdAt: "desc" },
        select: { id: true, fileName: true, sizeBytes: true },
      },
    },
  });

  if (!order) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-navy/10 bg-white p-10 text-center">
        <h1 className="text-lg font-bold text-navy">{isAr ? "الأوردر غير موجود" : "Order not found"}</h1>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link href="/admin/control-room" className="inline-flex items-center gap-1 text-xs font-semibold text-navy hover:underline">
            <BackIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>ORDER CONTROL CENTER</span>
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-navy">
            {order.code} — {isAr ? order.titleAr : order.titleEn}
          </h1>
        </div>
        <Link href={`/dashboard/orders/${order.id}/control-room`} target="_blank">
          <Button variant="accent" size="sm" className="font-bold">
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? "معاينة غرفة العميل" : "Client Control Room"}</span>
          </Button>
        </Link>
      </div>

      {/* 1. Work Log */}
      <section className="space-y-3 rounded-2xl border border-navy/10 bg-white p-5">
        <h2 className="text-sm font-bold text-navy">{isAr ? "توثيق نشاط تشغيلي (MADAR Work Log)" : "Add Work Log"}</h2>
        <AdminWorkLogForm orderId={order.id} locale={locale} />
        {order.workLogs.length > 0 ? (
          <ul className="divide-y divide-navy/10 pt-2 text-xs">
            {order.workLogs.map((wl) => (
              <li key={wl.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>
                  <strong>{WORK_LOG_TYPE_LABELS[wl.activityType][locale]}:</strong> {wl.title}
                </span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${WORK_LOG_STATUS_LABELS[wl.status].cls}`}>
                  {WORK_LOG_STATUS_LABELS[wl.status][locale]}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {/* 2. Decision Center */}
      <section className="space-y-3 rounded-2xl border border-navy/10 bg-white p-5">
        <h2 className="text-sm font-bold text-navy">{isAr ? "إرسال طلب قرار للعميل (Decision Center)" : "Send Decision Request"}</h2>
        <AdminDecisionForm orderId={order.id} locale={locale} />
        {order.decisionRequests.length > 0 ? (
          <ul className="divide-y divide-navy/10 pt-2 text-xs">
            {order.decisionRequests.map((d) => (
              <li key={d.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span><strong>{DECISION_TYPE_LABELS[d.type][locale]}:</strong> {d.title}</span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${DECISION_STATUS_LABELS[d.status].cls}`}>
                  {DECISION_STATUS_LABELS[d.status][locale]}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {/* 3. Factory Inside Evidence */}
      <section className="space-y-3 rounded-2xl border border-navy/10 bg-white p-5">
        <h2 className="text-sm font-bold text-navy">{isAr ? "رفع صور وأدلة لمعرض Factory Inside" : "Upload Factory Inside Evidence"}</h2>
        <AdminEvidenceUploadForm orderId={order.id} locale={locale} />
        <p className="text-xs text-muted-foreground">
          {isAr ? `إجمالي الملفات المنشورة للعميل: ${order.documents.length}` : `Published evidence files: ${order.documents.length}`}
        </p>
      </section>

      {/* 4. Support Tickets */}
      <section className="space-y-3 rounded-2xl border border-navy/10 bg-white p-5">
        <h2 className="text-sm font-bold text-navy">{isAr ? "تذاكر الدعم والتصعيد" : "Support Tickets"}</h2>
        {order.supportTickets.length === 0 ? (
          <p className="text-xs text-muted-foreground">{isAr ? "لا توجد تذاكر دعم لهذا الأوردر." : "No support tickets."}</p>
        ) : (
          <div className="space-y-3 text-xs">
            {order.supportTickets.map((tk) => (
              <div key={tk.id} className="rounded-xl border border-navy/10 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-navy">{tk.subject} · {tk.author?.name ?? "Client"}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${TICKET_STATUS_LABELS[tk.status].cls}`}>
                    {TICKET_STATUS_LABELS[tk.status][locale]}
                  </span>
                </div>
                <p className="mt-1 text-muted-foreground">{tk.message}</p>
                {tk.replyText ? (
                  <p className="mt-2 rounded bg-lime/20 p-2 text-navy">{tk.replyText}</p>
                ) : (
                  <AdminTicketReplyForm ticketId={tk.id} orderId={order.id} locale={locale} />
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
