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

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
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
