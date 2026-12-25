import Link from "next/link";
import { ArrowLeft, ArrowRight, Users } from "lucide-react";
import { CustomerForm } from "@/components/admin/trade-forms";
import { CUSTOMER_TYPE_LABELS } from "@/lib/admin-labels";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function TradeCustomersPage() {
  await requireUser();
  const { locale } = await getDictionary();
  const isAr = locale === "ar";
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const customers = await prisma.customer.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { orders: true, inquiries: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link href="/admin/trade" className="inline-flex items-center gap-1 text-xs font-semibold text-navy hover:underline">
            <BackIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>MADAR Trade</span>
          </Link>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold text-navy">
            <Users className="h-6 w-6" aria-hidden="true" />
            {isAr ? "قاعدة بيانات العملاء" : "Customer Database"}
          </h1>
        </div>
      </div>

      <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-3">
        <h2 className="text-sm font-bold text-navy">
          {isAr ? "إضافة عميل جديد" : "Add New Customer"}
        </h2>
        <CustomerForm locale={locale} />
      </section>

      <section className="overflow-hidden rounded-2xl border border-navy/10 bg-white">
        <div className="border-b border-navy/10 px-5 py-3.5">
          <h2 className="text-sm font-bold text-navy">
            {isAr ? `العملاء المسجلون (${customers.length})` : `Customers (${customers.length})`}
          </h2>
        </div>
        {customers.length === 0 ? (
          <p className="p-8 text-center text-xs text-muted-foreground">
            {isAr ? "لا يوجد عملاء مسجلون بعد." : "No customers yet."}
          </p>
        ) : (
          <div className="divide-y divide-navy/10">
            {customers.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-xs">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-navy">{c.name}</p>
                    <span className="rounded-full bg-mist px-2 py-0.5 text-[10px] font-semibold text-navy">
                      {CUSTOMER_TYPE_LABELS[c.type][locale]}
                    </span>
                    <span className="rounded-full bg-lime/40 px-2 py-0.5 text-[10px] font-bold text-navy">
                      {c.status}
                    </span>
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    {c.city ?? "—"}
                    {c.contactPhone ? ` · ${c.contactPhone}` : ""}
                    {c.contactEmail ? ` · ${c.contactEmail}` : ""}
                  </p>
                  {c.salesNotes ? <p className="mt-1 text-navy/80">{c.salesNotes}</p> : null}
                </div>
                <div className="text-end text-xs font-semibold text-navy" dir="ltr">
                  <p>{c._count.orders} orders</p>
                  <p className="text-muted-foreground">{c._count.inquiries} inquiries</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
