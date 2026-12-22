import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  HeartHandshake,
  Info,
  MessageCircle,
  Palette,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { getDictionary } from "@/lib/i18n/server";
import {
  BRAND_BUILDING_CONSULT_MESSAGE,
  BRAND_BUILDING_START_MESSAGE,
  buildWhatsAppUrl,
} from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: {
    absolute: "تأسيس البراندات | MADAR",
  },
  description:
    "أسّس براند ملابسك بالكامل بـ 5,000 جنيه: أصول البراند، المعنى ما وراء البراند، وتجربة العميل الكاملة. التصنيع يبدأ بعدها بشكل منفصل من أول 10 قطع.",
};

export const dynamic = "force-dynamic";

const PILLARS = [
  {
    key: "assets",
    title: "أصول البراند",
    subtitle: "Brand Assets",
    description:
      "نبني لك كل العناصر البصرية والصوتية اللي بتميز براندك وتخليه جاهز للظهور والبيع من أول يوم.",
    icon: Palette,
    items: [
      "فكرة البراند وتحديد التخصص.",
      "الهوية البصرية الكاملة (اللوجو والألوان).",
      "شخصية البراند (Brand Persona).",
      "شخصية مخترعة للبراند (Mascot).",
      "موسيقى / بصمة صوتية خاصة بالبراند.",
      "صور البراند وتصميم التغليف (Packaging).",
    ],
    tags: ["Logo & Colors", "Brand Persona", "Mascot", "Packaging"],
  },
  {
    key: "meaning",
    title: "المعنى ما وراء البراند",
    subtitle: "Brand Meaning",
    description:
      "صياغة القصة والرسالة اللي بتخلي العميل يشتري فكرة وهوية مش مجرد قماش، وتحميك من حرب الأسعار.",
    icon: Compass,
    items: [
      "صياغة قصة البراند (Brand Story).",
      "تحديد رسالة البراند (Brand Mission).",
      "التموضع في السوق (Brand Positioning).",
      "بناء رابط عاطفي حقيقي مع العميل (Emotional Connection).",
    ],
    tags: [
      "Brand Story",
      "Brand Mission",
      "Brand Positioning",
      "Emotional Connection",
    ],
  },
  {
    key: "experience",
    title: "التجربة",
    subtitle: "Customer Experience",
    description:
      "نحوّل كل نقطة تواصل مع عميلك لتجربة احترافية ثابتة تبني الثقة وتضاعف ولاء العملاء.",
    icon: HeartHandshake,
    items: [
      "تصميم رحلة العميل بالكامل.",
      "طريقة التعامل وأسلوب الرد على العملاء.",
      "نظام خدمة ما بعد البيع لبناء ولاء العميل.",
    ],
    tags: [
      "Customer Journey",
      "Customer Communication",
      "After-Sales Experience",
      "Customer Loyalty",
    ],
  },
] as const;

export default async function BrandBuildingPage() {
  const { locale, t } = await getDictionary();
  const BackIcon = locale === "ar" ? ArrowRight : ArrowLeft;
  const startWhatsappUrl = buildWhatsAppUrl(BRAND_BUILDING_START_MESSAGE);
  const consultWhatsappUrl = buildWhatsAppUrl(BRAND_BUILDING_CONSULT_MESSAGE);

  return (
    <PageShell locale={locale} t={t}>
      {/* A. Hero Section */}
      <section className="bg-navy text-mist">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
          <div className="max-w-3xl space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <Logo surface="dark" className="max-h-10" priority />
              <span className="inline-flex items-center rounded-full border border-lime/40 bg-lime/10 px-3.5 py-1 text-xs font-bold text-lime">
                باقة متكاملة · 5,000 جنيه
              </span>
            </div>

            <h1 className="text-3xl font-bold leading-snug text-mist sm:text-4xl lg:text-5xl">
              أسّس براند ملابسك بالكامل بـ 5,000 جنيه
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-mist/85 sm:text-lg">
              إحنا مش بنعمل لوجو وخلاص؛ بنبنيلك نظام براند كامل (أصول + معنى + تجربة) جاهز يشتغل ويبيع، وبعدها تقدر تبدأ التصنيع معانا من أول 10 قطع بس.
            </p>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
              <a
                href={startWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="ابدأ تأسيس براندك عبر واتساب"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-lime px-6 py-3 text-base font-bold text-navy transition-colors hover:bg-lime/90"
              >
                <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>ابدأ تأسيس براندك عبر واتساب</span>
              </a>

              <Link href="/orders">
                <Button
                  variant="outline"
                  size="lg"
                  className="min-h-[48px] w-full border-mist/30 text-mist hover:bg-mist/10 sm:w-auto"
                >
                  <BackIcon className="h-4 w-4" aria-hidden="true" />
                  <span>استعراض الأوردرات</span>
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* B. The Three Pillars */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
        <div className="mb-10 max-w-2xl space-y-2">
          <p className="text-xs font-bold tracking-wide text-navy/65">
            الركائز الثلاث لبناء براند متكامل
          </p>
          <h2 className="text-2xl font-bold text-navy sm:text-3xl">
            نظام براند كامل: أصول + معنى + تجربة
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <article
                key={pillar.key}
                className="flex h-full flex-col rounded-2xl border border-navy/10 bg-white p-6 transition-shadow hover:shadow-md"
              >
                <div className="mb-5 flex items-center justify-between gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy text-lime">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span
                    className="text-[11px] font-semibold uppercase tracking-wider text-navy/50"
                    dir="ltr"
                  >
                    {pillar.subtitle}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-navy">{pillar.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  {pillar.description}
                </p>

                <ul className="mt-5 flex-1 space-y-3 border-t border-navy/10 pt-5 text-sm text-navy">
                  {pillar.items.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-lime text-navy">
                        <Check className="h-3 w-3" aria-hidden="true" />
                      </span>
                      <span className="leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-5 flex flex-wrap gap-1.5 border-t border-navy/10 pt-4">
                  {pillar.tags.map((tag) => (
                    <span
                      key={tag}
                      dir="ltr"
                      className="rounded-full bg-mist px-2.5 py-1 text-[11px] font-medium text-navy/80"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </article>
            );
          })}
        </div>

        {/* C. Package Clarity Banner */}
        <div
          role="note"
          aria-label="توضيح باقة تأسيس البراندات"
          className="mt-10 flex flex-col gap-4 rounded-2xl border-2 border-navy/15 bg-white p-6 sm:flex-row sm:items-start"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy text-lime">
            <Info className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="space-y-2">
            <p className="text-sm font-bold text-navy sm:text-base leading-relaxed">
              باقة الـ 5,000 جنيه تشمل تأسيس البراند بالكامل (الأصول + المعنى + التجربة). تصنيع القطع الفعلية يبدأ بعدها بشكل منفصل بداية من 10 قطع حسب الخامة والموديل.
            </p>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-mist px-3 py-1 font-semibold text-navy">
                رسوم التأسيس: 5,000 جنيه (منفصلة عن التصنيع)
              </span>
              <span className="rounded-full bg-lime/35 px-3 py-1 font-bold text-navy">
                الحد الأدنى للتصنيع: 10 قطع
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* D. Bottom Conversion Section */}
      <section className="bg-navy text-mist">
        <div className="mx-auto max-w-4xl px-4 py-14 text-center sm:px-6 md:py-20">
          <h2 className="text-2xl font-bold leading-snug text-mist sm:text-3xl">
            جاهز تبدأ براندك صح من أول يوم؟
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-mist/80">
            ابدأ بفكرة واضحة، وهوية مميزة، وتجربة متكاملة لعملائك.
          </p>
          <div className="mt-7 flex justify-center">
            <a
              href={consultWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="احجز استشارة سريعة على واتساب"
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-lime px-7 py-3 text-base font-bold text-navy transition-colors hover:bg-lime/90 sm:w-auto"
            >
              <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>احجز استشارة سريعة على واتساب</span>
            </a>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
