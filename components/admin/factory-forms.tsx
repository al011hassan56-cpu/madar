"use client";

import { useActionState } from "react";
import { Save, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n/config";
import type { FormActionState } from "@/server/actions/orders";
import {
  factoryRecordProgressAction,
  updateProductionStageDetailedAction,
} from "@/server/actions/tracking";

const INITIAL: FormActionState = { ok: false };
const INPUT_CLS =
  "w-full rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime";

export function FactoryStageUpdateForm({
  orderId,
  stageId,
  currentStatus,
  defaultNotes,
  locale,
}: {
  orderId: string;
  stageId: string;
  currentStatus: string;
  defaultNotes: string;
  locale: Locale;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(
    updateProductionStageDetailedAction,
    INITIAL,
  );

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="orderId" value={orderId} />
      <input type="hidden" name="stageId" value={stageId} />
      <div className="flex flex-wrap items-center gap-2">
        <select
          name="status"
          defaultValue={currentStatus}
          className="rounded-lg border border-navy/20 bg-white px-2.5 py-1.5 text-xs text-navy"
        >
          <option value="PENDING">{isAr ? "قيد الانتظار" : "Pending"}</option>
          <option value="IN_PROGRESS">{isAr ? "جارٍ التنفيذ" : "In Progress"}</option>
          <option value="COMPLETED">{isAr ? "مكتملة" : "Completed"}</option>
          <option value="SKIPPED">{isAr ? "تم التجاوز" : "Skipped"}</option>
        </select>
        <input
          name="notes"
          defaultValue={defaultNotes}
          placeholder={isAr ? "ملاحظات المرحلة" : "Stage notes"}
          className="min-w-[160px] flex-1 rounded-lg border border-navy/20 bg-white px-2.5 py-1.5 text-xs text-navy"
        />
        <Button type="submit" variant="outline" size="sm" disabled={pending} className="min-h-[36px]">
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isAr ? "تحديث" : "Save"}</span>
        </Button>
      </div>
      {state.error ? <p className="text-[11px] font-medium text-red-700">{state.error}</p> : null}
      {state.ok && state.success ? <p className="text-[11px] font-semibold text-navy">{state.success}</p> : null}
    </form>
  );
}

export function FactoryProgressForm({
  orderId,
  currentProduced,
  targetQuantity,
  defaultExpectedEnd,
  locale,
}: {
  orderId: string;
  currentProduced: number;
  targetQuantity: number;
  defaultExpectedEnd: string;
  locale: Locale;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(
    factoryRecordProgressAction,
    INITIAL,
  );

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="orderId" value={orderId} />
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-navy">
            {isAr ? `الكمية المنفذة (الحد: ${targetQuantity})` : `Produced Qty (max ${targetQuantity})`}
          </label>
          <input
            name="producedQuantity"
            type="number"
            min={0}
            max={targetQuantity}
            defaultValue={currentProduced}
            required
            className={INPUT_CLS}
          />
        </div>
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-navy">
            {isAr ? "موعد الإنجاز المتوقع" : "Expected Completion"}
          </label>
          <input
            name="expectedCompletionDate"
            type="date"
            defaultValue={defaultExpectedEnd}
            className={INPUT_CLS}
          />
        </div>
        <div className="space-y-1">
          <label className="block text-[11px] font-semibold text-navy">
            {isAr ? "صورة / تقرير تقدم العمل" : "Progress Photo / Report"}
          </label>
          <input
            name="photo"
            type="file"
            accept="image/png,image/jpeg,image/webp,application/pdf"
            className={INPUT_CLS}
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <input
          name="notes"
          placeholder={isAr ? "ملاحظات التقدم اليومي" : "Daily progress notes"}
          className={INPUT_CLS}
        />
        <input
          name="delayReason"
          placeholder={isAr ? "الإبلاغ عن تأخير (إن وجد)" : "Delay reason (optional)"}
          className={INPUT_CLS}
        />
        <input
          name="issueDescription"
          placeholder={isAr ? "مشكلة تحتاج إجراء (إن وجدت)" : "Issue requiring action"}
          className={INPUT_CLS}
        />
      </div>

      <label className="inline-flex items-center gap-2 text-xs font-medium text-navy">
        <input type="checkbox" name="isPublic" defaultChecked />
        <span>
          {isAr
            ? "نشر هذا التحديث والصورة للعميل في «متابعة أوردراتي»"
            : "Publish update and photo to customer tracking view"}
        </span>
      </label>

      {state.error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
          {state.error}
        </p>
      ) : null}
      {state.ok && state.success ? (
        <p className="rounded-lg border border-lime bg-lime/20 px-3 py-2 text-xs font-semibold text-navy">
          {state.success}
        </p>
      ) : null}

      <Button type="submit" variant="primary" size="sm" disabled={pending} className="min-h-[42px]">
        <Upload className="h-4 w-4" aria-hidden="true" />
        <span>{pending ? (isAr ? "جاري التسجيل..." : "Saving...") : (isAr ? "تسجيل تحديث المصنع" : "Record Factory Update")}</span>
      </Button>
    </form>
  );
}
