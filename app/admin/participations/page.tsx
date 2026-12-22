import Link from "next/link";
import { MessageCircle } from "lucide-react";
import {
  StatusBadge,
  reviewStatusTone,
} from "@/components/orders/status-badge";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { decimalLikeToString, formatMoneyEgp } from "@/lib/money";
import { getEffectivePermissions } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import {
  adminReviewParticipationAction,
  adminUpdateWhatsappFollowupAction,
} from "@/server/actions/participation-admin";

export const dynamic = "force-dynamic";

const WA_STATUS_LABELS = {
  PENDING_CONTACT: { ar: "بانتظار التواصل", en: "Pending Contact" },
  REDIRECTED: { ar: "تم التحويل للواتساب", en: "Redirected to WhatsApp" },
  CONTACTED: { ar: "تم التواصل", en: "Contacted" },
  FOLLOW_UP: { ar: "قيد المتابعة", en: "Follow-up" },
  CLOSED: { ar: "مغلق", en: "Closed" },
} as const;

export default async function AdminParticipationsPage() {
  const [user, { locale, t }] = await Promise.all([
    requireUser(),
    getDictionary(),
  ]);
  const isAr = locale === "ar";
  const perms = await getEffectivePermissions(user.role);

  const items = await prisma.orderParticipation.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      order: {
        select: {
          id: true,
          code: true,
          titleAr: true,
          titleEn: true,
          unitPrice: true,
        },
      },
      user: { select: { name: true, email: true, phone: true } },
      reviewedBy: { select: { name: true } },
    },
  });

  const fmtDate = (d: Date | null) =>
    d
      ? new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-GB", {
          dateStyle: "short",
          timeStyle: "short",
        }).format(d)
      : "—";

  const cleanPhone = (phone: string | null) => {
    if (!phone) return null;
    const digits = phone.replace(/\D/g, "");
    if (digits.startsWith("01") && digits.length === 11) return `2${digits}`;
    return digits.length >= 10 ? digits : null;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy">
          {isAr ? "إدارة طلبات المشاركة ومتابعة واتساب" : "Participation Requests & WhatsApp Tracking"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {isAr
            ? `إجمالي الطلبات: ${items.length} — كل قبول أو رفض يحدّث الإجمالي المعتمد ذرياً ويسجّل في سجل التدقيق.`
            : `Total requests: ${items.length} — decisions update funded totals atomically and log to audit.`}
        </p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-navy/20 bg-white p-12 text-center text-sm text-muted-foreground">
          {isAr
            ? "لا توجد طلبات مشاركة مسجلة بعد."
            : "No participation requests recorded yet."}
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const reqCode = item.requestCode ?? item.id.slice(0, 10).toUpperCase();
            const unitStr = decimalLikeToString(
              item.unitPrice.toString() !== "0" ? item.unitPrice : item.order.unitPrice,
            );
            const totalStr = decimalLikeToString(item.amount);
            const waPhone = cleanPhone(item.user.phone);

            return (
              <article
                key={item.id}
                className="space-y-4 rounded-xl border border-navy/10 bg-white p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-navy" dir="ltr">
                        {reqCode}
                      </span>
                      <Link
                        href={`/admin/orders/${item.order.id}`}
                        className="font-mono text-xs text-navy/70 underline underline-offset-4"
                        dir="ltr"
                      >
                        {item.order.code}
                      </Link>
                      <StatusBadge
                        label={t.statuses.participation[item.status]}
                        tone={reviewStatusTone(item.status)}
                      />
                      <span className="rounded-full bg-mist px-2.5 py-0.5 text-[11px] font-semibold text-navy">
                        {WA_STATUS_LABELS[item.whatsappStatus][locale]}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-navy">
                      {isAr ? item.order.titleAr : item.order.titleEn}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.user.name} · <span dir="ltr">{item.user.email}</span>
                      {item.user.phone ? (
                        <>
                          {" "}· <span dir="ltr">{item.user.phone}</span>
                        </>
                      ) : null}
                    </p>
                  </div>

                  <div className="text-end text-xs">
                    <p className="font-bold text-navy" dir="ltr">
                      {formatMoneyEgp(totalStr, locale)}
                    </p>
                    <p className="text-muted-foreground" dir="ltr">
                      {item.quantity.toLocaleString("en-US")} × {formatMoneyEgp(unitStr, locale)}
                    </p>
                    <p className="text-[11px] text-muted-foreground" dir="ltr">
                      {fmtDate(item.createdAt)}
                    </p>
                  </div>
                </div>

                {item.notes ? (
                  <p className="rounded-lg bg-mist/50 px-3 py-2 text-xs text-navy">
                    <strong>{isAr ? "ملاحظات المستخدم: " : "User notes: "}</strong>
                    {item.notes}
                  </p>
                ) : null}

                <div className="flex flex-wrap gap-4 text-[11px] text-muted-foreground">
                  <span>
                    {isAr ? "تاريخ التحويل للواتساب: " : "WhatsApp Redirected: "}
                    <strong className="text-navy" dir="ltr">
                      {fmtDate(item.whatsappRedirectedAt)}
                    </strong>
                  </span>
                  {item.reviewedBy ? (
                    <span>
                      {isAr ? "تمت المراجعة بواسطة: " : "Reviewed by: "}
                      <strong className="text-navy">{item.reviewedBy.name}</strong> ({fmtDate(item.reviewedAt)})
                    </span>
                  ) : null}
                  {item.decisionReason ? (
                    <span>
                      {isAr ? "سبب القرار: " : "Reason: "}
                      <strong className="text-navy">{item.decisionReason}</strong>
                    </span>
                  ) : null}
                </div>

                <div className="grid gap-3 border-t border-navy/10 pt-3 lg:grid-cols-2">
                  {/* Decision Controls */}
                  {perms.canApprove ? (
                    <form
                      action={adminReviewParticipationAction}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <input type="hidden" name="participationId" value={item.id} />
                      <input
                        name="decisionReason"
                        defaultValue={item.decisionReason ?? ""}
                        placeholder={isAr ? "سبب القبول / الرفض" : "Decision reason"}
                        className="min-w-[160px] flex-1 rounded-lg border border-navy/20 bg-white px-3 py-1.5 text-xs text-navy"
                      />
                      <select
                        name="status"
                        defaultValue={item.status === "PENDING" ? "APPROVED" : item.status}
                        className="rounded-lg border border-navy/20 bg-white px-2.5 py-1.5 text-xs text-navy"
                      >
                        <option value="APPROVED">{isAr ? "قبول" : "Approve"}</option>
                        <option value="REJECTED">{isAr ? "رفض" : "Reject"}</option>
                        <option value="CANCELLED">{isAr ? "إلغاء" : "Cancel"}</option>
                      </select>
                      <Button type="submit" variant="primary" size="sm" className="min-h-[38px]">
                        {isAr ? "حفظ القرار" : "Save"}
                      </Button>
                    </form>
                  ) : null}

                  {/* WhatsApp Follow-up Controls */}
                  {perms.canEdit ? (
                    <form
                      action={adminUpdateWhatsappFollowupAction}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <input type="hidden" name="participationId" value={item.id} />
                      <select
                        name="whatsappStatus"
                        defaultValue={item.whatsappStatus}
                        className="rounded-lg border border-navy/20 bg-white px-2.5 py-1.5 text-xs text-navy"
                      >
                        {Object.entries(WA_STATUS_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v[locale]}
                          </option>
                        ))}
                      </select>
                      <input
                        name="contactNotes"
                        defaultValue={item.contactNotes ?? ""}
                        placeholder={isAr ? "ملاحظات متابعة واتساب" : "Follow-up notes"}
                        className="min-w-[150px] flex-1 rounded-lg border border-navy/20 bg-white px-3 py-1.5 text-xs text-navy"
                      />
                      <Button type="submit" variant="outline" size="sm" className="min-h-[38px]">
                        {isAr ? "تحديث" : "Update"}
                      </Button>
                      {waPhone ? (
                        <a
                          href={`https://wa.me/${waPhone}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-lime px-3 text-xs font-bold text-navy"
                        >
                          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isAr ? "واتساب" : "WA"}</span>
                        </a>
                      ) : null}
                    </form>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
