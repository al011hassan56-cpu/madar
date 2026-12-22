"use client";

import { useActionState } from "react";
import { Printer, Save, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DELIVERY_STATUS_LABELS,
  DOCUMENT_CATEGORY_LABELS,
  EXPENSE_CATEGORY_LABELS,
  ORDER_STATUS_LABELS,
  QUALITY_STATUS_LABELS,
} from "@/lib/admin-labels";
import type { Locale } from "@/lib/i18n/config";
import { ASSIGNABLE_ROLES, getRoleLabel } from "@/lib/permissions";
import {
  changeOrderStatusAction,
  createUserAdminAction,
  recordDeliveryAction,
  recordExpenseAction,
  recordProductionUpdateAction,
  recordQualityInspectionAction,
  uploadOrderDocumentAction,
} from "@/server/actions/enterprise";
import type { FormActionState } from "@/server/actions/orders";

const INITIAL: FormActionState = { ok: false };
const INPUT_CLS =
  "w-full rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime";

function Feedback({ state }: { state: FormActionState }) {
  if (state.error) {
    return (
      <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
        {state.error}
      </p>
    );
  }
  if (state.ok && state.success) {
    return (
      <p className="rounded-lg border border-lime bg-lime/20 px-3 py-2 text-xs font-semibold text-navy">
        {state.success}
      </p>
    );
  }
  return null;
}

export function PrintReportButton({ label }: { label: string }) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="print:hidden"
      onClick={() => window.print()}
    >
      <Printer className="h-4 w-4" aria-hidden="true" />
      <span>{label}</span>
    </Button>
  );
}

export function OrderStatusTransitionForm({
  orderId,
  currentStatus,
  locale,
}: {
  orderId: string;
  currentStatus: string;
  locale: Locale;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(changeOrderStatusAction, INITIAL);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="orderId" value={orderId} />
      <div className="flex flex-wrap gap-2">
        <select name="status" defaultValue={currentStatus} className={`${INPUT_CLS} max-w-xs`}>
          {Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v[locale]}
            </option>
          ))}
        </select>
        <input
          name="note"
          placeholder={isAr ? "سبب / ملاحظة التغيير (اختياري)" : "Transition note (optional)"}
          className={`${INPUT_CLS} min-w-[200px] flex-1`}
        />
        <Button type="submit" variant="accent" size="sm" disabled={pending}>
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>{isAr ? "تحديث الحالة" : "Update Status"}</span>
        </Button>
      </div>
      <Feedback state={state} />
    </form>
  );
}

export function ProductionUpdateForm({
  orderId,
  currentProduced,
  locale,
}: {
  orderId: string;
  currentProduced: number;
  locale: Locale;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(recordProductionUpdateAction, INITIAL);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="orderId" value={orderId} />
      <div className="grid gap-3 sm:grid-cols-3">
        <input
          name="producedQuantity"
          type="number"
          min={0}
          defaultValue={currentProduced}
          required
          aria-label={isAr ? "الكمية المنتجة" : "Produced Qty"}
          placeholder={isAr ? "الكمية المنتجة" : "Produced Qty"}
          className={INPUT_CLS}
        />
        <input
          name="actualCompletionDate"
          type="date"
          aria-label={isAr ? "تاريخ الانتهاء الفعلي" : "Actual Completion"}
          className={INPUT_CLS}
        />
        <input
          name="photo"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className={INPUT_CLS}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <input
          name="notes"
          placeholder={isAr ? "ملاحظات التقدم" : "Progress notes"}
          className={INPUT_CLS}
        />
        <input
          name="delayReason"
          placeholder={isAr ? "سبب التأخير (إن وجد)" : "Delay reason (if any)"}
          className={INPUT_CLS}
        />
      </div>
      <Feedback state={state} />
      <Button type="submit" variant="primary" size="sm" disabled={pending}>
        {isAr ? "تسجيل تحديث الإنتاج" : "Record Production Update"}
      </Button>
    </form>
  );
}

export function QualityInspectionForm({
  orderId,
  defaultInspector,
  locale,
}: {
  orderId: string;
  defaultInspector: string;
  locale: Locale;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(recordQualityInspectionAction, INITIAL);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="orderId" value={orderId} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input name="inspectionDate" type="date" required className={INPUT_CLS} />
        <input name="inspectedQuantity" type="number" min={1} required placeholder={isAr ? "المفحوصة" : "Inspected Qty"} className={INPUT_CLS} />
        <input name="acceptedQuantity" type="number" min={0} required placeholder={isAr ? "المقبولة" : "Accepted Qty"} className={INPUT_CLS} />
        <input name="rejectedQuantity" type="number" min={0} required placeholder={isAr ? "المرفوضة" : "Rejected Qty"} className={INPUT_CLS} />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <select name="status" defaultValue="PENDING" className={INPUT_CLS}>
          {Object.entries(QUALITY_STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v[locale]}</option>
          ))}
        </select>
        <input name="inspectorName" defaultValue={defaultInspector} required placeholder={isAr ? "اسم المفتش" : "Inspector Name"} className={INPUT_CLS} />
        <input name="attachment" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" className={INPUT_CLS} />
      </div>
      <input name="defectNotes" placeholder={isAr ? "ملاحظات العيوب أو الجودة" : "Defect / inspection notes"} className={INPUT_CLS} />
      <Feedback state={state} />
      <Button type="submit" variant="primary" size="sm" disabled={pending}>
        {isAr ? "حفظ تقرير الجودة" : "Save QC Report"}
      </Button>
    </form>
  );
}

export function DeliveryForm({
  orderId,
  locale,
}: {
  orderId: string;
  locale: Locale;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(recordDeliveryAction, INITIAL);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="orderId" value={orderId} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input name="deliveryDate" type="date" required className={INPUT_CLS} />
        <input name="deliveredQuantity" type="number" min={1} required placeholder={isAr ? "الكمية المسلّمة" : "Delivered Qty"} className={INPUT_CLS} />
        <input name="location" required placeholder={isAr ? "موقع التسليم" : "Delivery Location"} className={INPUT_CLS} />
        <input name="receiverName" required placeholder={isAr ? "اسم المستلم" : "Receiver Name"} className={INPUT_CLS} />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <select name="status" defaultValue="SCHEDULED" className={INPUT_CLS}>
          {Object.entries(DELIVERY_STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v[locale]}</option>
          ))}
        </select>
        <input name="notes" placeholder={isAr ? "ملاحظات التسليم" : "Delivery notes"} className={INPUT_CLS} />
        <input name="proof" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" className={INPUT_CLS} />
      </div>
      <Feedback state={state} />
      <Button type="submit" variant="primary" size="sm" disabled={pending}>
        {isAr ? "تسجيل التسليم" : "Record Delivery"}
      </Button>
    </form>
  );
}

export function ExpenseForm({
  orderId,
  locale,
}: {
  orderId?: string;
  locale: Locale;
  orders?: { id: string; code: string }[];
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(recordExpenseAction, INITIAL);

  return (
    <form action={action} className="space-y-3">
      {orderId ? (
        <input type="hidden" name="orderId" value={orderId} />
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <select name="category" defaultValue="RAW_MATERIALS" className={INPUT_CLS}>
          {Object.entries(EXPENSE_CATEGORY_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v[locale]}</option>
          ))}
        </select>
        <input name="amount" type="text" inputMode="decimal" required placeholder={isAr ? "المبلغ (EGP)" : "Amount (EGP)"} className={INPUT_CLS} dir="ltr" />
        <input name="expenseDate" type="date" required className={INPUT_CLS} />
        <input name="reference" placeholder={isAr ? "رقم المرجع / الفاتورة" : "Ref / Invoice"} className={INPUT_CLS} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <input name="description" required placeholder={isAr ? "وصف المصروف" : "Description"} className={INPUT_CLS} />
        <input name="document" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" className={INPUT_CLS} />
      </div>
      <Feedback state={state} />
      <Button type="submit" variant="primary" size="sm" disabled={pending}>
        {isAr ? "تسجيل مصروف داخلي" : "Record Internal Expense"}
      </Button>
    </form>
  );
}

export function DocumentUploadForm({
  orderId,
  locale,
}: {
  orderId: string;
  locale: Locale;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(uploadOrderDocumentAction, INITIAL);

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="orderId" value={orderId} />
      <select name="category" defaultValue="OTHER" className={`${INPUT_CLS} max-w-[200px]`}>
        {Object.entries(DOCUMENT_CATEGORY_LABELS).map(([k, v]) => (
          <option key={k} value={k}>{v[locale]}</option>
        ))}
      </select>
      <input name="file" type="file" required accept="application/pdf,image/png,image/jpeg,image/webp" className={`${INPUT_CLS} max-w-xs`} />
      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        <Upload className="h-4 w-4" aria-hidden="true" />
        <span>{isAr ? "رفع مرفق" : "Upload"}</span>
      </Button>
      <Feedback state={state} />
    </form>
  );
}

export function CreateUserAdminForm({ locale }: { locale: Locale }) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createUserAdminAction, INITIAL);

  return (
    <form action={action} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <input name="name" required placeholder={isAr ? "الاسم الكامل" : "Full Name"} className={INPUT_CLS} />
        <input name="username" placeholder={isAr ? "اسم المستخدم (اختياري)" : "Username (optional)"} className={INPUT_CLS} dir="ltr" />
        <input name="email" type="email" required placeholder={isAr ? "البريد الإلكتروني" : "Email"} className={INPUT_CLS} dir="ltr" />
        <input name="phone" placeholder={isAr ? "الهاتف" : "Phone"} className={INPUT_CLS} dir="ltr" />
        <input name="password" type="password" minLength={8} required placeholder={isAr ? "كلمة المرور (8+)" : "Password (8+)"} className={INPUT_CLS} />
        <select name="role" defaultValue="VIEWER" className={INPUT_CLS}>
          {ASSIGNABLE_ROLES.map((r) => (
            <option key={r} value={r}>{getRoleLabel(r, locale)}</option>
          ))}
        </select>
      </div>
      <Feedback state={state} />
      <Button type="submit" variant="primary" size="sm" disabled={pending}>
        {isAr ? "إضافة مستخدم" : "Add User"}
      </Button>
    </form>
  );
}
