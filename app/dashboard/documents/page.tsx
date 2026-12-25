import Link from "next/link";
import { ArrowLeft, ArrowRight, FileText } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { DOCUMENT_CATEGORY_LABELS } from "@/lib/admin-labels";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function CustomerDocumentsPage() {
  const [user, { locale, t }] = await Promise.all([requireUser(), getDictionary()]);
  const isAr = locale === "ar";
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const participations = await prisma.orderParticipation.findMany({
    where: { userId: user.id, status: { in: ["PENDING", "APPROVED"] } },
    select: { orderId: true },
    distinct: ["orderId"],
  });
  const orderIds = participations.map((p) => p.orderId);

  const docs =
    orderIds.length > 0
      ? await prisma.orderDocument.findMany({
          where: {
            orderId: { in: orderIds },
            isPublic: true,
            category: "PRODUCTION_PHOTO",
          },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            fileName: true,
            mimeType: true,
            sizeBytes: true,
            category: true,
            createdAt: true,
            order: { select: { id: true, code: true, titleAr: true, titleEn: true } },
          },
        })
      : [];

  return (
    <PageShell locale={locale} t={t}>
      <section className="bg-navy text-mist">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
          <Link href="/dashboard" className="inline-flex items-center gap-1 text-xs text-mist/80 hover:text-lime">
            <BackIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.nav.dashboard}</span>
          </Link>
          <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold sm:text-3xl">
            <FileText className="h-6 w-6 text-lime" aria-hidden="true" />
            {isAr ? "مستنداتي وصور الإنتاج" : "My Documents"}
          </h1>
          <p className="mt-1 text-sm text-mist/80">
            {isAr
              ? "تعرض هذه الصفحة المستندات والصور المصرح بنشرها لأوردراتك فقط."
              : "Shows authorized published evidence and files linked to your orders."}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        {docs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-navy/20 bg-white p-12 text-center text-sm text-muted-foreground">
            {isAr ? "لا توجد مستندات أو صور منشورة لأوردراتك بعد." : "No published documents yet."}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {docs.map((doc) => (
              <a
                key={doc.id}
                href={`/api/customer/documents/${doc.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col overflow-hidden rounded-2xl border border-navy/10 bg-white hover:border-navy/30"
              >
                {doc.mimeType.startsWith("image/") ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={`/api/customer/documents/${doc.id}`}
                    alt={doc.fileName}
                    loading="lazy"
                    className="h-40 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-40 items-center justify-center bg-mist">
                    <FileText className="h-8 w-8 text-navy/60" aria-hidden="true" />
                  </div>
                )}
                <div className="p-4 text-xs space-y-1">
                  <p className="font-mono font-bold text-navy" dir="ltr">{doc.order.code}</p>
                  <p className="truncate font-semibold text-navy">{doc.fileName}</p>
                  <p className="text-muted-foreground">
                    {DOCUMENT_CATEGORY_LABELS[doc.category][locale]} · {Math.max(1, Math.round(doc.sizeBytes / 1024))} KB
                  </p>
                </div>
              </a>
            ))}
          </div>
        )}
      </section>
    </PageShell>
  );
}
