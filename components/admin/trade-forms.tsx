"use client";

import { useActionState, useState } from "react";
import { Loader2, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CUSTOMER_TYPE_LABELS } from "@/lib/admin-labels";
import type { Locale } from "@/lib/i18n/config";
import {
  CUSTOMER_STATUS_OPTIONS,
  FACTORY_AVAILABILITY_OPTIONS,
} from "@/lib/trade-production";
import {
  createTradeInquiryAction,
  createTradeQuoteAction,
  saveCustomerAction,
  type TradeActionState,
} from "@/server/actions/trade";
import {
  assignFactoryToOrderAction,
  saveFactoryAction,
  type ProductionActionState,
} from "@/server/actions/production";

const TRADE_INIT: TradeActionState = { ok: false };
const PROD_INIT: ProductionActionState = { ok: false };

function parseMinor(raw: string): bigint {
  const cleaned = raw.trim().replace(/,/g, "");
  const m = /^(0|[1-9]\d{0,15})(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!m) return BigInt(0);
  return BigInt(m[1] ?? "0") * BigInt(100) + BigInt((m[2] ?? "").padEnd(2, "0"));
}

function fmtMinor(minor: bigint): string {
  const whole = (minor / BigInt(100))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const frac = (minor % BigInt(100)).toString().padStart(2, "0");
  return `${whole}.${frac} ج.م`;
}

export function CustomerForm({ locale }: { locale: Locale }) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(saveCustomerAction, TRADE_INIT);

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
      <input name="name" required placeholder={isAr ? "اسم العميل أو الشركة *" : "Customer / Company *"} className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy" />
      <select name="type" defaultValue="LOCAL_BRAND" className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy">
        {(Object.keys(CUSTOMER_TYPE_LABELS) as (keyof typeof CUSTOMER_TYPE_LABELS)[]).map((k) => (
          <option key={k} value={k}>{CUSTOMER_TYPE_LABELS[k][locale]}</option>
        ))}
      </select>
      <select name="status" defaultValue="ACTIVE" className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy">
        {CUSTOMER_STATUS_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{isAr ? o.ar : o.en}</option>
        ))}
      </select>
      <input name="contactName" placeholder={isAr ? "اسم جهة التواصل" : "Contact Name"} className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy" />
      <input name="contactPhone" type="tel" dir="ltr" placeholder={isAr ? "رقم الهاتف" : "Phone"} className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy" />
      <input name="contactEmail" type="email" dir="ltr" placeholder={isAr ? "البريد الإلكتروني" : "Email"} className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy" />
      <input name="city" placeholder={isAr ? "المدينة / المحافظة" : "City"} className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy" />
      <input name="salesNotes" placeholder={isAr ? "ملاحظات المبيعات" : "Sales Notes"} className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy sm:col-span-2" />
      <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          {state.error ? <p className="font-medium text-red-700">{state.error}</p> : null}
          {state.success ? <p className="font-semibold text-emerald-800">{state.success}</p> : null}
        </div>
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          <span>{isAr ? "حفظ العميل" : "Save Customer"}</span>
        </Button>
      </div>
    </form>
  );
}

export function TradeInquiryForm({
  customers,
  locale,
}: {
  customers: { id: string; name: string }[];
  locale: Locale;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createTradeInquiryAction, TRADE_INIT);

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
      <select name="customerId" required className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy">
        <option value="">{isAr ? "اختر العميل *" : "Select Customer *"}</option>
        {customers.map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </select>
      <input name="productName" required placeholder={isAr ? "اسم المنتج *" : "Product Name *"} className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy" />
      <input name="quantity" type="number" min={1} required placeholder={isAr ? "الكمية المطلوبة *" : "Required Qty *"} className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy" />
      <input name="fabricType" placeholder={isAr ? "نوع الخامة" : "Fabric Type"} className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy" />
      <input name="colors" placeholder={isAr ? "الألوان" : "Colors"} className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy" />
      <input name="sizes" placeholder={isAr ? "المقاسات" : "Sizes"} className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy" />
      <input name="targetPrice" placeholder={isAr ? "السعر المستهدف للقطعة (EGP)" : "Target Price"} className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy" />
      <input name="deliveryLocation" required placeholder={isAr ? "مكان التسليم *" : "Delivery Location *"} className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy" />
      <input name="requestedDeliveryDate" type="date" aria-label={isAr ? "موعد التسليم المطلوب" : "Requested Delivery Date"} className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy" />
      <input name="packagingNotes" placeholder={isAr ? "متطلبات التغليف" : "Packaging Requirements"} className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy" />
      <textarea name="technicalSpecs" rows={2} placeholder={isAr ? "المواصفات الفنية وتفاصيل الطلب" : "Technical Specs"} className="rounded-lg border border-navy/20 bg-white px-3 py-2 text-navy sm:col-span-2" />
      <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          {state.error ? <p className="font-medium text-red-700">{state.error}</p> : null}
          {state.success ? <p className="font-semibold text-emerald-800">{state.success}</p> : null}
        </div>
        <Button type="submit" variant="accent" size="sm" className="font-bold" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          <span>{isAr ? "تسجيل طلب التصنيع" : "Create Inquiry"}</span>
        </Button>
      </div>
    </form>
  );
}

export function TradeQuoteCalculatorForm({
  inquiryId,
  quantity,
  locale,
}: {
  inquiryId: string;
  quantity: number;
  locale: Locale;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createTradeQuoteAction, TRADE_INIT);
  const [materials, setMaterials] = useState("0");
  const [mfg, setMfg] = useState("0");
  const [finishing, setFinishing] = useState("0");
  const [packaging, setPackaging] = useState("0");
  const [shipping, setShipping] = useState("0");
  const [ops, setOps] = useState("0");
  const [marginPct, setMarginPct] = useState("20");

  const totalCostMinor =
    parseMinor(materials) +
    parseMinor(mfg) +
    parseMinor(finishing) +
    parseMinor(packaging) +
    parseMinor(shipping) +
    parseMinor(ops);
  const pct = Number(marginPct);
  const marginBps = BigInt(Number.isFinite(pct) && pct >= 0 ? Math.round(pct * 100) : 0);
  const profitMinor = (totalCostMinor * marginBps) / BigInt(10000);
  const finalTotalMinor = totalCostMinor + profitMinor;
  const unitMinor = quantity > 0 ? finalTotalMinor / BigInt(quantity) : BigInt(0);

  return (
    <form action={action} className="space-y-3 rounded-xl border border-navy/10 bg-mist/40 p-4 text-xs">
      <input type="hidden" name="inquiryId" value={inquiryId} />
      <p className="font-bold text-navy">
        {isAr ? "إعداد عرض سعر (إجمالي التكلفة للأوردر بالكامل)" : "Create Quotation (total costs per order)"}
      </p>
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1">
          <span className="text-muted-foreground">{isAr ? "تكلفة الخامات" : "Materials"}</span>
          <input name="materialsCost" value={materials} onChange={(e) => setMaterials(e.target.value)} className="h-9 w-full rounded-lg border border-navy/20 bg-white px-2.5" />
        </label>
        <label className="space-y-1">
          <span className="text-muted-foreground">{isAr ? "تكلفة التصنيع" : "Manufacturing"}</span>
          <input name="manufacturingCost" value={mfg} onChange={(e) => setMfg(e.target.value)} className="h-9 w-full rounded-lg border border-navy/20 bg-white px-2.5" />
        </label>
        <label className="space-y-1">
          <span className="text-muted-foreground">{isAr ? "التشطيب والطباعة والتطريز" : "Finishing/Print"}</span>
          <input name="finishingCost" value={finishing} onChange={(e) => setFinishing(e.target.value)} className="h-9 w-full rounded-lg border border-navy/20 bg-white px-2.5" />
        </label>
        <label className="space-y-1">
          <span className="text-muted-foreground">{isAr ? "التعبئة والتغليف" : "Packaging"}</span>
          <input name="packagingCost" value={packaging} onChange={(e) => setPackaging(e.target.value)} className="h-9 w-full rounded-lg border border-navy/20 bg-white px-2.5" />
        </label>
        <label className="space-y-1">
          <span className="text-muted-foreground">{isAr ? "النقل والشحن" : "Shipping"}</span>
          <input name="shippingCost" value={shipping} onChange={(e) => setShipping(e.target.value)} className="h-9 w-full rounded-lg border border-navy/20 bg-white px-2.5" />
        </label>
        <label className="space-y-1">
          <span className="text-muted-foreground">{isAr ? "مصروفات تشغيلية" : "Operational"}</span>
          <input name="operationalCost" value={ops} onChange={(e) => setOps(e.target.value)} className="h-9 w-full rounded-lg border border-navy/20 bg-white px-2.5" />
        </label>
        <label className="space-y-1">
          <span className="text-muted-foreground">{isAr ? "هامش الربح (%)" : "Margin (%)"}</span>
          <input name="profitMarginPct" type="number" step="0.5" min={0} value={marginPct} onChange={(e) => setMarginPct(e.target.value)} className="h-9 w-full rounded-lg border border-navy/20 bg-white px-2.5" />
        </label>
        <label className="space-y-1">
          <span className="text-muted-foreground">{isAr ? "صلاحية العرض" : "Valid Until"}</span>
          <input name="validUntil" type="date" className="h-9 w-full rounded-lg border border-navy/20 bg-white px-2.5" />
        </label>
      </div>
      <div className="grid gap-2 rounded-lg bg-navy p-3 text-mist sm:grid-cols-3">
        <div>
          <p className="text-[10px] text-mist/70">{isAr ? "إجمالي التكلفة" : "Total Cost"}</p>
          <p className="font-bold" dir="ltr">{fmtMinor(totalCostMinor)}</p>
        </div>
        <div>
          <p className="text-[10px] text-mist/70">{isAr ? "سعر البيع للقطعة" : "Final Unit Price"}</p>
          <p className="font-bold text-lime" dir="ltr">{fmtMinor(unitMinor)}</p>
        </div>
        <div>
          <p className="text-[10px] text-mist/70">{isAr ? "إجمالي قيمة الأوردر" : "Total Order Value"}</p>
          <p className="font-bold text-lime" dir="ltr">{fmtMinor(finalTotalMinor)}</p>
        </div>
      </div>
      {state.error ? <p className="font-medium text-red-700">{state.error}</p> : null}
      <Button type="submit" variant="primary" size="sm" disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
        <span>{isAr ? "إصدار عرض السعر" : "Issue Quotation"}</span>
      </Button>
    </form>
  );
}

export function QuotePrintButton({ label }: { label: string }) {
  return (
    <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
      <Printer className="h-4 w-4" aria-hidden="true" />
      <span>{label}</span>
    </Button>
  );
}

export function FactoryProfileForm({ locale }: { locale: Locale }) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(saveFactoryAction, PROD_INIT);

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
      <input name="name" required placeholder={isAr ? "اسم المصنع أو الورشة *" : "Factory Name *"} className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy" />
      <input name="city" required placeholder={isAr ? "المدينة / الموقع *" : "City *"} className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy" />
      <select name="availabilityStatus" defaultValue="AVAILABLE" className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy">
        {FACTORY_AVAILABILITY_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{isAr ? o.ar : o.en}</option>
        ))}
      </select>
      <input name="specialties" placeholder={isAr ? "التخصصات (تريكو، دينيم، شتوي...)" : "Specialties"} className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy" />
      <input name="productTypes" placeholder={isAr ? "أنواع المنتجات" : "Product Types"} className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy" />
      <input name="monthlyCapacity" type="number" min={0} placeholder={isAr ? "الطاقة الإنتاجية الشهرية" : "Monthly Capacity"} className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy" />
      <input name="minOrderQty" type="number" min={0} placeholder={isAr ? "الحد الأدنى للكمية (MOQ)" : "MOQ"} className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy" />
      <input name="avgLeadDays" type="number" min={0} placeholder={isAr ? "متوسط مدة التنفيذ (أيام)" : "Avg Lead Days"} className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy" />
      <input name="contactPhone" type="tel" dir="ltr" placeholder={isAr ? "هاتف التواصل" : "Phone"} className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy" />
      <input name="machinesInfo" placeholder={isAr ? "الماكينات والإمكانيات" : "Machines & Capabilities"} className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-navy sm:col-span-2 lg:col-span-3" />
      <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          {state.error ? <p className="font-medium text-red-700">{state.error}</p> : null}
          {state.success ? <p className="font-semibold text-emerald-800">{state.success}</p> : null}
        </div>
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          <span>{isAr ? "إضافة مصنع / ورشة" : "Add Factory"}</span>
        </Button>
      </div>
    </form>
  );
}

export function AssignFactoryForm({
  orderId,
  defaultQty,
  factories,
  locale,
}: {
  orderId: string;
  defaultQty: number;
  factories: { id: string; name: string; city: string; monthlyCapacity: number | null; avgLeadDays: number | null }[];
  locale: Locale;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(assignFactoryToOrderAction, PROD_INIT);

  return (
    <form action={action} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 text-xs pt-2 border-t border-navy/10">
      <input type="hidden" name="orderId" value={orderId} />
      <select name="factoryId" required className="h-9 rounded-lg border border-navy/20 bg-white px-2.5 text-navy">
        <option value="">{isAr ? "اختر المصنع *" : "Select Factory *"}</option>
        {factories.map((f) => (
          <option key={f.id} value={f.id}>
            {f.name} ({f.city}){f.avgLeadDays ? ` · ${f.avgLeadDays}d` : ""}
          </option>
        ))}
      </select>
      <input name="assignedQuantity" type="number" min={1} defaultValue={defaultQty} required placeholder={isAr ? "الكمية المسندة" : "Qty"} className="h-9 rounded-lg border border-navy/20 bg-white px-2.5 text-navy" />
      <input name="agreedManufacturingCost" placeholder={isAr ? "تكلفة التصنيع المتفق عليها (EGP)" : "Agreed Mfg Cost"} className="h-9 rounded-lg border border-navy/20 bg-white px-2.5 text-navy" />
      <input name="plannedStartDate" type="date" aria-label={isAr ? "بداية التنفيذ" : "Start"} className="h-9 rounded-lg border border-navy/20 bg-white px-2.5 text-navy" />
      <input name="plannedEndDate" type="date" aria-label={isAr ? "نهاية التنفيذ" : "End"} className="h-9 rounded-lg border border-navy/20 bg-white px-2.5 text-navy" />
      <input name="selectionReason" placeholder={isAr ? "سبب اختيار المصنع" : "Selection Reason"} className="h-9 rounded-lg border border-navy/20 bg-white px-2.5 text-navy" />
      <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          {state.error ? <p className="font-medium text-red-700">{state.error}</p> : null}
          {state.success ? <p className="font-semibold text-emerald-800">{state.success}</p> : null}
        </div>
        <Button type="submit" variant="accent" size="sm" className="font-bold" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          <span>{isAr ? "اعتماد إسناد المصنع" : "Confirm Assignment"}</span>
        </Button>
      </div>
    </form>
  );
}
