import Link from "next/link";
import { Building2, Factory, MapPin } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { getDictionary } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";
import { FACTORY_AVAILABILITY_OPTIONS } from "@/lib/trade-production";

export const dynamic = "force-dynamic";

export default async function PublicFactoriesNetworkPage() {
  const { locale, t } = await getDictionary();
  const isAr = locale === "ar";

  // Strictly NO private phone/email/address/financial terms exposed publicly!
  const factories = await prisma.factory.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      city: true,
      specialties: true,
      productTypes: true,
      monthlyCapacity: true,
      minOrderQty: true,
      avgLeadDays: true,
      availabilityStatus: true,
    },
  });

  return (
    <PageShell locale={locale} t={t}>
      <section className="bg-navy text-mist">
        <div className="mx-auto max-w-6xl space-y-4 px-4 py-12 sm:px-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-lime/40 bg-lime/10 px-3 py-1 text-xs font-bold text-lime">
            <Factory className="h-3.5 w-3.5" aria-hidden="true" />
            {isAr ? "شبكة التصنيع المعتمدة" : "MANUFACTURING NETWORK"}
          </div>
          <h1 className="text-2xl font-bold sm:text-3xl">
            {isAr ? "شبكة المصانع والورش" : "Factories & Workshops Network"}
          </h1>
          <p className="max-w-2xl text-sm text-mist/80">
            {isAr
              ? "استعرض قدرات وتخصصات المصانع والورش المتاحة ضمن شبكة MADAR. يتم التنسيق والإسناد رسمياً عبر فريق العمليات."
              : "Explore manufacturing capabilities and specializations within MADAR's vetted network."}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl space-y-8 px-4 py-12 sm:px-6">
        {factories.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-navy/20 bg-white p-12 text-center text-sm text-muted-foreground">
            {isAr ? "جاري تحديث دليل المصانع والورش." : "Factory directory is being updated."}
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {factories.map((f) => {
              const avail =
                FACTORY_AVAILABILITY_OPTIONS.find((o) => o.value === f.availabilityStatus)?.[locale] ??
                f.availabilityStatus;
              return (
                <article key={f.id} className="flex flex-col justify-between gap-4 rounded-2xl border border-navy/10 bg-white p-5 text-xs">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy text-lime">
                        <Building2 className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="rounded-full bg-lime/40 px-2.5 py-0.5 font-bold text-navy">
                        {avail}
                      </span>
                    </div>
                    <h2 className="text-base font-bold text-navy">{f.name}</h2>
                    <p className="inline-flex items-center gap-1 text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {f.city}
                    </p>
                    {f.specialties ? (
                      <p className="text-navy/85"><strong>{isAr ? "التخصصات: " : "Specialties: "}</strong>{f.specialties}</p>
                    ) : null}
                    <dl className="grid grid-cols-2 gap-2 rounded-xl bg-mist/60 p-3">
                      <div><dt className="text-muted-foreground">{isAr ? "طاقة شهرية" : "Capacity/mo"}</dt><dd className="font-bold text-navy" dir="ltr">{f.monthlyCapacity ?? "—"}</dd></div>
                      <div><dt className="text-muted-foreground">MOQ</dt><dd className="font-bold text-navy" dir="ltr">{f.minOrderQty ?? "—"}</dd></div>
                    </dl>
                  </div>
                  <Link href="/request-manufacturing">
                    <Button variant="primary" size="sm" className="w-full">
                      {isAr ? "اطلب تصنيع عبر الشبكة" : "Request Manufacturing"}
                    </Button>
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </PageShell>
  );
}
