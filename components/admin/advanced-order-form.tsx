"use client";

import { useActionState, useEffect, useState } from "react";
import { Calculator, ImagePlus, Plus, Trash2 } from "lucide-react";
import { TerminologyInlineTray } from "@/components/admin/terminology-inline-tray";
import { Button } from "@/components/ui/button";
import { CUSTOMER_TYPE_LABELS } from "@/lib/admin-labels";
import type { Locale } from "@/lib/i18n/config";
import { createAdvancedOrderAction } from "@/server/actions/enterprise";
import type { FormActionState } from "@/server/actions/orders";

const INITIAL_STATE: FormActionState = { ok: false };

function parseSafeMinor(value: string): bigint {
  const cleaned = value.trim();
  const match = /^(0|[1-9]\d{0,15})(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!match) return BigInt(0);
  const whole = match[1] ?? "0";
  const frac = (match[2] ?? "").padEnd(2, "0");
  return BigInt(whole) * BigInt(100) + BigInt(frac);
}

function formatMinorEgp(minor: bigint, locale: Locale): string {
  const neg = minor < BigInt(0);
  const abs = neg ? -minor : minor;
  const whole = (abs / BigInt(100))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const frac = (abs % BigInt(100)).toString().padStart(2, "0");
  const num = `${neg ? "-" : ""}${whole}.${frac}`;
  return locale === "ar" ? `${num} ج.م` : `EGP ${num}`;
}

export function AdvancedOrderForm({
  suggestedCode,
  managers,
  locale,
  isCeo = false,
}: {
  suggestedCode: string;
  managers: { id: string; name: string }[];
  locale: Locale;
  isCeo?: boolean;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(
    createAdvancedOrderAction,
    INITIAL_STATE,
  );
  const [qtyStr, setQtyStr] = useState("100");
  const [sellStr, setSellStr] = useState("0.00");
  const [costStr, setCostStr] = useState("0.00");
  const [expStr, setExpStr] = useState("0.00");
  const [descAr, setDescAr] = useState("");
  const [descEn, setDescEn] = useState("");
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const qtyInt = Math.max(0, parseInt(qtyStr, 10) || 0);
  const totalSales = parseSafeMinor(sellStr) * BigInt(qtyInt);
  const totalCost =
    parseSafeMinor(costStr) * BigInt(qtyInt) + parseSafeMinor(expStr);
  const grossMargin = totalSales - totalCost;

  const inputCls =
    "w-full rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime";
  const labelCls = "block text-xs font-semibold text-navy";

  return (
    <form action={action} className="space-y-8">
      {/* A. Basic Information */}
      <section className="rounded-xl border border-navy/10 bg-white p-6 space-y-4">
        <h2 className="text-base font-bold text-navy">
          {isAr ? "أ. البيانات الأساسية" : "A. Basic Information"}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <label htmlFor="adv-code" className={labelCls}>
              {isAr ? "كود الأوردر (تلقائي وفريد)" : "Order Code (Auto / Unique)"}
            </label>
            <input
              id="adv-code"
              name="code"
              defaultValue={suggestedCode}
              className={`${inputCls} font-mono`}
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-title-ar" className={labelCls}>
              {isAr ? "اسم المنتج بالعربية *" : "Product Name (AR) *"}
            </label>
            <input id="adv-title-ar" name="titleAr" required className={inputCls} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-title-en" className={labelCls}>
              {isAr ? "اسم المنتج بالإنجليزية *" : "Product Name (EN) *"}
            </label>
            <input id="adv-title-en" name="titleEn" required className={inputCls} dir="ltr" />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-cust" className={labelCls}>
              {isAr ? "اسم العميل / البراند" : "Customer / Brand Name"}
            </label>
            <input id="adv-cust" name="customerName" className={inputCls} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-cust-type" className={labelCls}>
              {isAr ? "نوع العميل" : "Customer Type"}
            </label>
            <select id="adv-cust-type" name="customerType" defaultValue="LOCAL_BRAND" className={inputCls}>
              {Object.entries(CUSTOMER_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v[locale]}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-cust-contact" className={labelCls}>
              {isAr ? "بيانات تواصل العميل" : "Customer Contact Info"}
            </label>
            <input id="adv-cust-contact" name="customerContact" className={inputCls} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-factory" className={labelCls}>
              {isAr ? "اسم المصنع *" : "Factory Name *"}
            </label>
            <input id="adv-factory" name="factoryName" required className={inputCls} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-city" className={labelCls}>
              {isAr ? "مدينة المصنع *" : "Factory City *"}
            </label>
            <input id="adv-city" name="city" required className={inputCls} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-fac-contact" className={labelCls}>
              {isAr ? "تواصل المصنع" : "Factory Contact Info"}
            </label>
            <input id="adv-fac-contact" name="factoryContact" className={inputCls} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-suppliers" className={labelCls}>
              {isAr ? "الموردون (Suppliers)" : "Suppliers"}
            </label>
            <input id="adv-suppliers" name="suppliers" placeholder={isAr ? "مورّدو الخامات والإكسسوارات" : "Material & accessory suppliers"} className={inputCls} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-category" className={labelCls}>
              {isAr ? "فئة المنتج" : "Product Category"}
            </label>
            <input id="adv-category" name="productCategory" placeholder={isAr ? "تيشيرت / هودي / بنطلون" : "Hoodie / T-Shirt"} className={inputCls} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-type" className={labelCls}>
              {isAr ? "نوع المنتج" : "Product Type"}
            </label>
            <input id="adv-type" name="productType" className={inputCls} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-pm" className={labelCls}>
              {isAr ? "مدير الإنتاج المسؤول" : "Production Manager"}
            </label>
            <select id="adv-pm" name="productionManagerId" defaultValue="" className={inputCls}>
              <option value="">{isAr ? "— غير محدد —" : "— Unassigned —"}</option>
              {managers.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="adv-desc-ar" className={labelCls}>
              {isAr ? "الوصف بالعربية *" : "Description (AR) *"}
            </label>
            <textarea
              id="adv-desc-ar"
              name="descriptionAr"
              rows={2}
              required
              value={descAr}
              onChange={(e) => setDescAr(e.target.value)}
              className={inputCls}
            />
            {isCeo ? (
              <TerminologyInlineTray
                text={descAr}
                locale="ar"
                onInsert={(term) =>
                  setDescAr((prev) =>
                    prev.trim().length === 0
                      ? `${term.termAr} (${term.termEn})`
                      : `${prev} ${term.termAr} (${term.termEn})`,
                  )
                }
              />
            ) : null}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-desc-en" className={labelCls}>
              {isAr ? "الوصف بالإنجليزية *" : "Description (EN) *"}
            </label>
            <textarea
              id="adv-desc-en"
              name="descriptionEn"
              rows={2}
              required
              dir="ltr"
              value={descEn}
              onChange={(e) => setDescEn(e.target.value)}
              className={inputCls}
            />
            {isCeo ? (
              <TerminologyInlineTray
                text={descEn}
                locale="en"
                onInsert={(term) =>
                  setDescEn((prev) =>
                    prev.trim().length === 0 ? term.termEn : `${prev} ${term.termEn}`,
                  )
                }
              />
            ) : null}
          </div>
        </div>
      </section>

      {/* B. Product Specifications */}
      <section className="rounded-xl border border-navy/10 bg-white p-6 space-y-4">
        <h2 className="text-base font-bold text-navy">
          {isAr ? "ب. مواصفات المنتج والخامات والمرفقات" : "B. Product Specifications & Attachments"}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <label htmlFor="adv-fabric" className={labelCls}>{isAr ? "نوع القماش" : "Fabric Type"}</label>
            <input id="adv-fabric" name="fabricType" className={inputCls} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-comp" className={labelCls}>{isAr ? "تركيب الخامة" : "Composition"}</label>
            <input id="adv-comp" name="fabricComposition" placeholder="100% Cotton" className={inputCls} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-gsm" className={labelCls}>{isAr ? "الوزن (GSM)" : "Weight (GSM)"}</label>
            <input id="adv-gsm" name="fabricWeightGsm" type="number" min={1} max={5000} className={inputCls} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-fcolor" className={labelCls}>{isAr ? "لون القماش" : "Fabric Color"}</label>
            <input id="adv-fcolor" name="fabricColor" className={inputCls} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-pcolors" className={labelCls}>{isAr ? "ألوان المنتج" : "Product Colors"}</label>
            <input id="adv-pcolors" name="productColors" placeholder="Navy, Mist, Black" className={inputCls} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-sizes" className={labelCls}>{isAr ? "المقاسات المتاحة" : "Available Sizes"}</label>
            <input id="adv-sizes" name="availableSizes" placeholder="S, M, L, XL, XXL" className={inputCls} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <label htmlFor="adv-dist" className={labelCls}>{isAr ? "توزيع المقاسات" : "Size Distribution"}</label>
            <input id="adv-dist" name="sizeDistribution" placeholder="S:15 M:30 L:30 XL:25" className={inputCls} />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label htmlFor="adv-specs" className={labelCls}>{isAr ? "مواصفات التصنيع" : "Manufacturing Specs"}</label>
            <textarea id="adv-specs" name="manufacturingSpecs" rows={2} className={inputCls} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-acc" className={labelCls}>{isAr ? "الإكسسوارات المطلوبة" : "Required Accessories"}</label>
            <textarea id="adv-acc" name="requiredAccessories" rows={2} className={inputCls} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-notes" className={labelCls}>{isAr ? "ملاحظات إضافية" : "Additional Notes"}</label>
            <textarea id="adv-notes" name="additionalNotes" rows={2} className={inputCls} />
          </div>
        </div>

        <div className="grid gap-4 border-t border-navy/10 pt-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label htmlFor="adv-img" className={labelCls}>
              <span className="inline-flex items-center gap-1">
                <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                {isAr ? "صورة الموديل (PNG/JPG/WebP)" : "Model Image"}
              </span>
            </label>
            <input
              id="adv-img"
              name="modelImage"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className={inputCls}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (preview) URL.revokeObjectURL(preview);
                setPreview(file ? URL.createObjectURL(file) : null);
              }}
            />
            {preview ? (
              <div className="mt-2 flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt="Preview" className="h-14 w-14 rounded-lg border object-cover" />
                <button
                  type="button"
                  onClick={() => {
                    if (preview) URL.revokeObjectURL(preview);
                    setPreview(null);
                  }}
                  className="text-xs text-red-700 hover:underline"
                >
                  <Trash2 className="inline h-3 w-3" /> {isAr ? "مسح المعاينة" : "Clear"}
                </button>
              </div>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-design" className={labelCls}>
              {isAr ? "ملف التصميم (PDF/Image)" : "Design File (PDF/Image)"}
            </label>
            <input id="adv-design" name="designFile" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" className={inputCls} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-techpack" className={labelCls}>
              {isAr ? "ملف Tech Pack (PDF/Image)" : "Tech Pack (PDF/Image)"}
            </label>
            <input id="adv-techpack" name="techPack" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" className={inputCls} />
          </div>
        </div>
      </section>

      {/* C. Production & Auto-Calculated Financials */}
      <section className="rounded-xl border border-navy/10 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-navy">
            {isAr ? "ج. بيانات الإنتاج والحساب المالي التلقائي (EGP)" : "C. Production & Auto-Calculated Financials (EGP)"}
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-mist px-3 py-1 text-[11px] font-semibold text-navy">
            <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
            Decimal(18,2)
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-1.5">
            <label htmlFor="adv-qty" className={labelCls}>{isAr ? "الكمية المستهدفة *" : "Target Quantity *"}</label>
            <input id="adv-qty" name="targetQuantity" type="number" min={1} required value={qtyStr} onChange={(e) => setQtyStr(e.target.value)} className={inputCls} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-min-qty" className={labelCls}>{isAr ? "الحد الأدنى للإنتاج" : "Min Quantity"}</label>
            <input id="adv-min-qty" name="minimumQuantity" type="number" min={0} className={inputCls} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-sell" className={labelCls}>{isAr ? "سعر بيع الوحدة (EGP) *" : "Unit Selling Price *"}</label>
            <input id="adv-sell" name="unitPrice" type="text" inputMode="decimal" required value={sellStr} onChange={(e) => setSellStr(e.target.value)} className={inputCls} dir="ltr" />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-cost" className={labelCls}>{isAr ? "تكلفة تصنيع الوحدة" : "Unit Mfg Cost"}</label>
            <input id="adv-cost" name="unitManufacturingCost" type="text" inputMode="decimal" value={costStr} onChange={(e) => setCostStr(e.target.value)} className={inputCls} dir="ltr" />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-exp" className={labelCls}>{isAr ? "مصروفات إضافية تقديرية" : "Est. Addl. Expenses"}</label>
            <input id="adv-exp" name="estimatedExpenses" type="text" inputMode="decimal" value={expStr} onChange={(e) => setExpStr(e.target.value)} className={inputCls} dir="ltr" />
          </div>
        </div>

        <div className="grid gap-3 rounded-xl bg-navy p-4 text-mist sm:grid-cols-3">
          <div>
            <p className="text-[11px] text-mist/70">{isAr ? "إجمالي قيمة البيع" : "Total Selling Value"}</p>
            <p className="mt-1 text-lg font-bold" dir="ltr">{formatMinorEgp(totalSales, locale)}</p>
          </div>
          <div>
            <p className="text-[11px] text-mist/70">{isAr ? "إجمالي التكلفة التقديرية" : "Total Estimated Cost"}</p>
            <p className="mt-1 text-lg font-bold" dir="ltr">{formatMinorEgp(totalCost, locale)}</p>
          </div>
          <div>
            <p className="text-[11px] text-mist/70">{isAr ? "هامش الربح التقديري" : "Estimated Gross Margin"}</p>
            <p className="mt-1 text-lg font-bold text-lime" dir="ltr">{formatMinorEgp(grossMargin, locale)}</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label htmlFor="adv-start" className={labelCls}>{isAr ? "تاريخ بدء الإنتاج" : "Production Start"}</label>
            <input id="adv-start" name="startDate" type="date" className={inputCls} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-end" className={labelCls}>{isAr ? "تاريخ الانتهاء المتوقع" : "Expected Completion"}</label>
            <input id="adv-end" name="expectedEndDate" type="date" className={inputCls} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="adv-deliv" className={labelCls}>{isAr ? "تاريخ التسليم النهائي" : "Final Delivery Date"}</label>
            <input id="adv-deliv" name="finalDeliveryDate" type="date" className={inputCls} />
          </div>
        </div>
      </section>

      {state.error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
          {state.error}
        </p>
      ) : null}
      {state.ok && state.success ? (
        <p className="rounded-lg border border-lime bg-lime/20 px-4 py-3 text-sm font-semibold text-navy">
          {state.success}
        </p>
      ) : null}

      <div className="sticky bottom-16 z-20 rounded-xl border border-navy/10 bg-white/95 p-3 shadow-lg backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
        <Button type="submit" variant="primary" size="lg" className="min-h-[48px] w-full sm:w-auto" disabled={pending}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>
            {pending
              ? isAr
                ? "جاري الحفظ..."
                : "Saving..."
              : isAr
                ? "إنشاء الأوردر وخارطة المراحل"
                : "Create Order & Roadmap"}
          </span>
        </Button>
      </div>
    </form>
  );
}
