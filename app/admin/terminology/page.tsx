import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { TerminologyAssistant } from "@/components/admin/terminology-assistant";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminTerminologyPage() {
  const [user, { locale }] = await Promise.all([requireUser(), getDictionary()]);
  const isAr = locale === "ar";

  // Strictly restricted to CEO (SUPER_ADMIN) only.
  if (user.role !== "SUPER_ADMIN") {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-navy/10 bg-white p-10 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-navy" aria-hidden="true" />
        <h1 className="mt-3 text-lg font-bold text-navy">
          {isAr
            ? "هذه الأداة مخصصة لحساب الـ CEO فقط"
            : "This assistant is restricted to the CEO account"}
        </h1>
        <Link href="/admin" className="mt-4 inline-block">
          <Button variant="primary" size="sm">
            {isAr ? "رجوع إلى لوحة التحكم" : "Back to Dashboard"}
          </Button>
        </Link>
      </div>
    );
  }

  const favorites = await prisma.terminologyFavorite
    .findMany({
      where: { userId: user.id },
      select: { termId: true },
    })
    .catch(() => []);

  return (
    <TerminologyAssistant
      locale={locale}
      initialFavoriteIds={favorites.map((f) => f.termId)}
    />
  );
}
