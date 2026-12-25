"use client";

import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import type { LeadStage } from "@prisma/client";
import { LEAD_STAGE_LABELS, LEAD_STAGE_ORDER } from "@/lib/diagnostic/catalog";
import { adminUpdateLeadAction } from "@/server/actions/diagnostic";

export function AdminLeadEditor({
  leadId,
  initialStage,
  initialAssignedToId,
  initialFollowUp,
  initialNotes,
  staffUsers,
  isAr,
}: {
  leadId: string;
  initialStage: LeadStage;
  initialAssignedToId: string;
  initialFollowUp: string;
  initialNotes: string;
  staffUsers: Array<{ id: string; name: string }>;
  isAr: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setErr(null);
    const fd = new FormData(e.currentTarget);
    const res = await adminUpdateLeadAction(fd);
    setBusy(false);
    if (res.ok) {
      setMsg(isAr ? "تم حفظ التحديثات." : "Saved successfully.");
    } else {
      setErr(res.error ?? (isAr ? "تعذر الحفظ." : "Failed to save."));
    }
  };

  return (
    <form
      onSubmit={(e) => void onSubmit(e)}
      className="space-y-4 rounded-2xl border border-navy/10 bg-white p-5 shadow-sm"
    >
      <input type="hidden" name="leadId" value={leadId} />
      <h2 className="text-base font-bold text-navy">
        {isAr ? "تحديث المرحلة والمتابعة" : "Update Stage & Follow-Up"}
      </h2>

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-navy/80">
            {isAr ? "المرحلة" : "Stage"}
          </label>
          <select
            name="stage"
            defaultValue={initialStage}
            className="min-h-[42px] w-full rounded-xl border border-navy/15 px-3 text-xs outline-none focus:border-navy"
          >
            {LEAD_STAGE_ORDER.map((s) => (
              <option key={s} value={s}>
                {isAr ? LEAD_STAGE_LABELS[s].ar : LEAD_STAGE_LABELS[s].en}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold text-navy/80">
            {isAr ? "المسؤول" : "Assigned To"}
          </label>
          <select
            name="assignedToId"
            defaultValue={initialAssignedToId}
            className="min-h-[42px] w-full rounded-xl border border-navy/15 px-3 text-xs outline-none focus:border-navy"
          >
            <option value="">{isAr ? "غير مسند" : "Unassigned"}</option>
            {staffUsers.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold text-navy/80">
            {isAr ? "موعد المتابعة القادم" : "Next Follow-Up"}
          </label>
          <input
            type="date"
            name="nextFollowUpAt"
            defaultValue={initialFollowUp}
            className="min-h-[42px] w-full rounded-xl border border-navy/15 px-3 text-xs outline-none focus:border-navy"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-[11px] font-semibold text-navy/80">
          {isAr ? "ملاحظات داخلية" : "Internal Notes"}
        </label>
        <textarea
          name="internalNotes"
          rows={3}
          defaultValue={initialNotes}
          className="w-full rounded-xl border border-navy/15 p-3 text-xs outline-none focus:border-navy"
        />
      </div>

      <div>
        <label className="mb-1 block text-[11px] font-semibold text-navy/80">
          {isAr ? "إضافة سجل نشاط / مكالمة جديدة (اختياري)" : "Log new activity / note (optional)"}
        </label>
        <input
          type="text"
          name="note"
          placeholder={isAr ? "مثال: تم إرسال ملف المواصفات عبر واتساب..." : "e.g. Sent spec sheet..."}
          className="min-h-[42px] w-full rounded-xl border border-navy/15 px-3 text-xs outline-none focus:border-navy"
        />
      </div>

      {msg ? <p className="text-xs font-semibold text-emerald-700">{msg}</p> : null}
      {err ? <p className="text-xs font-semibold text-red-600">{err}</p> : null}

      <button
        type="submit"
        disabled={busy}
        className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-navy px-5 text-xs font-bold text-lime disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        <span>{isAr ? "حفظ التحديث" : "Save Changes"}</span>
      </button>
    </form>
  );
}
