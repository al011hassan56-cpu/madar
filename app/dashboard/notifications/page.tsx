import Link from "next/link";
import { ArrowLeft, ArrowRight, Bell, CheckCheck } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";
import { markCustomerNotificationReadAction } from "@/server/actions/tracking";

export const dynamic = "force-dynamic";

export default async function CustomerNotificationsPage() {
  const [user, { locale, t }] = await Promise.all([requireUser(), getDictionary()]);
  const isAr = locale === "ar";
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <PageShell locale={locale} t={t}>
      <section className="bg-navy text-mist">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-10 sm:px-6">
          <div>
            <Link href="/dashboard" className="inline-flex items-center gap-1 text-xs text-mist/80 hover:text-lime">
              <BackIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.nav.dashboard}</span>
            </Link>
            <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold sm:text-3xl">
              <Bell className="h-6 w-6 text-lime" aria-hidden="true" />
              {isAr ? "مركز الإشعارات" : "Notifications"}
            </h1>
          </div>
          {notifications.some((n) => !n.isRead) ? (
            <form action={markCustomerNotificationReadAction}>
              <input type="hidden" name="notificationId" value="ALL" />
              <Button type="submit" variant="accent" size="sm" className="font-bold">
                <CheckCheck className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? "تحديد الكل كمقروء" : "Mark all read"}</span>
              </Button>
            </form>
          ) : null}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        {notifications.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-navy/20 bg-white p-12 text-center text-sm text-muted-foreground">
            {isAr ? "لا توجد إشعارات حالياً." : "No notifications yet."}
          </div>
        ) : (
          <ul className="space-y-2.5 text-xs">
            {notifications.map((n) => (
              <li
                key={n.id}
                className={cn(
                  "flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4",
                  n.isRead ? "border-navy/10 bg-white opacity-80" : "border-lime bg-lime/15",
                )}
              >
                <div className="space-y-0.5">
                  <p className="text-sm font-bold text-navy">{isAr ? n.titleAr : n.titleEn}</p>
                  <p className="text-muted-foreground">{isAr ? n.bodyAr : n.bodyEn}</p>
                  {n.orderId ? (
                    <Link href={`/dashboard/orders/${n.orderId}/control-room`} className="inline-block pt-1 font-semibold text-navy underline">
                      {isAr ? "فتح غرفة قيادة الأوردر" : "Open Control Room"}
                    </Link>
                  ) : null}
                </div>
                <span className="text-[11px] text-muted-foreground" dir="ltr">
                  {new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-GB", { dateStyle: "short", timeStyle: "short" }).format(n.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </PageShell>
  );
}
