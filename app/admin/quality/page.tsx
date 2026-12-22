import Link from "next/link";
import { DELIVERY_STATUS_LABELS, QUALITY_STATUS_LABELS } from "@/lib/admin-labels";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function QualityAndDeliveryPage() {
  await requireUser();
  const { locale } = await getDictionary();
  const isAr = locale === "ar";

  const [inspections, deliveries] = await prisma.$transaction([
    prisma.qualityInspection.findMany({
      take: 50,
      orderBy: { inspectionDate: "desc" },
      include: { order: { select: { id: true, code: true, titleAr: true, titleEn: true } } },
    }),
    prisma.delivery.findMany({
      take: 50,
      orderBy: { deliveryDate: "desc" },
      include: { order: { select: { id: true, code: true, titleAr: true, titleEn: true } } },
    }),
  ]);

  const fmtDate = (d: Date) =>
    new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-GB", { dateStyle: "medium" }).format(d);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy">
          {isAr ? "مراقبة الجودة والتسليم" : "Quality Control & Delivery"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {isAr
            ? "لا يُغلق أي أوردر باعتباره مكتملًا قبل اعتماد الجودة وتسجيل التسليم الفعلي."
            : "Orders cannot be marked Completed without approved QC and recorded delivery."}
        </p>
      </div>

      <section className="overflow-hidden rounded-xl border border-navy/10 bg-white">
        <div className="border-b border-navy/10 px-6 py-4">
          <h2 className="text-base font-bold text-navy">
            {isAr ? "تقارير فحص الجودة" : "Quality Inspections"}
          </h2>
        </div>
        {inspections.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            {isAr ? "لا توجد تقارير فحص جودة بعد. افتح أي أوردر لتسجيل تقرير." : "No inspections recorded yet."}
          </p>
        ) : (
          <>
          <div className="divide-y divide-navy/10 md:hidden">
            {inspections.map((q) => (
              <div key={q.id} className="space-y-1.5 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <Link href={`/admin/orders/${q.order.id}`} className="font-mono font-bold text-navy hover:underline" dir="ltr">
                    {q.order.code}
                  </Link>
                  <span className="font-semibold text-navy">{QUALITY_STATUS_LABELS[q.status][locale]}</span>
                </div>
                <p className="text-muted-foreground">{q.inspectorName} · {fmtDate(q.inspectionDate)}</p>
                <p className="font-medium text-navy" dir="ltr">
                  Insp: {q.inspectedQuantity} / Acc: {q.acceptedQuantity} / Rej: {q.rejectedQuantity}
                </p>
              </div>
            ))}
          </div>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-xs">
              <thead className="bg-mist/70 text-navy/80">
                <tr>
                  <th className="px-4 py-3 text-start">{isAr ? "الأوردر" : "Order"}</th>
                  <th className="px-3 py-3 text-start">{isAr ? "التاريخ" : "Date"}</th>
                  <th className="px-3 py-3 text-start">{isAr ? "المفتش" : "Inspector"}</th>
                  <th className="px-3 py-3 text-start">{isAr ? "المفحوص / المقبول / المرفوض" : "Insp / Acc / Rej"}</th>
                  <th className="px-4 py-3 text-start">{isAr ? "الحالة" : "Status"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/10">
                {inspections.map((q) => (
                  <tr key={q.id}>
                    <td className="px-4 py-3">
                      <Link href={`/admin/orders/${q.order.id}`} className="font-mono font-bold text-navy hover:underline" dir="ltr">
                        {q.order.code}
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-muted-foreground">{fmtDate(q.inspectionDate)}</td>
                    <td className="px-3 py-3 text-navy">{q.inspectorName}</td>
                    <td className="px-3 py-3 font-medium text-navy" dir="ltr">
                      {q.inspectedQuantity} / {q.acceptedQuantity} / {q.rejectedQuantity}
                    </td>
                    <td className="px-4 py-3 font-semibold text-navy">
                      {QUALITY_STATUS_LABELS[q.status][locale]}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </section>

      <section className="overflow-hidden rounded-xl border border-navy/10 bg-white">
        <div className="border-b border-navy/10 px-6 py-4">
          <h2 className="text-base font-bold text-navy">
            {isAr ? "سجل التسليمات" : "Delivery Records"}
          </h2>
        </div>
        {deliveries.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            {isAr ? "لا توجد عمليات تسليم مسجلة بعد." : "No deliveries recorded yet."}
          </p>
        ) : (
          <>
          <div className="divide-y divide-navy/10 md:hidden">
            {deliveries.map((d) => (
              <div key={d.id} className="space-y-1.5 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <Link href={`/admin/orders/${d.order.id}`} className="font-mono font-bold text-navy hover:underline" dir="ltr">
                    {d.order.code}
                  </Link>
                  <span className="font-semibold text-navy">{DELIVERY_STATUS_LABELS[d.status][locale]}</span>
                </div>
                <p className="text-muted-foreground">{d.receiverName} · {d.location} · {fmtDate(d.deliveryDate)}</p>
                <p className="font-medium text-navy" dir="ltr">
                  Deliv: {d.deliveredQuantity} / Rem: {d.remainingQuantity}
                </p>
              </div>
            ))}
          </div>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-xs">
              <thead className="bg-mist/70 text-navy/80">
                <tr>
                  <th className="px-4 py-3 text-start">{isAr ? "الأوردر" : "Order"}</th>
                  <th className="px-3 py-3 text-start">{isAr ? "التاريخ" : "Date"}</th>
                  <th className="px-3 py-3 text-start">{isAr ? "المستلم / الموقع" : "Receiver / Location"}</th>
                  <th className="px-3 py-3 text-start">{isAr ? "المسلَّم / المتبقي" : "Deliv / Rem"}</th>
                  <th className="px-4 py-3 text-start">{isAr ? "الحالة" : "Status"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/10">
                {deliveries.map((d) => (
                  <tr key={d.id}>
                    <td className="px-4 py-3">
                      <Link href={`/admin/orders/${d.order.id}`} className="font-mono font-bold text-navy hover:underline" dir="ltr">
                        {d.order.code}
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-muted-foreground">{fmtDate(d.deliveryDate)}</td>
                    <td className="px-3 py-3 text-navy">{d.receiverName} · {d.location}</td>
                    <td className="px-3 py-3 font-medium text-navy" dir="ltr">
                      {d.deliveredQuantity} / {d.remainingQuantity}
                    </td>
                    <td className="px-4 py-3 font-semibold text-navy">
                      {DELIVERY_STATUS_LABELS[d.status][locale]}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </section>
    </div>
  );
}
