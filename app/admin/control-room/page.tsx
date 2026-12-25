import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { orderStatusLabel, orderStatusToneClass } from "@/lib/admin-labels";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminOrderControlCenterListPage() {
  await requireUser();
  const { locale } = await getDictionary();
  const isAr = locale === "ar";

  const orders = await prisma.order.findMany({
    where: { isArchived: false },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      code: true,
      titleAr: true,
      titleEn: true,
      status: true,
      factoryName: true,
      targetQuantity: true,
      producedQuantity: true,
      _count: {
        select: {
          workLogs: true,
          decisionRequests: { where: { status: "PENDING" } },
          supportTickets: { where: { status: { not: "RESOLVED" } } },
        },
      },
    },
  });

  return (
    <div className="space-y-6">
      <header className="rounded-2xl bg-navy p-5 text-mist sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-lime text-navy">
            <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[11px] font-bold tracking-wide text-lime">ORDER CONTROL CENTER</p>
            <h1 className="text-xl font-bold sm:text-2xl">
              {isAr ? "إدارة غرف قيادة الأوردرات للعملاء" : "Client Order Control Rooms"}
            </h1>
            <p className="mt-1 text-xs text-mist/80">
              {isAr
                ? "سجّل أنشطة العمل، أرسل طلبات الموافقة، ارفع أدلة Factory Inside، ورد على تذاكر الدعم."
                : "Document operational work, send approvals, upload evidence, and reply to support tickets."}
            </p>
          </div>
        </div>
      </header>

      <div className="divide-y divide-navy/10 rounded-2xl border border-navy/10 bg-white">
        {orders.map((o) => (
          <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 p-5 text-xs">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-bold text-navy" dir="ltr">{o.code}</span>
                <span className={`rounded-full px-2.5 py-0.5 font-semibold ${orderStatusToneClass(o.status)}`}>
                  {orderStatusLabel(o.status, locale)}
                </span>
              </div>
              <p className="text-sm font-bold text-navy">{isAr ? o.titleAr : o.titleEn}</p>
              <p className="text-muted-foreground">
                {o.factoryName} · {o.producedQuantity}/{o.targetQuantity} · {o._count.workLogs} logs ·{" "}
                {o._count.decisionRequests} pending decisions · {o._count.supportTickets} open tickets
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href={`/dashboard/orders/${o.id}/control-room`}>
                <Button variant="outline" size="sm">{isAr ? "معاينة العميل" : "Client View"}</Button>
              </Link>
              <Link href={`/admin/control-room/${o.id}`}>
                <Button variant="accent" size="sm" className="font-bold">{isAr ? "إدارة الغرفة" : "Manage Room"}</Button>
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
