"use client";

import { useActionState, useState } from "react";
import { ChevronDown, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n/config";
import { updateOrderDetailsAction } from "@/server/actions/enterprise";
import type { FormActionState } from "@/server/actions/orders";

export type EditableOrderData = {
  id: string;
  code: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  factoryName: string;
  suppliers: string;
  city: string;
  productCategory: string;
  productType: string;
  fabricType: string;
  fabricComposition: string;
  fabricWeightGsm: number | null;
  fabricColor: string;
  productColors: string;
  availableSizes: string;
  sizeDistribution: string;
  manufacturingSpecs: string;
  requiredAccessories: string;
  additionalNotes: string;
  targetQuantity: number;
  minimumQuantity: number | null;
  unitPrice: string;
  unitManufacturingCost: string;
  estimatedExpenses: string;
  startDate: string;
  expectedEndDate: string;
  finalDeliveryDate: string;
};

const INITIAL: FormActionState = { ok: false };
const INPUT_CLS =
  "w-full rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime";
const LABEL_CLS = "block text-xs font-semibold text-navy";

export function OrderEditForm({
  order,
  canViewMoney,
  locale,
}: {
  order: EditableOrderData;
  canViewMoney: boolean;
  locale: Locale;
}) {
  const isAr = locale === "ar";
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(
    updateOrderDetailsAction,
    INITIAL,
  );

  return (
    <div className="rounded-xl border border-navy/10 bg-white print:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-6 py-4 text-sm font-bold text-navy hover:bg-mist/40"
      >
        <span>
          {isAr ? "تعديل بيانات ومواصفات الأوردر" : "Edit Order Details & Specifications"}
        </span>
        <ChevronDown
          className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <form action={action} className="space-y-4 border-t border-navy/10 p-6">
          <input type="hidden" name="orderId" value={order.id} />
          <input type="hidden" name="code" value={order.code} />

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1">
              <label className={LABEL_CLS}>{isAr ? "الاسم بالعربية *" : "Title (AR) *"}</label>
              <input name="titleAr" defaultValue={order.titleAr} required className={INPUT_CLS} />
            </div>
            <div className="space-y-1">
              <label className={LABEL_CLS}>{isAr ? "الاسم بالإنجليزية *" : "Title (EN) *"}</label>
              <input name="titleEn" defaultValue={order.titleEn} required dir="ltr" className={INPUT_CLS} />
            </div>
            <div className="space-y-1">
              <label className={LABEL_CLS}>{isAr ? "المصنع *" : "Factory *"}</label>
              <input name="factoryName" defaultValue={order.factoryName} required className={INPUT_CLS} />
            </div>
            <div className="space-y-1">
              <label className={LABEL_CLS}>{isAr ? "المدينة *" : "City *"}</label>
              <input name="city" defaultValue={order.city} required className={INPUT_CLS} />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className={LABEL_CLS}>{isAr ? "الموردون (Suppliers)" : "Suppliers"}</label>
              <input
                name="suppliers"
                defaultValue={order.suppliers}
                placeholder={isAr ? "أسماء موردي الخامات والإكسسوارات" : "Raw material & accessory suppliers"}
                className={INPUT_CLS}
              />
            </div>
            <div className="space-y-1">
              <label className={LABEL_CLS}>{isAr ? "التصنيف" : "Category"}</label>
              <input name="productCategory" defaultValue={order.productCategory} className={INPUT_CLS} />
            </div>
            <div className="space-y-1">
              <label className={LABEL_CLS}>{isAr ? "نوع الملابس" : "Product Type"}</label>
              <input name="productType" defaultValue={order.productType} className={INPUT_CLS} />
            </div>
            <div className="space-y-1">
              <label className={LABEL_CLS}>{isAr ? "الخامة / القماش" : "Fabric"}</label>
              <input name="fabricType" defaultValue={order.fabricType} className={INPUT_CLS} />
            </div>
            <div className="space-y-1">
              <label className={LABEL_CLS}>{isAr ? "التركيب" : "Composition"}</label>
              <input name="fabricComposition" defaultValue={order.fabricComposition} className={INPUT_CLS} />
            </div>
            <div className="space-y-1">
              <label className={LABEL_CLS}>GSM</label>
              <input name="fabricWeightGsm" type="number" defaultValue={order.fabricWeightGsm ?? ""} className={INPUT_CLS} />
            </div>
            <div className="space-y-1">
              <label className={LABEL_CLS}>{isAr ? "الألوان" : "Colors"}</label>
              <input name="productColors" defaultValue={order.productColors} className={INPUT_CLS} />
            </div>
            <div className="space-y-1">
              <label className={LABEL_CLS}>{isAr ? "المقاسات" : "Sizes"}</label>
              <input name="availableSizes" defaultValue={order.availableSizes} className={INPUT_CLS} />
            </div>
            <div className="space-y-1">
              <label className={LABEL_CLS}>{isAr ? "توزيع المقاسات" : "Size Dist."}</label>
              <input name="sizeDistribution" defaultValue={order.sizeDistribution} className={INPUT_CLS} />
            </div>
            <div className="space-y-1">
              <label className={LABEL_CLS}>{isAr ? "الكمية المستهدفة *" : "Target Qty *"}</label>
              <input name="targetQuantity" type="number" min={1} defaultValue={order.targetQuantity} required className={INPUT_CLS} />
            </div>
            <div className="space-y-1">
              <label className={LABEL_CLS}>{isAr ? "الحد الأدنى" : "Min Qty"}</label>
              <input name="minimumQuantity" type="number" min={0} defaultValue={order.minimumQuantity ?? ""} className={INPUT_CLS} />
            </div>
            <div className="space-y-1">
              <label className={LABEL_CLS}>{isAr ? "تاريخ البدء" : "Start Date"}</label>
              <input name="startDate" type="date" defaultValue={order.startDate} className={INPUT_CLS} />
            </div>
            <div className="space-y-1">
              <label className={LABEL_CLS}>{isAr ? "الانتهاء المتوقع" : "Expected End"}</label>
              <input name="expectedEndDate" type="date" defaultValue={order.expectedEndDate} className={INPUT_CLS} />
            </div>
            <div className="space-y-1">
              <label className={LABEL_CLS}>{isAr ? "التسليم النهائي" : "Final Delivery"}</label>
              <input name="finalDeliveryDate" type="date" defaultValue={order.finalDeliveryDate} className={INPUT_CLS} />
            </div>
          </div>

          {canViewMoney ? (
            <div className="grid gap-3 rounded-xl bg-mist/60 p-4 sm:grid-cols-3">
              <div className="space-y-1">
                <label className={LABEL_CLS}>{isAr ? "سعر البيع للوحدة (EGP)" : "Unit Selling Price (EGP)"}</label>
                <input name="unitPrice" defaultValue={order.unitPrice} dir="ltr" required className={INPUT_CLS} />
              </div>
              <div className="space-y-1">
                <label className={LABEL_CLS}>{isAr ? "تكلفة تصنيع الوحدة (EGP)" : "Unit Mfg Cost (EGP)"}</label>
                <input name="unitManufacturingCost" defaultValue={order.unitManufacturingCost} dir="ltr" className={INPUT_CLS} />
              </div>
              <div className="space-y-1">
                <label className={LABEL_CLS}>{isAr ? "مصروفات إضافية تقديرية" : "Est. Expenses"}</label>
                <input name="estimatedExpenses" defaultValue={order.estimatedExpenses} dir="ltr" className={INPUT_CLS} />
              </div>
            </div>
          ) : (
            <input type="hidden" name="unitPrice" value={order.unitPrice} />
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className={LABEL_CLS}>{isAr ? "الوصف بالعربية *" : "Description (AR) *"}</label>
              <textarea name="descriptionAr" rows={2} defaultValue={order.descriptionAr} required className={INPUT_CLS} />
            </div>
            <div className="space-y-1">
              <label className={LABEL_CLS}>{isAr ? "الوصف بالإنجليزية *" : "Description (EN) *"}</label>
              <textarea name="descriptionEn" rows={2} defaultValue={order.descriptionEn} required dir="ltr" className={INPUT_CLS} />
            </div>
            <div className="space-y-1">
              <label className={LABEL_CLS}>{isAr ? "المواصفات الفنية" : "Manufacturing Specs"}</label>
              <textarea name="manufacturingSpecs" rows={2} defaultValue={order.manufacturingSpecs} className={INPUT_CLS} />
            </div>
            <div className="space-y-1">
              <label className={LABEL_CLS}>{isAr ? "الإكسسوارات" : "Accessories"}</label>
              <textarea name="requiredAccessories" rows={2} defaultValue={order.requiredAccessories} className={INPUT_CLS} />
            </div>
          </div>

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

          <Button type="submit" variant="primary" size="sm" disabled={pending}>
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>{pending ? (isAr ? "جاري الحفظ..." : "Saving...") : (isAr ? "حفظ التعديلات" : "Save Changes")}</span>
          </Button>
        </form>
      ) : null}
    </div>
  );
}
