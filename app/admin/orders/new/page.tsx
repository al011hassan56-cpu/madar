import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { AdvancedOrderForm } from "@/components/admin/advanced-order-form";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { getEffectivePermissions } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { generateNextOrderCode } from "@/server/services/admin.service";

export const dynamic = "force-dynamic";

export default async function NewAdminOrderPage() {
  const [user, { locale }] = await Promise.all([requireUser(), getDictionary()]);
  const isAr = locale === "ar";
  const perms = await getEffectivePermissions(user.role);

  if (!perms.canCreate) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-navy/10 bg-white p-10 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-navy" />
        <h1 className="mt-3 text-lg font-bold text-navy">
          {isAr ? "ليس لديك صلاحية إنشاء أوردرات" : "Create permission required"}
        </h1>
        <Link href="/admin/orders" className="mt-4 inline-block">
          <Button variant="primary" size="sm">{isAr ? "رجوع" : "Back"}</Button>
        </Link>
      </div>
    );
  }

  const [suggestedCode, managers] = await Promise.all([
    generateNextOrderCode(),
    prisma.user.findMany({
      where: {
        isActive: true,
        role: { in: ["SUPER_ADMIN", "ADMIN", "OPERATIONS_MANAGER", "FACTORY_MANAGER"] },
      },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy">
            {isAr ? "إنشاء أوردر جديد متكامل" : "Create New Production Order"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isAr
              ? "يشمل بيانات العميل، المصنع، المواصفات، المرفقات، والحساب المالي التلقائي بعملة EGP."
              : "Includes customer, factory, specifications, attachments, and exact EGP auto-calculation."}
          </p>
        </div>
        <Link href="/admin/orders">
          <Button variant="outline" size="sm">{isAr ? "قائمة الأوردرات" : "All Orders"}</Button>
        </Link>
      </div>

      <AdvancedOrderForm
        suggestedCode={suggestedCode}
        managers={managers}
        locale={locale}
        isCeo={user.role === "SUPER_ADMIN"}
      />
    </div>
  );
}
