import { PageShell } from "@/components/layout/page-shell";
import { ManufacturingRequestForm } from "@/components/public/manufacturing-request-form";
import { getCurrentUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export default async function RequestManufacturingPage() {
  const [{ locale, t }, user] = await Promise.all([
    getDictionary(),
    getCurrentUser(),
  ]);
  const isAr = locale === "ar";

  return (
    <PageShell locale={locale} t={t}>
      <section className="bg-navy text-mist">
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
          <p className="text-xs font-bold text-lime">MADAR TRADE</p>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
            {isAr ? "اطلب تصنيع منتجك" : "Request Custom Manufacturing"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mist/80">
            {isAr
              ? "أرسل تفاصيل المنتج والكمية والخامات المطلوبة، وسيقوم فريق MADAR Trade بمراجعة الطلب وإعداد عرض السعر والتنفيذ عبر شبكة المصانع."
              : "Submit product details, quantities, and fabric specs. MADAR Trade will review and issue a structured quotation."}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <ManufacturingRequestForm
          locale={locale}
          defaultName={user?.name}
          defaultEmail={user?.email}
        />
      </section>
    </PageShell>
  );
}
