import Link from "next/link";
import { ArrowLeft, ArrowRight, Boxes } from "lucide-react";
import {
  CollectiveRequestForm,
  ProposeBatchForm,
} from "@/components/admin/ecosystem-forms";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { evaluateCompatibility } from "@/lib/ecosystem/matching-engine";
import { BATCH_STATUS_LABELS } from "@/lib/ecosystem-labels";
import { getDictionary } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";
import { updateBatchStatusAction } from "@/server/actions/ecosystem-products-collective";

export const dynamic = "force-dynamic";

export default async function CollectiveProductionPage() {
  await requireUser();
  const { locale } = await getDictionary();
  const isAr = locale === "ar";
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const [customers, products, requests, batches] = await prisma.$transaction([
    prisma.customer.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.standardizedProduct.findMany({
      orderBy: { nameAr: "asc" },
      select: { id: true, nameAr: true, nameEn: true, fabricType: true },
    }),
    prisma.collectiveRequest.findMany({
      orderBy: { createdAt: "desc" },
      include: { customer: { select: { name: true } } },
    }),
    prisma.collectiveBatch.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        participants: {
          include: {
            request: { select: { code: true, productModel: true, quantity: true } },
          },
        },
      },
    }),
  ]);

  const openRequests = requests.filter((r) => r.acceptsCollective && r.status === "OPEN");
  const pairSuggestions: { a: string; b: string; score: number; level: string }[] = [];
  for (let i = 0; i < openRequests.length; i++) {
    for (let j = i + 1; j < openRequests.length; j++) {
      const m = evaluateCompatibility(openRequests[i]!, openRequests[j]!);
      if (m.level !== "INCOMPATIBLE") {
        pairSuggestions.push({
          a: openRequests[i]!.code,
          b: openRequests[j]!.code,
          score: m.score,
          level: m.level,
        });
      }
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/ecosystem" className="inline-flex items-center gap-1 text-xs font-semibold text-navy hover:underline">
          <BackIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isAr ? "منظومة MADAR" : "Ecosystem"}</span>
        </Link>
        <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold text-navy">
          <Boxes className="h-6 w-6" aria-hidden="true" />
          {isAr ? "الإنتاج التعاوني وتجميع الطلبات (Collective Production)" : "Collective Production"}
        </h1>
        <p className="text-xs text-muted-foreground">
          {isAr
            ? "الطلبات تبقى مستقلة قانونياً ومالياً لكل عميل، ولا يتم الدمج التلقائي دون موافقة الإدارة."
            : "Customer pricing, orders, and obligations remain strictly isolated."}
        </p>
      </div>

      <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-3">
        <h2 className="text-sm font-bold text-navy">
          {isAr ? "إضافة طلب تصنيع قابل للتجميع" : "Submit Manufacturing Request"}
        </h2>
        <CollectiveRequestForm customers={customers} products={products} locale={locale} />
      </section>

      {pairSuggestions.length > 0 ? (
        <section className="rounded-2xl border border-lime bg-lime/15 p-5 space-y-2 text-xs">
          <h2 className="font-bold text-navy">
            {isAr ? "فرص تطابق مكتشفة (Compatibility Engine 0–100)" : "Detected Compatible Pairs"}
          </h2>
          <div className="flex flex-wrap gap-2">
            {pairSuggestions.map((p) => (
              <span key={`${p.a}-${p.b}`} className="rounded-full bg-white px-3 py-1 font-semibold text-navy" dir="ltr">
                {p.a} + {p.b} → {p.score}/100 ({p.level})
              </span>
            ))}
          </div>
        </section>
      ) : null}

      {openRequests.length >= 2 ? (
        <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-3">
          <h2 className="text-sm font-bold text-navy">
            {isAr ? "اقتراح دفعة إنتاج تعاوني" : "Propose Collective Batch"}
          </h2>
          <ProposeBatchForm requests={openRequests} locale={locale} />
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-base font-bold text-navy">
          {isAr ? `الدفعات المقترحة والنشطة (${batches.length})` : `Collective Batches (${batches.length})`}
        </h2>
        {batches.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-navy/20 bg-white p-8 text-center text-xs text-muted-foreground">
            {isAr ? "لا توجد دفعات تجميعية بعد." : "No collective batches yet."}
          </p>
        ) : (
          batches.map((b) => (
            <article key={b.id} className="space-y-3 rounded-2xl border border-navy/10 bg-white p-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono font-bold text-navy" dir="ltr">{b.batchCode}</span>
                  <h3 className="text-base font-bold text-navy">{b.name}</h3>
                  <p className="text-muted-foreground">{b.specSummary} · {b.totalRequestedQty} / {b.minViableQty} MOQ</p>
                </div>
                <span className={`rounded-full px-3 py-1 font-bold ${BATCH_STATUS_LABELS[b.status].cls}`}>
                  {BATCH_STATUS_LABELS[b.status][locale]}
                </span>
              </div>
              <ul className="divide-y divide-navy/10 rounded-xl border border-navy/10">
                {b.participants.map((pt) => (
                  <li key={pt.id} className="flex flex-wrap justify-between gap-2 px-3 py-2">
                    <span className="font-semibold text-navy">{pt.request.code} · {pt.request.productModel} ({pt.agreedQuantity})</span>
                    <span className="font-mono text-muted-foreground" dir="ltr">
                      Score: {pt.compatibilityScore}/100 ({pt.compatibilityLevel})
                    </span>
                  </li>
                ))}
              </ul>
              <form action={updateBatchStatusAction} className="flex flex-wrap gap-2">
                <input type="hidden" name="batchId" value={b.id} />
                <select name="status" defaultValue={b.status} className="h-8 rounded-lg border border-navy/20 bg-white px-2">
                  {(Object.keys(BATCH_STATUS_LABELS) as (keyof typeof BATCH_STATUS_LABELS)[]).map((st) => (
                    <option key={st} value={st}>{BATCH_STATUS_LABELS[st][locale]}</option>
                  ))}
                </select>
                <Button type="submit" variant="outline" size="sm">
                  {isAr ? "تحديث الحالة" : "Update Status"}
                </Button>
              </form>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
