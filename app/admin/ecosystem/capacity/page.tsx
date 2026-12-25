import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarClock } from "lucide-react";
import {
  BookSlotForm,
  ResourceForm,
  SlotForm,
} from "@/components/admin/ecosystem-forms";
import { Button } from "@/components/ui/button";
import { BOOKING_STATUS_LABELS } from "@/lib/ecosystem-labels";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";
import { transitionBookingStatusAction } from "@/server/actions/ecosystem-capacity-qaas-wholesale";

export const dynamic = "force-dynamic";

export default async function CapacityBookingPage() {
  await requireUser();
  const { locale } = await getDictionary();
  const isAr = locale === "ar";
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const [factories, resources, slots, bookings] = await prisma.$transaction([
    prisma.factory.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.productionResource.findMany({
      include: { factory: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.capacitySlot.findMany({
      include: {
        factory: { select: { name: true } },
        resource: { select: { name: true, department: true } },
      },
      orderBy: { startDate: "asc" },
    }),
    prisma.capacityBooking.findMany({
      include: {
        factory: { select: { name: true } },
        resource: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const totalCap = slots.reduce((s, x) => s + x.totalCapacity, 0);
  const bookedCap = slots.reduce((s, x) => s + x.bookedCapacity, 0);
  const reservedCap = slots.reduce((s, x) => s + x.reservedCapacity, 0);
  const utilization =
    totalCap > 0 ? `${Math.round(((bookedCap + reservedCap) * 100) / totalCap)}%` : isAr ? "غير كافٍ" : "N/A";

  const fmtDate = (d: Date) =>
    new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-GB", { dateStyle: "short" }).format(d);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/ecosystem" className="inline-flex items-center gap-1 text-xs font-semibold text-navy hover:underline">
          <BackIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isAr ? "منظومة MADAR" : "Ecosystem"}</span>
        </Link>
        <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold text-navy">
          <CalendarClock className="h-6 w-6" aria-hidden="true" />
          {isAr ? "حجز الطاقة الإنتاجية (Capacity Booking)" : "Production Capacity Booking"}
        </h1>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-navy/10 bg-white p-4">
          <p className="text-[11px] text-muted-foreground">{isAr ? "إجمالي السعة المنشورة" : "Total Capacity"}</p>
          <p className="mt-1 text-xl font-bold text-navy" dir="ltr">{totalCap.toLocaleString("en-US")}</p>
        </div>
        <div className="rounded-xl border border-navy/10 bg-white p-4">
          <p className="text-[11px] text-muted-foreground">{isAr ? "مؤكدة" : "Confirmed"}</p>
          <p className="mt-1 text-xl font-bold text-navy" dir="ltr">{bookedCap.toLocaleString("en-US")}</p>
        </div>
        <div className="rounded-xl border border-navy/10 bg-white p-4">
          <p className="text-[11px] text-muted-foreground">{isAr ? "محجوزة مؤقتاً" : "Temp Reserved"}</p>
          <p className="mt-1 text-xl font-bold text-navy" dir="ltr">{reservedCap.toLocaleString("en-US")}</p>
        </div>
        <div className="rounded-xl border border-navy/10 bg-white p-4">
          <p className="text-[11px] text-muted-foreground">{isAr ? "نسبة الإشغال الفعلية" : "Utilization"}</p>
          <p className="mt-1 text-xl font-bold text-navy" dir="ltr">{utilization}</p>
        </div>
      </div>

      <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-3">
        <h2 className="text-sm font-bold text-navy">{isAr ? "1. تعريف خط أو قسم إنتاج" : "1. Add Production Resource"}</h2>
        <ResourceForm factories={factories} locale={locale} />
      </section>

      <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-3">
        <h2 className="text-sm font-bold text-navy">{isAr ? "2. نشر فترة طاقة إنتاجية في التقويم" : "2. Publish Capacity Slot"}</h2>
        <SlotForm
          resources={resources.map((r) => ({ id: r.id, name: r.name, factoryName: r.factory.name }))}
          locale={locale}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-navy">{isAr ? "تقويم السعة الإنتاجية المتاحة" : "Capacity Calendar Slots"}</h2>
        {slots.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-navy/20 bg-white p-8 text-center text-xs text-muted-foreground">
            {isAr ? "لا توجد فترات طاقة منشورة بعد." : "No capacity slots published yet."}
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {slots.map((s) => {
              const avail = Math.max(0, s.totalCapacity - s.bookedCapacity - s.reservedCapacity);
              return (
                <article key={s.id} className="rounded-2xl border border-navy/10 bg-white p-4 text-xs space-y-2">
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <p className="font-bold text-navy">{s.factory.name} — {s.resource.name}</p>
                      <p className="text-muted-foreground">{s.resource.department} · {fmtDate(s.startDate)} → {fmtDate(s.endDate)}</p>
                    </div>
                    <span className="rounded-full bg-mist px-2.5 py-0.5 font-bold text-navy">{s.slotType}</span>
                  </div>
                  <p className="font-semibold text-navy" dir="ltr">
                    Avail: {avail} / Total: {s.totalCapacity} (Booked: {s.bookedCapacity}, Hold: {s.reservedCapacity})
                  </p>
                  {s.slotType === "AVAILABLE" ? <BookSlotForm slotId={s.id} maxAvail={avail} locale={locale} /> : null}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-3">
        <h2 className="text-sm font-bold text-navy">{isAr ? `سجل الحجوزات (${bookings.length})` : `Bookings (${bookings.length})`}</h2>
        {bookings.length === 0 ? (
          <p className="text-xs text-muted-foreground">{isAr ? "لا توجد حجوزات بعد." : "No bookings yet."}</p>
        ) : (
          <div className="divide-y divide-navy/10 text-xs">
            {bookings.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <span className="font-mono font-bold text-navy" dir="ltr">{b.bookingCode}</span>
                  <span className="ms-2 font-semibold text-navy">{b.factory.name} · {b.resource.name} ({b.quantity})</span>
                  <span className={`ms-2 inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${BOOKING_STATUS_LABELS[b.status].cls}`}>
                    {BOOKING_STATUS_LABELS[b.status][locale]}
                  </span>
                </div>
                {b.status === "RESERVED" ? (
                  <div className="flex gap-1.5">
                    <form action={transitionBookingStatusAction}>
                      <input type="hidden" name="bookingId" value={b.id} />
                      <input type="hidden" name="status" value="CONFIRMED" />
                      <Button type="submit" variant="accent" size="sm">{isAr ? "تأكيد" : "Confirm"}</Button>
                    </form>
                    <form action={transitionBookingStatusAction}>
                      <input type="hidden" name="bookingId" value={b.id} />
                      <input type="hidden" name="status" value="CANCELLED" />
                      <Button type="submit" variant="outline" size="sm">{isAr ? "إلغاء" : "Cancel"}</Button>
                    </form>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
