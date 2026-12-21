import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { getDictionary } from "@/lib/i18n/server";
import { listPublishedFaqs } from "@/server/services/faq.service";

export const dynamic = "force-dynamic";

export default async function FaqPage() {
  const [{ locale, t }, { items }] = await Promise.all([
    getDictionary(),
    listPublishedFaqs(),
  ]);

  return (
    <PageShell locale={locale} t={t}>
      <section className="bg-navy text-mist">
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
          <h1 className="text-3xl font-bold">{t.faq.title}</h1>
          <p className="mt-2 text-sm text-mist/80 sm:text-base">
            {t.faq.subtitle}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="space-y-3">
          {items.map((item, idx) => (
            <details
              key={item.id}
              open={idx === 0}
              className="group rounded-xl border border-navy/10 bg-white open:border-navy/30"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-bold text-navy sm:text-base">
                <span>{locale === "ar" ? item.questionAr : item.questionEn}</span>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-navy/60 transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div className="border-t border-navy/10 px-5 py-4 text-sm leading-relaxed text-muted-foreground">
                {locale === "ar" ? item.answerAr : item.answerEn}
              </div>
            </details>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-navy p-6 text-mist">
          <p className="text-sm font-medium">{t.home.title}</p>
          <Link href="/orders">
            <Button variant="accent" size="sm">
              {t.nav.orders}
            </Button>
          </Link>
        </div>
      </section>
    </PageShell>
  );
}
