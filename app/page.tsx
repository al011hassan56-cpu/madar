import { ArrowLeft, ArrowRight, ClipboardList, Sparkles } from "lucide-react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { Logo } from "@/components/brand/logo";
import { OrderCard } from "@/components/orders/order-card";
import { Button } from "@/components/ui/button";
import { getDictionary } from "@/lib/i18n/server";
import { listActiveOrders } from "@/server/services/order.service";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [{ locale, t }, activeOrdersResult] = await Promise.all([
    getDictionary(),
    listActiveOrders(),
  ]);

  const activeOrders = activeOrdersResult.ok ? activeOrdersResult.data : [];
  const ArrowIcon = locale === "ar" ? ArrowLeft : ArrowRight;

  return (
    <div className="flex min-h-dvh flex-col">
      <Header t={t} locale={locale} />

      <main className="flex-1">
        <section className="bg-navy text-navy-foreground">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-2 md:items-center md:py-24">
            <div className="flex flex-col gap-6">
              <Logo surface="dark" className="max-h-16" />
              <h1 className="text-3xl font-bold leading-tight text-mist sm:text-4xl">
                {t.home.title}
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-mist/80">{t.home.body}</p>
              <div className="flex flex-wrap gap-3">
                <Link href="/orders">
                  <Button variant="accent" size="lg">
                    {t.nav.orders}
                  </Button>
                </Link>
                <Link href="/faq">
                  <Button variant="outline" size="lg" className="border-mist/30 text-mist hover:bg-mist/10">
                    {t.nav.faq}
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Core Services */}
        <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-navy sm:text-2xl">
              {locale === "ar" ? "خدمات مدار الأساسية" : "MADAR Core Services"}
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <article className="flex h-full flex-col rounded-2xl border border-navy/10 bg-white p-6 transition-shadow hover:shadow-md">
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy text-lime">
                  <ClipboardList className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold text-navy">
                  {locale === "ar" ? "الخدمة الأولى" : "Service 01"}
                </span>
              </div>
              <h3 className="mt-4 text-xl font-bold text-navy">
                {locale === "ar" ? "الأوردرات" : "Orders"}
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                {locale === "ar"
                  ? "تصفّح أوامر الإنتاج النشطة وتابع مراحل التنفيذ والتسليم واطلب المشاركة أو زيارة المصنع."
                  : "Browse active production orders, track execution roadmaps, and request participation or visits."}
              </p>
              <div className="mt-5">
                <Link href="/orders" className="inline-block w-full sm:w-auto">
                  <Button variant="primary" size="md" className="min-h-[44px] w-full sm:w-auto">
                    <span>{t.nav.orders}</span>
                    <ArrowIcon className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
              </div>
            </article>

            <article className="flex h-full flex-col rounded-2xl border border-navy/15 bg-navy p-6 text-mist transition-shadow hover:shadow-md">
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-lime text-navy">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="rounded-full border border-lime/40 bg-lime/10 px-3 py-1 text-xs font-bold text-lime">
                  5,000 جنيه
                </span>
              </div>
              <h3 className="mt-4 text-xl font-bold text-mist">
                تأسيس البراندات
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-mist/80">
                أسّس براند ملابسك من الصفر بهوية واضحة ونظام متكامل جاهز للانطلاق.
              </p>
              <div className="mt-5">
                <Link href="/brand-building" className="inline-block w-full sm:w-auto">
                  <Button variant="accent" size="md" className="min-h-[44px] w-full font-bold sm:w-auto">
                    <span>اكتشف الخدمة</span>
                    <ArrowIcon className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
              </div>
            </article>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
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
      </main>

      <Footer t={t} year={new Date().getFullYear()} />
    </div>
  );
}
