import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { getEffectivePermissions, isStaffRole } from "@/lib/permissions";
import { getUnreadNotificationCount } from "@/server/services/admin.service";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, { locale, t }] = await Promise.all([
    requireUser(),
    getDictionary(),
  ]);

  if (!isStaffRole(user.role)) {
    return (
      <PageShell locale={locale} t={t}>
        <section className="mx-auto max-w-lg px-4 py-20 text-center sm:px-6">
          <div className="rounded-2xl border border-navy/10 bg-white p-10">
            <ShieldAlert className="mx-auto h-10 w-10 text-navy" aria-hidden="true" />
            <h1 className="mt-4 text-xl font-bold text-navy">
              {t.common.accessDeniedTitle}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {t.common.accessDeniedBody}
            </p>
            <div className="mt-6">
              <Link href="/dashboard">
                <Button variant="primary" size="sm">
                  {t.nav.dashboard}
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </PageShell>
    );
  }

  const [permissions, unreadNotifications] = await Promise.all([
    getEffectivePermissions(user.role),
    getUnreadNotificationCount(user.role, user.id),
  ]);

  return (
    <AdminShell
      user={user}
      permissions={permissions}
      unreadNotifications={unreadNotifications}
      locale={locale}
      t={t}
    >
      {children}
    </AdminShell>
  );
}
