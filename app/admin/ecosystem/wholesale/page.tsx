import Link from "next/link";
import { ArrowLeft, ArrowRight, Handshake } from "lucide-react";
import {
  WholesaleCommitmentForm,
  WholesaleOppForm,
} from "@/components/admin/ecosystem-forms";
import { Button } from "@/components/ui/button";
import {
  CONTRACT_STATUS_LABELS,
  WHOLESALE_STATUS_LABELS,
} from "@/lib/ecosystem-labels";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { decimalLikeToString, formatMoneyEgp } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { convertWholesaleCommitmentToOrderAction } from "@/server/actions/ecosystem-capacity-qaas-wholesale";

export const dynamic = "force-dynamic";

export default async function WholesaleDemandPage() {
  await requireUser();
  const { locale } = await getDictionary();
  const isAr = locale === "ar";
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const [customers, opportunities] = await prisma.$transaction([
    prisma.customer.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.wholesaleOpportunity.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        commitments: {
          include: {
            customer: { select: { name: true } },
            contract: true,
          },
          orderBy: { createdAt: "desc" },
        },
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/ecosystem" className="inline-flex items-center gap-1 text-xs font-semibold text-navy hover:underline">
          <BackIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isAr ? "منظومة MADAR" : "Ecosystem"}</span>
        </Link>
        <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold text-navy">
          <Handshake className="h-6 w-6" aria-hidden="true" />
          {isAr ? "عقود الطلب بالجملة (Wholesale Demand Contracts)" : "Wholesale Demand Contracts"}
        </h1>
        <p className="text-xs text-muted-foreground">
          {isAr
            ? "كل مشترٍ يحتفظ بعقد فردي مستقل، ولا تمثل العقود الرقمية توقيعاً إلكترونياً ملزماً قانونياً دون مزوّد توقيع معتمد."
            : "Each buyer holds an independent contract. Digital records are not legally binding e-signatures without an external e-sign provider."}
        </p>
      </div>

      <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-3">
        <h2 className="text-sm font-bold text-navy">{isAr ? "إنشاء فرصة تجميع طلب جملة جديدة" : "New Wholesale Opportunity"}</h2>
        <WholesaleOppForm locale={locale} />
      </section>

      <section className="space-y-4">
        {opportunities.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-navy/20 bg-white p-8 text-center text-xs text-muted-foreground">
            {isAr ? "لا توجد فرص جملة مفتوحة بعد." : "No wholesale opportunities yet."}
          </p>
        ) : (
          opportunities.map((opp) => {
            const pct =
              opp.minViableQty > 0
                ? Math.min(100, Math.floor((opp.confirmedQty * 100) / opp.minViableQty))
                : 0;
            const thresholdMet = opp.confirmedQty >= opp.minViableQty;

            return (
              <article key={opp.id} className="space-y-4 rounded-2xl border border-navy/10 bg-white p-5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-navy" dir="ltr">{opp.code}</span>
                    <h3 className="text-base font-bold text-navy">{opp.title}</h3>
                    <p className="text-muted-foreground">
                      {opp.productCategory}
                      {opp.expectedDeliveryWindow ? ` · ${opp.expectedDeliveryWindow}` : ""}
                    </p>
                  </div>
                  <span className={`rounded-full px-3 py-1 font-bold ${WHOLESALE_STATUS_LABELS[opp.status].cls}`}>
                    {WHOLESALE_STATUS_LABELS[opp.status][locale]}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between font-semibold text-navy">
                    <span>{isAr ? "تقدم تجميع الطلب" : "Demand Progress"}</span>
                    <span dir="ltr">{opp.confirmedQty} / {opp.minViableQty} ({pct}%)</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-navy/10">
                    <div className="h-full rounded-full bg-lime" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                {opp.commitments.length > 0 ? (
                  <ul className="divide-y divide-navy/10 rounded-xl border border-navy/10">
                    {opp.commitments.map((c) => (
                      <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
                        <div>
                          <p className="font-bold text-navy">
                            {c.customer.name} · {c.quantity} {isAr ? "قطعة" : "pcs"} · {c.deliveryLocation}
                          </p>
                          {c.contract ? (
                            <p className="text-muted-foreground" dir="ltr">
                              {c.contract.contractCode} v{c.contract.version} · {formatMoneyEgp(decimalLikeToString(c.contract.totalValue), locale)} · {CONTRACT_STATUS_LABELS[c.contract.status][locale]}
                            </p>
                          ) : null}
                        </div>
                        {c.linkedOrderId ? (
                          <Link href={`/admin/orders/${c.linkedOrderId}`}>
                            <Button variant="outline" size="sm">{isAr ? "فتح الأوردر" : "Open Order"}</Button>
                          </Link>
                        ) : thresholdMet ? (
                          <form action={convertWholesaleCommitmentToOrderAction}>
                            <input type="hidden" name="commitmentId" value={c.id} />
                            <Button type="submit" variant="accent" size="sm" className="font-bold">
                              {isAr ? "تحويل لأوردر إنتاج" : "Convert to Order"}
                            </Button>
                          </form>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : null}

                <WholesaleCommitmentForm opportunityId={opp.id} customers={customers} locale={locale} />
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
