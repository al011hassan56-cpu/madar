"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  FileText,
  HelpCircle,
  Loader2,
  Rocket,
  Save,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { computeAiFinancialBreakdown } from "@/lib/ai-financial";
import type { Locale } from "@/lib/i18n/config";
import { formatMoneyEgp } from "@/lib/money";
import { cn } from "@/lib/utils";
import {
  generateOrderFromAiDraftAction,
  updateAiDraftAction,
  type AiActionState,
} from "@/server/actions/ai-orders";
import type {
  ExtractedOrderPayload,
  FieldConfidence,
} from "@/server/services/ai-order-engine";

const INITIAL: AiActionState = { ok: false };

type FieldMeta = {
  key: keyof ExtractedOrderPayload;
  labelAr: string;
  labelEn: string;
  required?: boolean;
  type?: "text" | "number" | "date" | "textarea";
};

const PRODUCT_FIELDS: FieldMeta[] = [
  { key: "titleAr", labelAr: "اسم المنتج (عربي)", labelEn: "Product Name (AR)", required: true },
  { key: "titleEn", labelAr: "اسم المنتج (إنجليزي)", labelEn: "Product Name (EN)" },
  { key: "productType", labelAr: "نوع المنتج", labelEn: "Product Type" },
  { key: "productCategory", labelAr: "التصنيف / الفئة", labelEn: "Category" },
  { key: "fabricType", labelAr: "نوع القماش / الخامة", labelEn: "Fabric / Material" },
  { key: "fabricComposition", labelAr: "تركيب القماش", labelEn: "Fabric Composition" },
  { key: "fabricWeightGsm", labelAr: "وزن القماش (GSM)", labelEn: "Fabric Weight (GSM)", type: "number" },
  { key: "productColors", labelAr: "الألوان", labelEn: "Colors" },
  { key: "availableSizes", labelAr: "المقاسات المتاحة", labelEn: "Available Sizes" },
  { key: "sizeDistribution", labelAr: "توزيع المقاسات", labelEn: "Size Distribution" },
  { key: "targetQuantity", labelAr: "عدد القطع المستهدف", labelEn: "Target Quantity", required: true, type: "number" },
  { key: "minimumQuantity", labelAr: "الحد الأدنى للمشاركة", labelEn: "Min Participation Qty", type: "number" },
  { key: "requiredAccessories", labelAr: "الإكسسوارات المطلوبة", labelEn: "Required Accessories" },
  { key: "descriptionAr", labelAr: "وصف المنتج (عربي)", labelEn: "Description (AR)", type: "textarea" },
  { key: "descriptionEn", labelAr: "وصف المنتج (إنجليزي)", labelEn: "Description (EN)", type: "textarea" },
  { key: "manufacturingSpecs", labelAr: "تفاصيل التصنيع والمواصفات الفنية", labelEn: "Manufacturing Specs", type: "textarea" },
];

const FINANCIAL_FIELDS: FieldMeta[] = [
  { key: "unitManufacturingCost", labelAr: "تكلفة التصنيع للقطعة (EGP)", labelEn: "Unit Mfg Cost (EGP)" },
  { key: "unitPrice", labelAr: "سعر البيع للقطعة (EGP)", labelEn: "Unit Selling Price (EGP)", required: true },
  { key: "estimatedExpenses", labelAr: "مصروفات إضافية تقديرية (EGP)", labelEn: "Estimated Extra Expenses (EGP)" },
  { key: "participationValue", labelAr: "قيمة المشاركة المطلوبة (إن وجدت)", labelEn: "Participation Value (if any)" },
  { key: "executionDays", labelAr: "مدة التنفيذ (أيام)", labelEn: "Execution Days", type: "number" },
];

const EXECUTION_FIELDS: FieldMeta[] = [
  { key: "factoryName", labelAr: "المصنع أو الورشة المسؤولة", labelEn: "Assigned Factory", required: true },
  { key: "city", labelAr: "المدينة / المحافظة", labelEn: "City / Governorate", required: true },
  { key: "suppliers", labelAr: "الموردون", labelEn: "Suppliers" },
  { key: "customerName", labelAr: "اسم العميل / البراند", labelEn: "Customer / Brand" },
  { key: "customerContact", labelAr: "تواصل العميل", labelEn: "Customer Contact" },
  { key: "materialsStatus", labelAr: "حالة توفر الخامات", labelEn: "Materials Availability" },
  { key: "startDate", labelAr: "موعد بدء التصنيع", labelEn: "Start Date", type: "date" },
  { key: "expectedEndDate", labelAr: "موعد التسليم المتوقع", labelEn: "Expected Delivery", type: "date" },
  { key: "finalDeliveryDate", labelAr: "موعد التسليم النهائي", labelEn: "Final Delivery Date", type: "date" },
  { key: "stagesText", labelAr: "مراحل التنفيذ المقترحة", labelEn: "Suggested Stages", type: "textarea" },
  { key: "qualityRequirements", labelAr: "متطلبات الجودة", labelEn: "Quality Requirements", type: "textarea" },
  { key: "additionalNotes", labelAr: "ملاحظات إضافية", labelEn: "Additional Notes", type: "textarea" },
];

function StatusChip({
  status,
  locale,
}: {
  status: FieldConfidence;
  locale: Locale;
}) {
  const isAr = locale === "ar";
  if (status === "confirmed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-lime/40 px-2 py-0.5 text-[10px] font-bold text-navy">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        {isAr ? "مؤكد" : "Confirmed"}
      </span>
    );
  }
  if (status === "review") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
        {isAr ? "يحتاج مراجعة" : "Review"}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-navy/10 px-2 py-0.5 text-[10px] font-medium text-navy/70">
      <HelpCircle className="h-3 w-3" aria-hidden="true" />
      {isAr ? "غير موجود" : "Missing"}
    </span>
  );
}

export function AiReviewWorkbench({
  draftId,
  engineMode,
  initialPayload,
  warnings,
  files,
  generatedOrderId,
  canPublish,
  locale,
}: {
  draftId: string;
  engineMode: string;
  initialPayload: ExtractedOrderPayload;
  warnings: string[];
  files: { id: string; fileName: string; mimeType: string; sizeBytes: number }[];
  generatedOrderId: string | null;
  canPublish: boolean;
  locale: Locale;
}) {
  const isAr = locale === "ar";
  const isLocked = Boolean(generatedOrderId);

  const [values, setValues] = useState<Record<keyof ExtractedOrderPayload, string>>(() => {
    const map = {} as Record<keyof ExtractedOrderPayload, string>;
    for (const k of Object.keys(initialPayload) as (keyof ExtractedOrderPayload)[]) {
      map[k] = initialPayload[k].value ?? "";
    }
    return map;
  });

  const [saveState, saveAction, saving] = useActionState(updateAiDraftAction, INITIAL);
  const [genState, genAction, generating] = useActionState(
    generateOrderFromAiDraftAction,
    INITIAL,
  );
  const [publishMode, setPublishMode] = useState<"DRAFT" | "PUBLISH">("DRAFT");

  const qtyInt = parseInt(values.targetQuantity || "0", 10);
  const fin = computeAiFinancialBreakdown({
    targetQuantity: Number.isInteger(qtyInt) && qtyInt > 0 ? qtyInt : 0,
    unitPrice: values.unitPrice || "0.00",
    unitManufacturingCost: values.unitManufacturingCost || "0.00",
    estimatedExpenses: values.estimatedExpenses || "0.00",
  });

  const allMeta = [...PRODUCT_FIELDS, ...FINANCIAL_FIELDS, ...EXECUTION_FIELDS];
  const confirmedCount = allMeta.filter((m) => initialPayload[m.key].status === "confirmed").length;
  const reviewCount = allMeta.filter((m) => initialPayload[m.key].status === "review").length;
  const missingCount = allMeta.filter((m) => initialPayload[m.key].status === "missing").length;

  const renderField = (meta: FieldMeta) => {
    const status = initialPayload[meta.key].status;
    return (
      <div
        key={meta.key}
        className={cn(
          "space-y-1.5 rounded-xl border p-3",
          meta.type === "textarea" && "sm:col-span-2",
          status === "confirmed"
            ? "border-lime/70 bg-lime/5"
            : status === "review"
              ? "border-amber-200 bg-amber-50/40"
              : "border-dashed border-navy/15 bg-mist/30",
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <label
            htmlFor={`ai-field-${meta.key}`}
            className="text-xs font-semibold text-navy"
          >
            {isAr ? meta.labelAr : meta.labelEn}
            {meta.required ? <span className="ms-0.5 text-red-600">*</span> : null}
          </label>
          <StatusChip status={status} locale={locale} />
        </div>
        {meta.type === "textarea" ? (
          <textarea
            id={`ai-field-${meta.key}`}
            name={meta.key}
            rows={2}
            disabled={isLocked}
            value={values[meta.key]}
            onChange={(e) =>
              setValues((prev) => ({ ...prev, [meta.key]: e.target.value }))
            }
            className="w-full rounded-lg border border-navy/20 bg-white px-3 py-2 text-xs text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime disabled:opacity-60"
          />
        ) : (
          <input
            id={`ai-field-${meta.key}`}
            name={meta.key}
            type={meta.type ?? "text"}
            disabled={isLocked}
            value={values[meta.key]}
            onChange={(e) =>
              setValues((prev) => ({ ...prev, [meta.key]: e.target.value }))
            }
            className="min-h-[40px] w-full rounded-lg border border-navy/20 bg-white px-3 py-1.5 text-xs text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime disabled:opacity-60"
          />
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Status Summary Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-navy p-5 text-mist">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime text-navy">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-bold">
              {isAr ? "المراجعة الذكية قبل إنشاء الأوردر" : "Smart Review Before Generation"}
            </h2>
            <p className="text-xs text-mist/75">
              {isAr ? "المحرك:" : "Engine:"}{" "}
              <span className="font-mono text-lime">{engineMode}</span>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-bold">
          <span className="rounded-full bg-lime px-3 py-1 text-navy">
            {isAr ? `مؤكد: ${confirmedCount}` : `Confirmed: ${confirmedCount}`}
          </span>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-900">
            {isAr ? `مراجعة: ${reviewCount}` : `Review: ${reviewCount}`}
          </span>
          <span className="rounded-full bg-mist/20 px-3 py-1 text-mist">
            {isAr ? `غير موجود: ${missingCount}` : `Missing: ${missingCount}`}
          </span>
        </div>
      </div>

      {generatedOrderId ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-lime bg-lime/20 p-4 text-sm font-semibold text-navy">
          <span>
            {isAr
              ? "تم اعتماد هذه المسودة وإنشاء الأوردر الفعلي داخل MADAR."
              : "This draft has already been converted into a live MADAR order."}
          </span>
          <Link href={`/admin/orders/${generatedOrderId}`}>
            <Button variant="primary" size="sm">
              {isAr ? "فتح صفحة الأوردر" : "Open Order"}
            </Button>
          </Link>
        </div>
      ) : null}

      {warnings.length > 0 ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 space-y-1">
          {warnings.map((w) => (
            <p key={w} className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{w}</span>
            </p>
          ))}
        </div>
      ) : null}

      {/* Original Files Gallery */}
      {files.length > 0 ? (
        <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-3">
          <h3 className="text-sm font-bold text-navy">
            {isAr ? "الملفات الأصلية المرفقة (تُنسخ تلقائياً للأوردر عند الإنشاء)" : "Original Source Files"}
          </h3>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {files.map((f) => (
              <a
                key={f.id}
                href={`/api/admin/ai/files/${f.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col overflow-hidden rounded-xl border border-navy/10 bg-mist/30 hover:border-navy/30"
              >
                {f.mimeType.startsWith("image/") ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={`/api/admin/ai/files/${f.id}`}
                    alt={f.fileName}
                    className="h-28 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-28 items-center justify-center bg-mist">
                    <FileText className="h-8 w-8 text-navy/60" aria-hidden="true" />
                  </div>
                )}
                <div className="p-2.5 text-[11px]">
                  <p className="truncate font-bold text-navy">{f.fileName}</p>
                  <p className="text-muted-foreground" dir="ltr">
                    {Math.max(1, Math.round(f.sizeBytes / 1024))} KB
                  </p>
                </div>
              </a>
            ))}
          </div>
        </section>
      ) : null}

      {/* Live AI Financial Calculator */}
      <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-bold text-navy">
            <Calculator className="h-4 w-4" aria-hidden="true" />
            {isAr ? "الحاسبة المالية الذكية (AI Financial Calculator)" : "AI Financial Calculator"}
          </h3>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-semibold text-amber-900">
            {isAr
              ? "الربح المتوقع تقدير حسابي وليس ربحاً محققاً"
              : "Expected profit is an estimate, not realized profit"}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <div className="rounded-xl bg-mist/60 p-3.5">
            <p className="text-muted-foreground">{isAr ? "إجمالي تكلفة الإنتاج" : "Total Production Cost"}</p>
            <p className="mt-1 text-base font-bold text-navy" dir="ltr">
              {formatMoneyEgp(fin.totalProductionCost, locale)}
            </p>
            <p className="mt-1 font-mono text-[10px] text-muted-foreground" dir="ltr">
              (unitCost × qty) + expenses
            </p>
          </div>
          <div className="rounded-xl bg-mist/60 p-3.5">
            <p className="text-muted-foreground">{isAr ? "إجمالي قيمة البيع" : "Total Sales Value"}</p>
            <p className="mt-1 text-base font-bold text-navy" dir="ltr">
              {formatMoneyEgp(fin.totalSalesValue, locale)}
            </p>
            <p className="mt-1 font-mono text-[10px] text-muted-foreground" dir="ltr">
              unitPrice × qty
            </p>
          </div>
          <div className="rounded-xl bg-lime/25 p-3.5">
            <p className="text-navy/80">{isAr ? "إجمالي الربح المتوقع" : "Expected Total Profit"}</p>
            <p className="mt-1 text-base font-bold text-navy" dir="ltr">
              {formatMoneyEgp(fin.expectedTotalProfit, locale)}
            </p>
            <p className="mt-1 font-mono text-[10px] text-navy/70" dir="ltr">
              sales − totalCost
            </p>
          </div>
          <div className="rounded-xl bg-mist/60 p-3.5">
            <p className="text-muted-foreground">{isAr ? "تكلفة / ربح القطعة" : "Unit Cost / Profit"}</p>
            <p className="mt-1 text-sm font-bold text-navy" dir="ltr">
              {formatMoneyEgp(fin.unitTotalCost, locale)} / {formatMoneyEgp(fin.unitProfit, locale)}
            </p>
            <p className="mt-1 font-mono text-[10px] text-muted-foreground" dir="ltr">
              Cost%: {fin.marginOnCostPct ?? "—"}% | Sales%: {fin.marginOnSalesPct ?? "—"}%
            </p>
          </div>
        </div>
      </section>

      {/* Editable Form */}
      <form action={genAction} className="space-y-6">
        <input type="hidden" name="draftId" value={draftId} />

        <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-3">
          <h3 className="text-sm font-bold text-navy">
            {isAr ? "أولاً: بيانات المنتج" : "1. Product Details"}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {PRODUCT_FIELDS.map(renderField)}
          </div>
        </section>

        <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-3">
          <h3 className="text-sm font-bold text-navy">
            {isAr ? "ثانياً: البيانات المالية" : "2. Financial Details"}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {FINANCIAL_FIELDS.map(renderField)}
          </div>
        </section>

        <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-3">
          <h3 className="text-sm font-bold text-navy">
            {isAr ? "ثالثاً: بيانات التنفيذ" : "3. Execution Details"}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {EXECUTION_FIELDS.map(renderField)}
          </div>
        </section>

        {!isLocked ? (
          <section className="rounded-2xl border border-navy/15 bg-white p-5 space-y-4">
            <h3 className="text-sm font-bold text-navy">
              {isAr ? "إعدادات إنشاء الأوردر (Generate Order)" : "Generate Order Options"}
            </h3>

            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <label className="flex items-center gap-2.5 rounded-xl border border-navy/10 bg-mist/40 px-3.5 py-3 font-medium text-navy">
                <input type="checkbox" name="useTwelveStages" defaultChecked />
                <span>
                  {isAr
                    ? "إنشاء 12 مرحلة تصنيع قياسية تلقائياً"
                    : "Auto-create 12 standard manufacturing stages"}
                </span>
              </label>
              <div className="space-y-1">
                <label htmlFor="orderCloseDate" className="block font-semibold text-navy">
                  {isAr ? "موعد إغلاق المشاركة (اختياري)" : "Participation Close Date (optional)"}
                </label>
                <input
                  id="orderCloseDate"
                  name="orderCloseDate"
                  type="date"
                  className="h-10 w-full rounded-lg border border-navy/20 bg-white px-3 text-xs text-navy"
                />
              </div>
            </div>

            {(saveState.error || genState.error) ? (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                {genState.error ?? saveState.error}
              </p>
            ) : null}
            {saveState.success ? (
              <p className="rounded-xl border border-lime bg-lime/20 px-3.5 py-2.5 text-xs font-semibold text-navy">
                {saveState.success}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <Button
                type="submit"
                formAction={saveAction}
                variant="outline"
                size="md"
                disabled={saving || generating}
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{isAr ? "حفظ تعديلات المراجعة" : "Save Review Edits"}</span>
              </Button>

              <Button
                type="submit"
                name="publishMode"
                value="DRAFT"
                variant="primary"
                size="md"
                disabled={saving || generating}
                onClick={() => setPublishMode("DRAFT")}
              >
                {generating && publishMode === "DRAFT" ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{isAr ? "Generate Order (حفظ كمسودة)" : "Generate as Draft"}</span>
              </Button>

              {canPublish ? (
                <Button
                  type="submit"
                  name="publishMode"
                  value="PUBLISH"
                  variant="accent"
                  size="md"
                  className="font-bold"
                  disabled={saving || generating}
                  onClick={() => setPublishMode("PUBLISH")}
                >
                  {generating && publishMode === "PUBLISH" ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Rocket className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{isAr ? "Generate Order ونشر الأوردر" : "Generate & Publish"}</span>
                </Button>
              ) : null}
            </div>
          </section>
        ) : null}
      </form>
    </div>
  );
}
