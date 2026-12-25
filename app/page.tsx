import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Boxes,
  Briefcase,
  Building2,
  ClipboardList,
  Factory,
  LifeBuoy,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { Logo } from "@/components/brand/logo";
import { OrderCard } from "@/components/orders/order-card";
import { Button } from "@/components/ui/button";
import { getDictionary } from "@/lib/i18n/server";
import { MADAR_WHATSAPP_NUMBER } from "@/lib/whatsapp";
import { listActiveOrders } from "@/server/services/order.service";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [{ locale, t }, activeOrdersResult] = await Promise.all([
    getDictionary(),
    listActiveOrders(),
  ]);

  const isAr = locale === "ar";
  const activeOrders = activeOrdersResult.ok ? activeOrdersResult.data : [];
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  const services = [
    {
      href: "/trade",
      title: "MADAR Trade",
      desc: isAr
        ? "استقبال وإدارة طلبات البيع والتصنيع والطلبات التجارية."
        : "Receive and manage commercial sales & manufacturing requests.",
      icon: Briefcase,
    },
    {
      href: "/orders",
      title: "MADAR Production",
      desc: isAr
        ? "تنسيق وإدارة تنفيذ أوامر التصنيع ومراحل الإنتاج."
        : "Coordinate production orders and monitor execution stages.",
      icon: Factory,
    },
    {
      href: "/brand-building",
      title: isAr ? "تأسيس البراندات" : "Brand Establishment",
      desc: isAr
        ? "باقة متكاملة بـ 5,000 جنيه لإطلاق براند ملابسك بهوية واضحة ونظام جاهز."
        : "Complete brand establishment package starting at 5,000 EGP.",
      icon: Sparkles,
      badge: isAr ? "5,000 جنيه" : "5,000 EGP",
    },
    {
      href: "/factories",
      title: isAr ? "شبكة المصانع والورش" : "Factories Network",
      desc: isAr
        ? "التعرف على قدرات وتخصصات شبكة التصنيع والخدمات المتاحة."
        : "Explore capabilities and specialties of vetted factories.",
      icon: Building2,
    },
    {
      href: "/trade",
      title: "Collective Production",
      desc: isAr
        ? "تجميع الطلبات المتشابهة وتنسيق تنفيذها بشكل مشترك عند توافق المواصفات."
        : "Coordinate compatible requests into shared runs when specs align.",
      icon: Boxes,
    },
    {
      href: "/request-manufacturing",
      title: "MADAR Support",
      desc: isAr
        ? "مساعدة العملاء في رحلة الطلب والتصنيع والتواصل المباشر."
        : "Dedicated support throughout your inquiry and production journey.",
      icon: LifeBuoy,
    },
  ];

  const steps = isAr
    ? [
        "تقديم طلب أو اختيار أوردر",
        "مراجعة التفاصيل والمواصفات",
        "تحديد التكلفة والاتفاق",
        "اعتماد الطلب",
        "بدء التنفيذ",
        "متابعة مراحل الإنتاج",
        "الجودة والتسليم",
      ]
    : [
        "Submit request or pick an order",
        "Review specs & details",
        "Confirm costing & agreement",
        "Approve the order",
        "Start manufacturing",
        "Track production stages",
        "Quality check & delivery",
      ];

  const trustPoints = isAr
    ? [
        "عرض تكلفة تفصيلي قبل اعتماد الطلب",
        "توثيق الاتفاقات والمواصفات الفنية",
        "متابعة مراحل الإنتاج ببيانات فعلية",
        "توثيق التعديلات والموافقات بسجل واضح",
        "تقارير الجودة والتسليم داخل غرفة قيادة الأوردر",
      ]
    : [
        "Itemized cost breakdown before approval",
        "Documented agreements & technical specs",
        "Stage-by-stage tracking backed by real data",
        "Logged change requests & client approvals",
        "Quality & delivery reports in the Control Room",
      ];

  return (
    <div className="flex min-h-dvh flex-col">
      <Header t={t} locale={locale} />

      <main className="flex-1">
        {/* A. Hero */}
        <section className="bg-navy text-navy-foreground">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-2 md:items-center md:py-24">
            <div className="flex flex-col gap-6">
              <Logo surface="dark" className="max-h-16" />
              <h1 className="text-3xl font-bold leading-tight text-mist sm:text-4xl">
                {isAr
                  ? "من فكرة المنتج إلى التصنيع والتسليم، ندير لك رحلة الإنتاج."
                  : "From product idea to manufacturing and delivery, we manage your production journey."}
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-mist/80">
                {isAr
                  ? "منصة تربط أصحاب البراندات والتجار بالمصانع والورش، وتساعدك على إدارة أوردرات التصنيع ومتابعة مراحل التنفيذ بتفاصيل واضحة."
                  : "Connecting brands and buyers with vetted factories to manage orders and track execution with full operational clarity."}
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href="/orders">
                  <Button variant="accent" size="lg" className="font-bold">
                    {isAr ? "استكشف الأوردرات" : "Explore Orders"}
                  </Button>
                </Link>
                <Link href="/request-manufacturing">
                  <Button variant="outline" size="lg" className="border-mist/35 text-mist hover:bg-mist/10">
                    {isAr ? "اطلب تصنيع منتجك" : "Request Manufacturing"}
                  </Button>
                </Link>
                <Link href="/brand-building">
                  <Button variant="ghost" size="lg" className="text-lime hover:bg-mist/10 hover:text-lime">
                    {isAr ? "ابدأ تأسيس براندك" : "Start Your Brand"}
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* B. MADAR Services */}
        <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-navy sm:text-2xl">
              {isAr ? "خدمات مدار المتكاملة" : "MADAR Services"}
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => {
              const Icon = s.icon;
              return (
                <Link
                  key={s.title}
                  href={s.href}
                  className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-navy/10 bg-white p-5 transition-shadow hover:shadow-md"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy text-lime">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      {s.badge ? (
                        <span className="rounded-full bg-lime px-2.5 py-0.5 text-[11px] font-bold text-navy">
                          {s.badge}
                        </span>
                      ) : null}
                    </div>
                    <h3 className="text-base font-bold text-navy">{s.title}</h3>
                    <p className="text-xs leading-relaxed text-muted-foreground">{s.desc}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-navy">
                    <span>{isAr ? "استكشف" : "Explore"}</span>
                    <ArrowIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* C. Available Orders */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-xl font-bold text-navy sm:text-2xl">
              <ClipboardList className="h-5 w-5" aria-hidden="true" />
              {isAr ? "الأوردرات المتاحة حالياً" : "Available Orders"}
            </h2>
            <Link href="/orders" className="text-xs font-bold text-navy underline underline-offset-4">
              {isAr ? "عرض كل الأوردرات" : "View all orders"}
            </Link>
          </div>
          {activeOrders.length === 0 ? (
            <div className="rounded-xl border border-dashed border-navy/20 p-10 text-center text-sm text-muted-foreground">
              {t.home.empty}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {activeOrders.map((order) => (
                <OrderCard key={order.id} order={order} locale={locale} t={t} />
              ))}
            </div>
          )}
        </section>

        {/* D. How MADAR Works */}
        <section className="border-y border-navy/10 bg-mist/40 py-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="mb-6 text-xl font-bold text-navy sm:text-2xl">
              {isAr ? "كيف تعمل MADAR؟" : "How MADAR Works"}
            </h2>
            <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step, idx) => (
                <li key={step} className="flex items-start gap-3 rounded-2xl border border-navy/10 bg-white p-4 text-xs">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy font-bold text-lime">
                    {idx + 1}
                  </span>
                  <span className="pt-1 font-semibold text-navy">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* E. Transparency & Trust */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="rounded-2xl border border-navy/10 bg-white p-6 sm:p-8">
            <div className="mb-5 flex items-center gap-2.5">
              <ShieldCheck className="h-6 w-6 text-navy" aria-hidden="true" />
              <h2 className="text-xl font-bold text-navy">
                {isAr ? "الشفافية وتوثيق العمليات" : "Transparency & Operational Trust"}
              </h2>
            </div>
            <ul className="grid gap-3 text-sm sm:grid-cols-2">
              {trustPoints.map((tp) => (
                <li key={tp} className="flex items-center gap-2.5 rounded-xl bg-mist/50 px-4 py-3 font-medium text-navy">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-lime" />
                  <span>{tp}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* G. Final CTA */}
        <section className="bg-navy text-mist">
          <div className="mx-auto flex max-w-4xl flex-col items-center gap-5 px-4 py-16 text-center sm:px-6">
            <h2 className="text-2xl font-bold sm:text-3xl">
              {isAr ? "جاهز تبدأ أوردر التصنيع؟" : "Ready to start your manufacturing order?"}
            </h2>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/request-manufacturing">
                <Button variant="accent" size="lg" className="font-bold">
                  {isAr ? "ابدأ طلبك" : "Start Your Request"}
                </Button>
              </Link>
              <a
                href={`https://wa.me/${MADAR_WHATSAPP_NUMBER}?text=${encodeURIComponent("مرحباً MADAR، أرغب في الاستفسار عن بدء أوردر تصنيع.")}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="outline" size="lg" className="border-mist/35 text-mist hover:bg-mist/10">
                  {isAr ? "تواصل مع MADAR" : "Contact MADAR"}
                </Button>
              </a>
            </div>
          </div>
        </section>
      </main>

      <Footer t={t} year={new Date().getFullYear()} />
    </div>
  );
}
