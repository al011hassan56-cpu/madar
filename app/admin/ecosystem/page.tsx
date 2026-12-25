import Link from "next/link";
import {
  BookOpen,
  Boxes,
  CalendarClock,
  Handshake,
  Network,
  ShieldCheck,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function EcosystemCommandCenterPage() {
  await requireUser();
  const { locale } = await getDictionary();
  const isAr = locale === "ar";

  const [
    productsCount,
    collectiveReqsCount,
    collectiveBatchesCount,
    slotsCount,
    bookingsCount,
    qaasCount,
    wholesaleOppsCount,
    contractsCount,
  ] = await prisma.$transaction([
    prisma.standardizedProduct.count(),
    prisma.collectiveRequest.count(),
    prisma.collectiveBatch.count(),
    prisma.capacitySlot.count({ where: { slotType: "AVAILABLE" } }),
    prisma.capacityBooking.count({ where: { status: { in: ["RESERVED", "CONFIRMED"] } } }),
    prisma.qaasInspectionRequest.count(),
    prisma.wholesaleOpportunity.count(),
    prisma.wholesaleContract.count(),
  ]);

  const modules = [
    {
      href: "/admin/ecosystem/collective",
      title: isAr ? "الإنتاج التعاوني (Collective Production)" : "Collective Production",
      desc: isAr
        ? "تجميع الطلبات المتوافقة بدرجة مطابقة 0–100 مع عزل كامل للالتزامات المالية لكل عميل."
        : "Weighted compatibility matching (0–100) with isolated customer pricing.",
      stat: `${collectiveReqsCount} ${isAr ? "طلب" : "reqs"} · ${collectiveBatchesCount} ${isAr ? "دفعة" : "batches"}`,
      icon: Boxes,
    },
    {
      href: "/admin/ecosystem/capacity",
      title: isAr ? "حجز الطاقة الإنتاجية (Capacity Booking)" : "Capacity Booking",
      desc: isAr
        ? "إدارة خطوط وأقسام المصانع، تقويم السعة، وحجوزات آمنة تمنع الازدواجية."
        : "Resource-level factory slots and concurrency-safe booking reservations.",
      stat: `${slotsCount} ${isAr ? "فترة متاحة" : "slots"} · ${bookingsCount} ${isAr ? "حجز نشط" : "active"}`,
      icon: CalendarClock,
    },
    {
      href: "/admin/ecosystem/products",
      title: isAr ? "مكتبة المنتجات القياسية (Product Library)" : "Product Library",
      desc: isAr
        ? "مواصفات تصنيع مهيكلة، إدارة إصدارات (Versioning)، وحاسبة تكلفة ديناميكية."
        : "Structured specs, version history, and BigInt cost estimation.",
      stat: `${productsCount} ${isAr ? "منتج قياسي" : "products"}`,
      icon: BookOpen,
    },
    {
      href: "/admin/ecosystem/qaas",
      title: isAr ? "الجودة كخدمة (Quality as a Service)" : "Quality as a Service",
      desc: isAr
        ? "فحص جودة مستقل للأوردرات الداخلية والخارجية، دليل مفتشين، وتقارير رقمية."
        : "Independent inspections for internal or external orders with scoring.",
      stat: `${qaasCount} ${isAr ? "طلب فحص" : "requests"}`,
      icon: ShieldCheck,
    },
    {
      href: "/admin/ecosystem/wholesale",
      title: isAr ? "عقود الطلب بالجملة (Wholesale Demand)" : "Wholesale Demand Contracts",
      desc: isAr
        ? "تجميع طلبات الجملة الحقيقية وعقود فردية مستقلة لكل مشترٍ قبل بدء الإنتاج."
        : "B2B demand thresholds and isolated individual buyer contracts.",
      stat: `${wholesaleOppsCount} ${isAr ? "فرصة" : "opps"} · ${contractsCount} ${isAr ? "عقد" : "contracts"}`,
      icon: Handshake,
    },
  ];

  return (
    <div className="space-y-6">
      <header className="rounded-2xl bg-navy p-5 text-mist sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-lime text-navy">
            <Network className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[11px] font-bold tracking-wide text-lime">
              MADAR INDUSTRIAL ECOSYSTEM
            </p>
            <h1 className="text-xl font-bold sm:text-2xl">
              {isAr
                ? "منظومة التجارة والتصنيع الصناعي الموحّدة"
                : "Unified Industrial Commerce & Production Ecosystem"}
            </h1>
            <p className="mt-1 text-xs text-mist/80">
              {isAr
                ? "الأنظمة الخمسة متصلة مباشرة بنفس قاعدة البيانات والأوردرات والمصانع والعملاء."
                : "All five systems share MADAR's unified database, orders, factories, and customers."}
            </p>
          </div>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {modules.map((m) => {
          const Icon = m.icon;
          return (
            <Link
              key={m.href}
              href={m.href}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-navy/10 bg-white p-5 transition-colors hover:border-navy/40"
            >
              <div className="space-y-2.5">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-navy text-lime">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="text-base font-bold text-navy">{m.title}</h2>
                <p className="text-xs leading-relaxed text-muted-foreground">{m.desc}</p>
              </div>
              <p className="rounded-lg bg-mist/60 px-3 py-2 text-xs font-bold text-navy">
                {m.stat}
              </p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
