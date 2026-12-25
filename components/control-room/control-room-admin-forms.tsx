"use client";

import { useActionState } from "react";
import { Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DECISION_TYPE_LABELS,
  WORK_LOG_STATUS_LABELS,
  WORK_LOG_TYPE_LABELS,
} from "@/lib/control-room";
import type { Locale } from "@/lib/i18n/config";
import {
  addWorkLogAction,
  createDecisionRequestAction,
  replySupportTicketAction,
  uploadControlRoomEvidenceAction,
  type CrActionState,
} from "@/server/actions/control-room";

const INIT: CrActionState = { ok: false };

function Msg({ state }: { state: CrActionState }) {
  if (state.error) return <p className="text-xs font-medium text-red-700">{state.error}</p>;
  if (state.success) return <p className="text-xs font-semibold text-emerald-800">{state.success}</p>;
  return null;
}

export function AdminWorkLogForm({ orderId, locale }: { orderId: string; locale: Locale }) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(addWorkLogAction, INIT);
  return (
    <form action={action} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 text-xs">
      <input type="hidden" name="orderId" value={orderId} />
      <select name="activityType" className="h-9 rounded-lg border border-navy/20 bg-white px-2.5">
        {(Object.keys(WORK_LOG_TYPE_LABELS) as (keyof typeof WORK_LOG_TYPE_LABELS)[]).map((k) => (
          <option key={k} value={k}>{WORK_LOG_TYPE_LABELS[k][locale]}</option>
        ))}
      </select>
      <select name="status" defaultValue="COMPLETED" className="h-9 rounded-lg border border-navy/20 bg-white px-2.5">
        {(Object.keys(WORK_LOG_STATUS_LABELS) as (keyof typeof WORK_LOG_STATUS_LABELS)[]).map((k) => (
          <option key={k} value={k}>{WORK_LOG_STATUS_LABELS[k][locale]}</option>
        ))}
      </select>
      <label className="inline-flex items-center gap-2 rounded-lg bg-mist/50 px-3 text-navy">
        <input type="checkbox" name="isPublic" defaultChecked />
        <span>{isAr ? "مرئي للعميل" : "Visible to Client"}</span>
      </label>
      <input name="title" required placeholder={isAr ? "عنوان النشاط *" : "Activity Title *"} className="h-9 rounded-lg border border-navy/20 bg-white px-3 sm:col-span-2 lg:col-span-3" />
      <textarea name="description" required rows={2} placeholder={isAr ? "تفاصيل العمل الذي نفذته MADAR *" : "Description *"} className="rounded-lg border border-navy/20 bg-white px-3 py-2 sm:col-span-2 lg:col-span-3" />
      <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2 lg:col-span-3">
        <Msg state={state} />
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          <span>{isAr ? "إضافة نشاط لـ MADAR Work Log" : "Add Work Log"}</span>
        </Button>
      </div>
    </form>
  );
}

export function AdminDecisionForm({ orderId, locale }: { orderId: string; locale: Locale }) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createDecisionRequestAction, INIT);
  return (
    <form action={action} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 text-xs">
      <input type="hidden" name="orderId" value={orderId} />
      <select name="type" className="h-9 rounded-lg border border-navy/20 bg-white px-2.5">
        {(Object.keys(DECISION_TYPE_LABELS) as (keyof typeof DECISION_TYPE_LABELS)[]).map((k) => (
          <option key={k} value={k}>{DECISION_TYPE_LABELS[k][locale]}</option>
        ))}
      </select>
      <input name="title" required placeholder={isAr ? "عنوان القرار المطلوب *" : "Title *"} className="h-9 rounded-lg border border-navy/20 bg-white px-3 sm:col-span-1 lg:col-span-2" />
      <input name="previousSpec" placeholder={isAr ? "المواصفة الحالية" : "Current Spec"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="proposedSpec" placeholder={isAr ? "المواصفة المقترحة" : "Proposed Spec"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="costImpactEgp" placeholder={isAr ? "الأثر المالي (EGP)" : "Cost Impact"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <textarea name="description" required rows={2} placeholder={isAr ? "تفاصيل طلب الموافقة للعميل *" : "Details *"} className="rounded-lg border border-navy/20 bg-white px-3 py-2 sm:col-span-2 lg:col-span-3" />
      <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2 lg:col-span-3">
        <Msg state={state} />
        <Button type="submit" variant="accent" size="sm" className="font-bold" disabled={pending}>
          {isAr ? "إرسال طلب قرار للعميل" : "Send Decision Request"}
        </Button>
      </div>
    </form>
  );
}

export function AdminEvidenceUploadForm({ orderId, locale }: { orderId: string; locale: Locale }) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(uploadControlRoomEvidenceAction, INIT);
  return (
    <form action={action} className="flex flex-wrap items-center gap-3 text-xs">
      <input type="hidden" name="orderId" value={orderId} />
      <input name="evidence" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" required className="text-xs" />
      <Button type="submit" variant="primary" size="sm" disabled={pending}>
        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{isAr ? "رفع لمعرض Factory Inside" : "Upload Evidence"}</span>
      </Button>
      <Msg state={state} />
    </form>
  );
}

export function AdminTicketReplyForm({
  ticketId,
  orderId,
  locale,
}: {
  ticketId: string;
  orderId: string;
  locale: Locale;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(replySupportTicketAction, INIT);
  return (
    <form action={action} className="mt-2 flex flex-wrap gap-2 text-xs">
      <input type="hidden" name="ticketId" value={ticketId} />
      <input type="hidden" name="orderId" value={orderId} />
      <input name="replyText" required placeholder={isAr ? "اكتب الرد للعميل..." : "Reply..."} className="h-8 min-w-[180px] flex-1 rounded-lg border border-navy/20 bg-white px-2.5" />
      <select name="status" defaultValue="RESOLVED" className="h-8 rounded-lg border border-navy/20 bg-white px-2">
        <option value="RESOLVED">{isAr ? "تم الحل" : "Resolved"}</option>
        <option value="PENDING_RESPONSE">{isAr ? "بانتظار رد العميل" : "Pending"}</option>
      </select>
      <Button type="submit" variant="primary" size="sm" disabled={pending}>
        {isAr ? "رد" : "Reply"}
      </Button>
      <Msg state={state} />
    </form>
  );
}
