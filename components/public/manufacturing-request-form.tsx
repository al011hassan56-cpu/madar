"use client";

import { useActionState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CUSTOMER_TYPE_LABELS } from "@/lib/admin-labels";
import type { Locale } from "@/lib/i18n/config";
import {
  submitPublicManufacturingRequestAction,
  type PublicRequestState,
} from "@/server/actions/public-request";

const INIT: PublicRequestState = { ok: false };

export function ManufacturingRequestForm({
  locale,
  defaultName,
  defaultEmail,
}: {
  locale: Locale;
  defaultName?: string;
  defaultEmail?: string;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(
    submitPublicManufacturingRequestAction,
    INIT,
  );

  if (state.ok && state.requestCode) {
    return (
      <div className="space-y-4 rounded-2xl border border-lime bg-lime/15 p-6 text-center sm:p-8">
        <CheckCircle2 className="mx-auto h-10 w-10 text-navy" aria-hidden="true" />
        <h2 className="text-xl font-bold text-navy">
          {isAr ? "تم استلام طلب التصنيع بنجاح" : "Manufacturing Request Received"}
        </h2>
        <p className="text-sm text-navy/85">
          {isAr
            ? "تم حفظ طلبك في نظام MADAR Trade وسيقوم فريقنا بمراجعته والتواصل معك."
            : "Your request has been saved to MADAR Trade and assigned for review."}
        </p>
        <p className="inline-block rounded-xl bg-navy px-5 py-2.5 font-mono text-lg font-bold text-lime" dir="ltr">
          {state.requestCode}
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href="/orders">
            <Button variant="primary" size="md">
              {isAr ? "استكشف الأوردرات المتاحة" : "Explore Available Orders"}
            </Button>
          </Link>
          <Link href="/">
            <Button variant="outline" size="md">
              {isAr ? "العودة للرئيسية" : "Back Home"}
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-5 rounded-2xl border border-navy/10 bg-white p-5 shadow-xs sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="mr-name" className="block text-sm font-semibold text-navy">
            {isAr ? "الاسم أو اسم البراند *" : "Name / Brand *"}
          </label>
          <input id="mr-name" name="customerName" required defaultValue={defaultName} className="min-h-[46px] w-full rounded-xl border border-navy/20 bg-white px-3.5 text-base text-navy sm:text-sm" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="mr-phone" className="block text-sm font-semibold text-navy">
            {isAr ? "رقم الهاتف / واتساب *" : "Phone / WhatsApp *"}
          </label>
          <input id="mr-phone" name="customerPhone" type="tel" inputMode="tel" dir="ltr" required className="min-h-[46px] w-full rounded-xl border border-navy/20 bg-white px-3.5 text-base text-navy sm:text-sm" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="mr-email" className="block text-sm font-semibold text-navy">
            {isAr ? "البريد الإلكتروني" : "Email"}
          </label>
          <input id="mr-email" name="customerEmail" type="email" inputMode="email" dir="ltr" defaultValue={defaultEmail} className="min-h-[46px] w-full rounded-xl border border-navy/20 bg-white px-3.5 text-base text-navy sm:text-sm" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="mr-type" className="block text-sm font-semibold text-navy">
            {isAr ? "نوع النشاط" : "Business Type"}
          </label>
          <select id="mr-type" name="customerType" defaultValue="LOCAL_BRAND" className="min-h-[46px] w-full rounded-xl border border-navy/20 bg-white px-3.5 text-sm text-navy">
            {(Object.keys(CUSTOMER_TYPE_LABELS) as (keyof typeof CUSTOMER_TYPE_LABELS)[]).map((k) => (
              <option key={k} value={k}>{CUSTOMER_TYPE_LABELS[k][locale]}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="mr-product" className="block text-sm font-semibold text-navy">
            {isAr ? "اسم المنتج أو الموديل *" : "Product Name *"}
          </label>
          <input id="mr-product" name="productName" required className="min-h-[46px] w-full rounded-xl border border-navy/20 bg-white px-3.5 text-base text-navy sm:text-sm" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="mr-qty" className="block text-sm font-semibold text-navy">
            {isAr ? "الكمية المطلوبة (بداية من 10 قطع) *" : "Quantity (min 10 pcs) *"}
          </label>
          <input id="mr-qty" name="quantity" type="number" inputMode="numeric" min={10} required className="min-h-[46px] w-full rounded-xl border border-navy/20 bg-white px-3.5 text-base text-navy sm:text-sm" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="mr-fabric" className="block text-sm font-semibold text-navy">
            {isAr ? "نوع الخامة / القماش" : "Fabric Type"}
          </label>
          <input id="mr-fabric" name="fabricType" className="min-h-[46px] w-full rounded-xl border border-navy/20 bg-white px-3.5 text-base text-navy sm:text-sm" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="mr-colors" className="block text-sm font-semibold text-navy">
            {isAr ? "الألوان" : "Colors"}
          </label>
          <input id="mr-colors" name="colors" className="min-h-[46px] w-full rounded-xl border border-navy/20 bg-white px-3.5 text-base text-navy sm:text-sm" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="mr-sizes" className="block text-sm font-semibold text-navy">
            {isAr ? "المقاسات" : "Sizes"}
          </label>
          <input id="mr-sizes" name="sizes" className="min-h-[46px] w-full rounded-xl border border-navy/20 bg-white px-3.5 text-base text-navy sm:text-sm" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="mr-price" className="block text-sm font-semibold text-navy">
            {isAr ? "السعر المستهدف للقطعة (EGP)" : "Target Unit Price (EGP)"}
          </label>
          <input id="mr-price" name="targetPrice" inputMode="decimal" className="min-h-[46px] w-full rounded-xl border border-navy/20 bg-white px-3.5 text-base text-navy sm:text-sm" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="mr-city" className="block text-sm font-semibold text-navy">
            {isAr ? "مكان التسليم (المدينة/المحافظة) *" : "Delivery Location *"}
          </label>
          <input id="mr-city" name="deliveryLocation" required className="min-h-[46px] w-full rounded-xl border border-navy/20 bg-white px-3.5 text-base text-navy sm:text-sm" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="mr-date" className="block text-sm font-semibold text-navy">
            {isAr ? "موعد التسليم المطلوب" : "Requested Delivery Date"}
          </label>
          <input id="mr-date" name="requestedDeliveryDate" type="date" className="min-h-[46px] w-full rounded-xl border border-navy/20 bg-white px-3.5 text-sm text-navy" />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="mr-specs" className="block text-sm font-semibold text-navy">
            {isAr ? "المواصفات الفنية وأي ملاحظات إضافية" : "Technical Specs & Notes"}
          </label>
          <textarea id="mr-specs" name="technicalSpecs" rows={4} className="w-full rounded-xl border border-navy/20 bg-white px-3.5 py-2.5 text-base text-navy sm:text-sm" />
        </div>
      </div>

      {state.error ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
          {state.error}
        </p>
      ) : null}

      <Button type="submit" variant="accent" size="lg" disabled={pending} className="min-h-[48px] w-full font-bold sm:w-auto">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
        <span>{isAr ? "إرسال طلب التصنيع" : "Submit Manufacturing Request"}</span>
      </Button>
    </form>
  );
}
