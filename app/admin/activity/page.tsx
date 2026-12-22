import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";
import { markNotificationReadAction } from "@/server/actions/enterprise";

export const dynamic = "force-dynamic";

export default async function AdminActivityPage() {
  const [user, { locale }] = await Promise.all([requireUser(), getDictionary()]);
  const isAr = locale === "ar";

  const [notifications, logs] = await prisma.$transaction([
    prisma.notification.findMany({
      where: {
        OR: [
          { userId: user.id },
          { role: user.role },
          { userId: null, role: null },
        ],
      },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.activityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { user: { select: { name: true } } },
    }),
  ]);

  const fmt = (d: Date) =>
    new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-GB", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(d);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy">
            {isAr ? "الإشعارات وسجل النشاط (Activity Log)" : "Notifications & Activity Log"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isAr
              ? "سجل النشاط غير قابل للتعديل أو الحذف من المستخدمين."
              : "Activity log entries are append-only and immutable."}
          </p>
        </div>
        <form action={markNotificationReadAction}>
          <input type="hidden" name="notificationId" value="ALL" />
          <Button type="submit" variant="outline" size="sm">
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? "تحديد الكل كمقروء" : "Mark all read"}</span>
          </Button>
        </form>
      </div>

      <section className="rounded-xl border border-navy/10 bg-white p-5 space-y-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-navy">
          <Bell className="h-4 w-4" aria-hidden="true" />
          {isAr ? "الإشعارات الداخلية" : "Internal Notifications"}
        </h2>
        {notifications.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">
            {isAr ? "لا توجد إشعارات بعد." : "No notifications yet."}
          </p>
        ) : (
          <ul className="space-y-2 text-xs">
            {notifications.map((n) => (
              <li
                key={n.id}
                className={
                  n.isRead
                    ? "flex flex-wrap items-center justify-between gap-2 rounded-lg border border-navy/10 p-3 opacity-75"
                    : "flex flex-wrap items-center justify-between gap-2 rounded-lg border border-lime bg-lime/15 p-3"
                }
              >
                <div>
                  <p className="font-bold text-navy">
                    {isAr ? n.titleAr : n.titleEn}
                  </p>
                  <p className="text-muted-foreground">{isAr ? n.bodyAr : n.bodyEn}</p>
                </div>
                <div className="flex items-center gap-2">
                  {n.orderId ? (
                    <Link href={`/admin/orders/${n.orderId}`} className="font-semibold text-navy underline">
                      {isAr ? "عرض" : "View"}
                    </Link>
                  ) : null}
                  {!n.isRead ? (
                    <form action={markNotificationReadAction}>
                      <input type="hidden" name="notificationId" value={n.id} />
                      <Button type="submit" variant="outline" size="sm">
                        {isAr ? "مقروء" : "Read"}
                      </Button>
                    </form>
                  ) : null}
                  <span className="text-muted-foreground" dir="ltr">{fmt(n.createdAt)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="overflow-hidden rounded-xl border border-navy/10 bg-white">
        <div className="border-b border-navy/10 px-6 py-4">
          <h2 className="text-base font-bold text-navy">
            {isAr ? "سجل التدقيق الكامل" : "Immutable Audit Log"}
          </h2>
        </div>
        {logs.length === 0 ? (
          <p className="p-8 text-center text-xs text-muted-foreground">
            {isAr ? "لا توجد عمليات مسجلة بعد." : "No audit entries yet."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-mist/70 text-navy/80">
                <tr>
                  <th className="px-4 py-3 text-start">{isAr ? "الوقت" : "Time"}</th>
                  <th className="px-3 py-3 text-start">{isAr ? "المستخدم" : "User"}</th>
                  <th className="px-3 py-3 text-start">{isAr ? "الإجراء" : "Action"}</th>
                  <th className="px-3 py-3 text-start">{isAr ? "الكيان" : "Entity"}</th>
                  <th className="px-4 py-3 text-start">{isAr ? "القيم" : "Changes"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/10">
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-3 whitespace-nowrap text-muted-foreground" dir="ltr">{fmt(l.createdAt)}</td>
                    <td className="px-3 py-3 font-medium text-navy">{l.user?.name ?? "System"}</td>
                    <td className="px-3 py-3 font-mono font-semibold text-navy">{l.action}</td>
                    <td className="px-3 py-3 text-navy">{l.entityType} <span className="font-mono text-muted-foreground">({l.entityId.slice(0, 8)})</span></td>
                    <td className="px-4 py-3 max-w-xs truncate font-mono text-[11px] text-muted-foreground" dir="ltr">
                      {l.newValue ?? l.previousValue ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
