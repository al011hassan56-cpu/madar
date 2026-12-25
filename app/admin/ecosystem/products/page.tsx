import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import { CreateProductForm } from "@/components/admin/ecosystem-forms";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { decimalLikeToString, formatMoneyEgp } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import {
  addProductSpecVersionAction,
  seedDefaultCategoriesAction,
} from "@/server/actions/ecosystem-products-collective";

export const dynamic = "force-dynamic";

export default async function ProductLibraryPage() {
  await requireUser();
  const { locale } = await getDictionary();
  const isAr = locale === "ar";
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const [categories, products] = await prisma.$transaction([
    prisma.productCategory.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.standardizedProduct.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        category: true,
        versions: { orderBy: { versionNumber: "desc" }, take: 5 },
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link href="/admin/ecosystem" className="inline-flex items-center gap-1 text-xs font-semibold text-navy hover:underline">
            <BackIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isAr ? "منظومة MADAR" : "Ecosystem"}</span>
          </Link>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold text-navy">
            <BookOpen className="h-6 w-6" aria-hidden="true" />
            {isAr ? "مكتبة المنتجات القياسية (Product Library)" : "Standardized Product Library"}
          </h1>
        </div>
        {categories.length === 0 ? (
          <form action={seedDefaultCategoriesAction}>
            <Button type="submit" variant="accent" size="sm" className="font-bold">
              {isAr ? "تحميل الفئات الـ 12 القياسية" : "Initialize 12 Apparel Categories"}
            </Button>
          </form>
        ) : null}
      </div>

      <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-3">
        <h2 className="text-sm font-bold text-navy">
          {isAr ? "إضافة منتج قياسي بمواصفات وإصدار v1 وحاسبة تكلفة" : "Create Standardized Product (v1)"}
        </h2>
        {categories.length === 0 ? (
          <p className="text-xs text-amber-800">
            {isAr ? "اضغط زر تحميل الفئات الـ 12 القياسية أعلاه أولاً." : "Click Initialize 12 Categories first."}
          </p>
        ) : (
          <CreateProductForm categories={categories} locale={locale} />
        )}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        {products.length === 0 ? (
          <p className="lg:col-span-2 rounded-2xl border border-dashed border-navy/20 bg-white p-10 text-center text-xs text-muted-foreground">
            {isAr ? "لا توجد منتجات قياسية بعد." : "No standardized products yet."}
          </p>
        ) : (
          products.map((p) => {
            const latest = p.versions[0];
            return (
              <article key={p.id} className="space-y-3 rounded-2xl border border-navy/10 bg-white p-5 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-navy" dir="ltr">{p.code} · v{p.currentVersion}</span>
                    <h3 className="text-base font-bold text-navy">{isAr ? p.nameAr : p.nameEn}</h3>
                    <p className="text-muted-foreground">
                      {isAr ? p.category.nameAr : p.category.nameEn} · {p.fabricType ?? "—"} {p.fabricWeightGsm ? `${p.fabricWeightGsm} GSM` : ""}
                    </p>
                  </div>
                  <span className="rounded-full bg-lime/40 px-2.5 py-0.5 font-bold text-navy">
                    MOQ: {p.minOrderQty}
                  </span>
                </div>
                {latest?.estimatedUnitCost ? (
                  <p className="rounded-lg bg-mist/60 px-3 py-2 font-semibold text-navy">
                    {isAr ? "التكلفة التقديرية للقطعة (وفق الافتراضات): " : "Est. Unit Cost: "}
                    <span dir="ltr">{formatMoneyEgp(decimalLikeToString(latest.estimatedUnitCost), locale)}</span>
                  </p>
                ) : null}
                <div className="space-y-1 border-t border-navy/10 pt-2">
                  <p className="font-semibold text-navy">{isAr ? "سجل الإصدارات:" : "Version History:"}</p>
                  {p.versions.map((v) => (
                    <p key={v.id} className="text-muted-foreground">
                      <span className="font-mono font-bold text-navy">v{v.versionNumber}</span> · {v.changeNote ?? "—"}
                    </p>
                  ))}
                </div>
                <form action={addProductSpecVersionAction} className="flex flex-wrap gap-2 border-t border-navy/10 pt-2">
                  <input type="hidden" name="productId" value={p.id} />
                  <input name="changeNote" required placeholder={isAr ? "وصف التعديل لإصدار جديد..." : "Change note..."} className="h-8 flex-1 rounded-lg border border-navy/20 bg-white px-2" />
                  <input name="fabricWeightGsm" type="number" placeholder="GSM" className="h-8 w-20 rounded-lg border border-navy/20 bg-white px-2" />
                  <Button type="submit" variant="outline" size="sm">
                    {isAr ? "إصدار جديد" : "New Version"}
                  </Button>
                </form>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
