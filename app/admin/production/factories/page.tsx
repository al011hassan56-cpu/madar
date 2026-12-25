import Link from "next/link";
import { ArrowLeft, ArrowRight, Building2 } from "lucide-react";
import { FactoryProfileForm } from "@/components/admin/trade-forms";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";
import { FACTORY_AVAILABILITY_OPTIONS } from "@/lib/trade-production";

export const dynamic = "force-dynamic";

export default async function FactoriesNetworkPage() {
  await requireUser();
  const { locale } = await getDictionary();
  const isAr = locale === "ar";
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const [factories, qcRows] = await prisma.$transaction([
    prisma.factory.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { orders: true, assignments: true } },
      },
    }),
    prisma.qualityInspection.findMany({
      select: {
        inspectedQuantity: true,
        acceptedQuantity: true,
        order: { select: { factoryId: true } },
      },
    }),
  ]);

  const qcByFactoryId = new Map<string, { inspected: number; accepted: number }>();
  for (const q of qcRows) {
    const fId = q.order.factoryId;
    if (!fId) continue;
    const prev = qcByFactoryId.get(fId) ?? { inspected: 0, accepted: 0 };
    prev.inspected += q.inspectedQuantity;
    prev.accepted += q.acceptedQuantity;
    qcByFactoryId.set(fId, prev);
  }

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/production" className="inline-flex items-center gap-1 text-xs font-semibold text-navy hover:underline">
          <BackIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>MADAR Production</span>
        </Link>
        <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold text-navy">
          <Building2 className="h-6 w-6" aria-hidden="true" />
          {isAr ? "شبكة المصانع والورش" : "Factories & Workshops Network"}
        </h1>
      </div>

      <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-3">
        <h2 className="text-sm font-bold text-navy">
          {isAr ? "إضافة مصنع أو ورشة جديدة" : "Register Factory / Workshop"}
        </h2>
        <FactoryProfileForm locale={locale} />
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {factories.length === 0 ? (
          <p className="md:col-span-2 rounded-2xl border border-dashed border-navy/20 bg-white p-10 text-center text-xs text-muted-foreground">
            {isAr ? "لا توجد مصانع مسجلة بعد." : "No factories registered yet."}
          </p>
        ) : (
          factories.map((f) => {
            const qc = qcByFactoryId.get(f.id);
            const qcRate =
              qc && qc.inspected > 0
                ? `${Math.round((qc.accepted * 100) / qc.inspected)}%`
                : isAr ? "غير مقاسة" : "N/A";
            const availLabel =
              FACTORY_AVAILABILITY_OPTIONS.find((o) => o.value === f.availabilityStatus)?.[locale] ??
              f.availabilityStatus;

            return (
              <article key={f.id} className="space-y-3 rounded-2xl border border-navy/10 bg-white p-5 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-navy">{f.name}</h3>
                    <p className="text-muted-foreground">{f.city}{f.contactPhone ? ` · ${f.contactPhone}` : ""}</p>
                  </div>
                  <span className="rounded-full bg-lime/40 px-2.5 py-0.5 font-bold text-navy">
                    {availLabel}
                  </span>
                </div>
                <dl className="grid grid-cols-2 gap-2 rounded-xl bg-mist/50 p-3">
                  <div><dt className="text-muted-foreground">{isAr ? "الطاقة الشهرية" : "Capacity/mo"}</dt><dd className="font-bold text-navy" dir="ltr">{f.monthlyCapacity ?? "—"}</dd></div>
                  <div><dt className="text-muted-foreground">{isAr ? "الحد الأدنى MOQ" : "MOQ"}</dt><dd className="font-bold text-navy" dir="ltr">{f.minOrderQty ?? "—"}</dd></div>
                  <div><dt className="text-muted-foreground">{isAr ? "متوسط التنفيذ" : "Avg Lead Days"}</dt><dd className="font-bold text-navy" dir="ltr">{f.avgLeadDays ? `${f.avgLeadDays}d` : "—"}</dd></div>
                  <div><dt className="text-muted-foreground">{isAr ? "نسبة الجودة الفعلية" : "Actual QC Rate"}</dt><dd className="font-bold text-navy" dir="ltr">{qcRate}</dd></div>
                  <div><dt className="text-muted-foreground">{isAr ? "الأوردرات" : "Orders"}</dt><dd className="font-bold text-navy" dir="ltr">{f._count.orders}</dd></div>
                  <div><dt className="text-muted-foreground">{isAr ? "عمليات الإسناد" : "Assignments"}</dt><dd className="font-bold text-navy" dir="ltr">{f._count.assignments}</dd></div>
                </dl>
                {f.specialties ? <p><strong className="text-navy">{isAr ? "التخصصات: " : "Specialties: "}</strong>{f.specialties}</p> : null}
                {f.machinesInfo ? <p><strong className="text-navy">{isAr ? "الماكينات: " : "Machines: "}</strong>{f.machinesInfo}</p> : null}
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
