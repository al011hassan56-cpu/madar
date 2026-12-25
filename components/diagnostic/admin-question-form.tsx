"use client";

import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { SEGMENT_META, SEGMENT_ORDER } from "@/lib/diagnostic/catalog";
import { adminSaveQuestionAction } from "@/server/actions/diagnostic";

export function AdminQuestionForm({ isAr }: { isAr: boolean }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setMsg(null);
    setErr(null);
    const res = await adminSaveQuestionAction(new FormData(form));
    setBusy(false);
    if (res.ok) {
      setMsg(isAr ? "تم حفظ السؤال بنجاح." : "Question saved.");
      form.reset();
    } else {
      setErr(res.error ?? (isAr ? "تعذر حفظ السؤال." : "Failed to save question."));
    }
  };

  return (
    <form
      onSubmit={(e) => void onSubmit(e)}
      className="space-y-3 rounded-2xl border border-navy/10 bg-white p-5 shadow-sm"
    >
      <h2 className="text-base font-bold text-navy">
        {isAr ? "إضافة سؤال تشخيصي جديد" : "Add Diagnostic Question"}
      </h2>
      <div className="grid gap-3 sm:grid-cols-4">
        <input
          type="text"
          name="code"
          required
          placeholder="CODE (e.g. CP_Q6_EXTRA)"
          className="min-h-[40px] rounded-xl border border-navy/15 px-3 text-xs outline-none focus:border-navy"
        />
        <select
          name="segment"
          className="min-h-[40px] rounded-xl border border-navy/15 px-3 text-xs outline-none focus:border-navy"
        >
          <option value="">{isAr ? "مشترك (Q1)" : "Shared (Q1)"}</option>
          {SEGMENT_ORDER.map((s) => (
            <option key={s} value={s}>
              {isAr ? SEGMENT_META[s].labelAr : SEGMENT_META[s].labelEn}
            </option>
          ))}
        </select>
        <select
          name="inputType"
          className="min-h-[40px] rounded-xl border border-navy/15 px-3 text-xs outline-none focus:border-navy"
        >
          <option value="SINGLE">SINGLE</option>
          <option value="MULTI">MULTI</option>
          <option value="TEXT">TEXT</option>
        </select>
        <input
          type="number"
          name="orderIndex"
          min={1}
          max={99}
          defaultValue={5}
          className="min-h-[40px] rounded-xl border border-navy/15 px-3 text-xs outline-none focus:border-navy"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <input
          type="text"
          name="titleAr"
          required
          placeholder={isAr ? "نص السؤال بالعربية" : "Question (Arabic)"}
          className="min-h-[40px] rounded-xl border border-navy/15 px-3 text-xs outline-none focus:border-navy"
        />
        <input
          type="text"
          name="titleEn"
          required
          placeholder="Question (English)"
          className="min-h-[40px] rounded-xl border border-navy/15 px-3 text-xs outline-none focus:border-navy"
        />
      </div>

      <textarea
        name="optionsText"
        rows={3}
        placeholder={
          isAr
            ? "الخيارات (سطر لكل خيار): value|النص بالعربية|English label|concernKey"
            : "Options (one per line): value|Arabic label|English label|concernKey"
        }
        className="w-full rounded-xl border border-navy/15 p-3 text-xs outline-none focus:border-navy"
      />

      <input type="hidden" name="isActive" value="true" />
      {msg ? <p className="text-xs font-semibold text-emerald-700">{msg}</p> : null}
      {err ? <p className="text-xs font-semibold text-red-600">{err}</p> : null}

      <button
        type="submit"
        disabled={busy}
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-navy px-4 text-xs font-bold text-lime disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
        <span>{isAr ? "إضافة السؤال" : "Save Question"}</span>
      </button>
    </form>
  );
}
