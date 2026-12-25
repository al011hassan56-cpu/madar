"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QAAS_RESULT_LABELS, QAAS_SERVICE_LABELS } from "@/lib/ecosystem-labels";
import type { Locale } from "@/lib/i18n/config";
import {
  createCollectiveRequestAction,
  createStandardizedProductAction,
  proposeCollectiveBatchAction,
  type EcoActionState,
} from "@/server/actions/ecosystem-products-collective";
import {
  addWholesaleCommitmentAction,
  bookCapacitySlotAction,
  createCapacitySlotAction,
  createInspectorAction,
  createProductionResourceAction,
  createQaasRequestAction,
  createWholesaleOpportunityAction,
  submitQaasReportAction,
} from "@/server/actions/ecosystem-capacity-qaas-wholesale";

const INIT: EcoActionState = { ok: false };

function StatusMsg({ state }: { state: EcoActionState }) {
  if (state.error) return <p className="text-xs font-medium text-red-700">{state.error}</p>;
  if (state.success) return <p className="text-xs font-semibold text-emerald-800">{state.success}</p>;
  return null;
}

export function CreateProductForm({
  categories,
  locale,
}: {
  categories: { id: string; nameAr: string; nameEn: string }[];
  locale: Locale;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createStandardizedProductAction, INIT);
  return (
    <form action={action} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 text-xs">
      <input name="code" required placeholder={isAr ? "كود المنتج (مثال PRD-HD-01)" : "Code"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <select name="categoryId" required className="h-9 rounded-lg border border-navy/20 bg-white px-3">
        <option value="">{isAr ? "الفئة *" : "Category *"}</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>{isAr ? c.nameAr : c.nameEn}</option>
        ))}
      </select>
      <input name="nameAr" required placeholder={isAr ? "الاسم بالعربية *" : "Name (AR) *"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="nameEn" required placeholder={isAr ? "الاسم بالإنجليزية *" : "Name (EN) *"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="fabricType" placeholder={isAr ? "نوع القماش" : "Fabric Type"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="fabricWeightGsm" type="number" placeholder="GSM" className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="minOrderQty" type="number" defaultValue={50} min={1} placeholder={isAr ? "الحد الأدنى MOQ" : "MOQ"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="estimatedLeadDays" type="number" placeholder={isAr ? "مدة التنفيذ (أيام)" : "Lead Days"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="fabricConsumptionPerUnit" placeholder={isAr ? "استهلاك قماش/قطعة (م/كجم)" : "Fabric/Unit"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="fabricUnitPrice" placeholder={isAr ? "سعر وحدة القماش (EGP)" : "Fabric Price"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="cuttingCostPerUnit" placeholder={isAr ? "تكلفة القص/قطعة" : "Cutting/Unit"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="sewingCostPerUnit" placeholder={isAr ? "تكلفة الخياطة/قطعة" : "Sewing/Unit"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="finishingCostPerUnit" placeholder={isAr ? "التشطيب/قطعة" : "Finishing/Unit"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="packagingCostPerUnit" placeholder={isAr ? "التغليف/قطعة" : "Packaging/Unit"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="wasteAllowancePct" type="number" step="0.5" min={0} max={50} placeholder={isAr ? "نسبة الهالك %" : "Waste %"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="changeNote" placeholder={isAr ? "ملاحظة الإصدار v1" : "Version note"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center justify-between gap-2">
        <StatusMsg state={state} />
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          <span>{isAr ? "حفظ المنتج القياسي (v1)" : "Save Product (v1)"}</span>
        </Button>
      </div>
    </form>
  );
}

export function CollectiveRequestForm({
  customers,
  products,
  locale,
}: {
  customers: { id: string; name: string }[];
  products: { id: string; nameAr: string; nameEn: string; fabricType: string | null }[];
  locale: Locale;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createCollectiveRequestAction, INIT);
  return (
    <form action={action} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 text-xs">
      <select name="customerId" className="h-9 rounded-lg border border-navy/20 bg-white px-3">
        <option value="">{isAr ? "العميل (اختياري)" : "Customer"}</option>
        {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <select name="productId" className="h-9 rounded-lg border border-navy/20 bg-white px-3">
        <option value="">{isAr ? "من مكتبة المنتجات (اختياري)" : "From Library"}</option>
        {products.map((p) => <option key={p.id} value={p.id}>{isAr ? p.nameAr : p.nameEn}</option>)}
      </select>
      <input name="productCategory" required placeholder={isAr ? "فئة المنتج (مثال Hoodies) *" : "Category *"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="productModel" required placeholder={isAr ? "الموديل *" : "Model *"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="quantity" type="number" min={1} required placeholder={isAr ? "الكمية *" : "Quantity *"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="fabricType" placeholder={isAr ? "نوع القماش" : "Fabric"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="fabricWeightGsm" type="number" placeholder="GSM" className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="colors" placeholder={isAr ? "الألوان" : "Colors"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="sizes" placeholder={isAr ? "المقاسات" : "Sizes"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="targetUnitCost" placeholder={isAr ? "التكلفة المستهدفة للقطعة" : "Target Unit Cost"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="requiredDeliveryDate" type="date" aria-label={isAr ? "تاريخ التسليم" : "Delivery Date"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <div className="flex items-center gap-3 px-1">
        <label className="inline-flex items-center gap-1.5 text-navy">
          <input type="checkbox" name="acceptsCollective" defaultChecked />
          <span>{isAr ? "يقبل التجميع" : "Collective"}</span>
        </label>
        <label className="inline-flex items-center gap-1.5 text-navy">
          <input type="checkbox" name="allowsSubstitutions" />
          <span>{isAr ? "بدائل معتمدة" : "Substitutions"}</span>
        </label>
      </div>
      <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center justify-between gap-2">
        <StatusMsg state={state} />
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          <span>{isAr ? "تسجيل طلب إنتاج تعاوني" : "Submit Request"}</span>
        </Button>
      </div>
    </form>
  );
}

export function ProposeBatchForm({
  requests,
  locale,
}: {
  requests: { id: string; code: string; productCategory: string; productModel: string; quantity: number }[];
  locale: Locale;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(proposeCollectiveBatchAction, INIT);
  return (
    <form action={action} className="space-y-3 text-xs">
      <div className="grid gap-2.5 sm:grid-cols-3">
        <input name="name" required placeholder={isAr ? "اسم الدفعة المقترحة *" : "Batch Name *"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
        <input name="minViableQty" type="number" defaultValue={300} min={1} placeholder={isAr ? "الحد الأدنى MOQ" : "Min Qty"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
        <input name="maxCapacityQty" type="number" defaultValue={2000} min={1} placeholder={isAr ? "أقصى طاقة" : "Max Qty"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      </div>
      <div className="flex flex-wrap gap-2">
        {requests.map((r) => (
          <label key={r.id} className="inline-flex items-center gap-1.5 rounded-lg border border-navy/15 bg-mist/40 px-2.5 py-1.5 text-navy">
            <input type="checkbox" name="requestIds" value={r.id} />
            <span className="font-mono font-bold" dir="ltr">{r.code}</span>
            <span>{r.productModel} ({r.quantity})</span>
          </label>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StatusMsg state={state} />
        <Button type="submit" variant="accent" size="sm" className="font-bold" disabled={pending}>
          {isAr ? "فحص التوافق واقتراح الدفعة" : "Check Compatibility & Propose"}
        </Button>
      </div>
    </form>
  );
}

export function ResourceForm({ factories, locale }: { factories: { id: string; name: string }[]; locale: Locale }) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createProductionResourceAction, INIT);
  return (
    <form action={action} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5 text-xs">
      <select name="factoryId" required className="h-9 rounded-lg border border-navy/20 bg-white px-3">
        <option value="">{isAr ? "المصنع *" : "Factory *"}</option>
        {factories.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
      </select>
      <input name="name" required placeholder={isAr ? "اسم الخط (مثال Sewing Line A)" : "Line Name"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <select name="department" className="h-9 rounded-lg border border-navy/20 bg-white px-3">
        <option value="CUTTING">{isAr ? "قسم القص" : "Cutting"}</option>
        <option value="SEWING">{isAr ? "خط خياطة" : "Sewing"}</option>
        <option value="FINISHING">{isAr ? "تشطيب" : "Finishing"}</option>
        <option value="PACKAGING">{isAr ? "تغليف" : "Packaging"}</option>
      </select>
      <input name="dailyCapacity" type="number" min={1} required placeholder={isAr ? "الطاقة اليومية *" : "Daily Qty *"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <Button type="submit" variant="primary" size="sm" disabled={pending}>
        {isAr ? "إضافة خط" : "Add Line"}
      </Button>
      <div className="sm:col-span-2 lg:col-span-5"><StatusMsg state={state} /></div>
    </form>
  );
}

export function SlotForm({ resources, locale }: { resources: { id: string; name: string; factoryName: string }[]; locale: Locale }) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createCapacitySlotAction, INIT);
  return (
    <form action={action} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-6 text-xs">
      <select name="resourceId" required className="h-9 rounded-lg border border-navy/20 bg-white px-3 lg:col-span-2">
        <option value="">{isAr ? "اختر خط الإنتاج *" : "Resource *"}</option>
        {resources.map((r) => <option key={r.id} value={r.id}>{r.factoryName} — {r.name}</option>)}
      </select>
      <input name="startDate" type="date" required className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="endDate" type="date" required className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="totalCapacity" type="number" min={1} required placeholder={isAr ? "السعة المتاحة *" : "Capacity *"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <select name="slotType" className="h-9 rounded-lg border border-navy/20 bg-white px-3">
        <option value="AVAILABLE">{isAr ? "متاح" : "Available"}</option>
        <option value="BLOCKED">{isAr ? "محجوب" : "Blocked"}</option>
        <option value="MAINTENANCE">{isAr ? "صيانة" : "Maintenance"}</option>
      </select>
      <div className="sm:col-span-2 lg:col-span-6 flex flex-wrap items-center justify-between gap-2">
        <StatusMsg state={state} />
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {isAr ? "نشر فترة طاقة" : "Publish Slot"}
        </Button>
      </div>
    </form>
  );
}

export function BookSlotForm({ slotId, maxAvail, locale }: { slotId: string; maxAvail: number; locale: Locale }) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(bookCapacitySlotAction, INIT);
  return (
    <form action={action} className="flex flex-wrap items-center gap-2 pt-2 text-xs">
      <input type="hidden" name="slotId" value={slotId} />
      <input name="quantity" type="number" min={1} max={Math.max(1, maxAvail)} required placeholder={isAr ? "كمية" : "Qty"} className="h-8 w-24 rounded-lg border border-navy/20 bg-white px-2" />
      <input name="productCategory" placeholder={isAr ? "الفئة" : "Category"} className="h-8 w-32 rounded-lg border border-navy/20 bg-white px-2" />
      <Button type="submit" variant="accent" size="sm" disabled={pending || maxAvail <= 0} className="font-bold">
        {isAr ? "حجز مؤقت" : "Reserve"}
      </Button>
      <StatusMsg state={state} />
    </form>
  );
}

export function InspectorForm({ locale }: { locale: Locale }) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createInspectorAction, INIT);
  return (
    <form action={action} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 text-xs">
      <input name="name" required placeholder={isAr ? "اسم المفتش *" : "Name *"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="specializations" required placeholder={isAr ? "التخصص *" : "Specializations *"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="geographicCoverage" required placeholder={isAr ? "التغطية الجغرافية *" : "Coverage *"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <div className="flex items-center justify-between gap-2">
        <label className="inline-flex items-center gap-1.5 text-navy">
          <input type="checkbox" name="isVerified" defaultChecked />
          <span>{isAr ? "معتمد" : "Verified"}</span>
        </label>
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {isAr ? "إضافة" : "Add"}
        </Button>
      </div>
      <div className="sm:col-span-2 lg:col-span-4"><StatusMsg state={state} /></div>
    </form>
  );
}

export function QaasRequestForm({ locale }: { locale: Locale }) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createQaasRequestAction, INIT);
  return (
    <form action={action} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 text-xs">
      <select name="serviceType" className="h-9 rounded-lg border border-navy/20 bg-white px-3">
        {(Object.keys(QAAS_SERVICE_LABELS) as (keyof typeof QAAS_SERVICE_LABELS)[]).map((k) => (
          <option key={k} value={k}>{QAAS_SERVICE_LABELS[k][locale]}</option>
        ))}
      </select>
      <input name="productCategory" required placeholder={isAr ? "فئة المنتج *" : "Category *"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="factoryOrSupplier" required placeholder={isAr ? "المصنع أو المورد *" : "Factory/Supplier *"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="inspectionLocation" required placeholder={isAr ? "مكان الفحص *" : "Location *"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="quantity" type="number" min={1} required placeholder={isAr ? "الكمية *" : "Quantity *"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="requestedDate" type="date" required className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="externalOrderRef" placeholder={isAr ? "مرجع أوردر خارجي (اختياري)" : "External Order Ref"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <Button type="submit" variant="accent" size="sm" className="font-bold" disabled={pending}>
        {isAr ? "تقديم طلب الفحص" : "Request Inspection"}
      </Button>
      <div className="sm:col-span-2 lg:col-span-4"><StatusMsg state={state} /></div>
    </form>
  );
}

export function QaasReportForm({ requestId, defaultQty, locale }: { requestId: string; defaultQty: number; locale: Locale }) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(submitQaasReportAction, INIT);
  return (
    <form action={action} className="grid gap-2 border-t border-navy/10 pt-3 sm:grid-cols-2 lg:grid-cols-5 text-xs">
      <input type="hidden" name="requestId" value={requestId} />
      <input name="inspectedQuantity" type="number" defaultValue={defaultQty} min={1} required placeholder={isAr ? "المفحوص" : "Inspected"} className="h-8 rounded-lg border border-navy/20 bg-white px-2" />
      <input name="sampleSize" type="number" defaultValue={Math.min(defaultQty, 50)} min={1} required placeholder={isAr ? "العينة" : "Sample"} className="h-8 rounded-lg border border-navy/20 bg-white px-2" />
      <input name="defectsFound" type="number" defaultValue={0} min={0} placeholder={isAr ? "العيوب" : "Defects"} className="h-8 rounded-lg border border-navy/20 bg-white px-2" />
      <select name="result" className="h-8 rounded-lg border border-navy/20 bg-white px-2">
        {(Object.keys(QAAS_RESULT_LABELS) as (keyof typeof QAAS_RESULT_LABELS)[]).map((k) => (
          <option key={k} value={k}>{QAAS_RESULT_LABELS[k][locale]}</option>
        ))}
      </select>
      <input name="findingsSummary" required placeholder={isAr ? "ملخص النتائج *" : "Findings *"} className="h-8 rounded-lg border border-navy/20 bg-white px-2 sm:col-span-2 lg:col-span-4" />
      <Button type="submit" variant="primary" size="sm" disabled={pending}>
        {isAr ? "اعتماد التقرير" : "Submit Report"}
      </Button>
      <div className="sm:col-span-2 lg:col-span-5"><StatusMsg state={state} /></div>
    </form>
  );
}

export function WholesaleOppForm({ locale }: { locale: Locale }) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createWholesaleOpportunityAction, INIT);
  return (
    <form action={action} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 text-xs">
      <input name="title" required placeholder={isAr ? "عنوان فرصة الجملة *" : "Title *"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="productCategory" required placeholder={isAr ? "فئة المنتج *" : "Category *"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="minViableQty" type="number" min={1} required placeholder={isAr ? "الحد الأدنى للتصنيع *" : "Min Qty *"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="expectedDeliveryWindow" placeholder={isAr ? "نافذة التسليم (مثال 21 يوم)" : "Delivery Window"} className="h-9 rounded-lg border border-navy/20 bg-white px-3" />
      <input name="specSummary" placeholder={isAr ? "ملخص المواصفات" : "Spec Summary"} className="h-9 rounded-lg border border-navy/20 bg-white px-3 sm:col-span-2 lg:col-span-3" />
      <Button type="submit" variant="primary" size="sm" disabled={pending}>
        {isAr ? "نشر فرصة الجملة" : "Create Opportunity"}
      </Button>
      <div className="sm:col-span-2 lg:col-span-4"><StatusMsg state={state} /></div>
    </form>
  );
}

export function WholesaleCommitmentForm({
  opportunityId,
  customers,
  locale,
}: {
  opportunityId: string;
  customers: { id: string; name: string }[];
  locale: Locale;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(addWholesaleCommitmentAction, INIT);
  return (
    <form action={action} className="grid gap-2 border-t border-navy/10 pt-3 sm:grid-cols-2 lg:grid-cols-5 text-xs">
      <input type="hidden" name="opportunityId" value={opportunityId} />
      <select name="customerId" required className="h-8 rounded-lg border border-navy/20 bg-white px-2">
        <option value="">{isAr ? "اختر المشتري *" : "Buyer *"}</option>
        {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <input name="quantity" type="number" min={1} required placeholder={isAr ? "الكمية *" : "Qty *"} className="h-8 rounded-lg border border-navy/20 bg-white px-2" />
      <input name="agreedUnitPrice" required placeholder={isAr ? "سعر الوحدة بالعقد *" : "Unit Price *"} className="h-8 rounded-lg border border-navy/20 bg-white px-2" />
      <input name="deliveryLocation" required placeholder={isAr ? "مكان التسليم *" : "Location *"} className="h-8 rounded-lg border border-navy/20 bg-white px-2" />
      <Button type="submit" variant="accent" size="sm" className="font-bold" disabled={pending}>
        {isAr ? "تسجيل التزام وعقد" : "Add Commitment"}
      </Button>
      <div className="sm:col-span-2 lg:col-span-5"><StatusMsg state={state} /></div>
    </form>
  );
}
