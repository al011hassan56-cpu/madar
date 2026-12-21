import type { Locale } from "./config";

export const dictionaries = {
  ar: {
    brand: "مدار",
    tagline: "منصة تشغيل الإنتاج والمشاركة في الأوردرات",
    nav: { home: "الرئيسية", orders: "الأوردرات", faq: "الأسئلة الشائعة", login: "تسجيل الدخول" },
    home: {
      title: "إنتاج منظم، وشفافية في كل مرحلة",
      body: "مدار منصة تربط الأوردرات بالمصانع وخطوط الإنتاج، وتعرض تقدم كل أوردر بأرقام حقيقية.",
      empty: "لا توجد أوردرات نشطة حالياً.",
    },
    footer: { rights: "جميع الحقوق محفوظة", by: "BY TEXLINK" },
    locale: { switchTo: "English" },
  },
  en: {
    brand: "MADAR",
    tagline: "Production operations and order participation",
    nav: { home: "Home", orders: "Orders", faq: "FAQ", login: "Sign in" },
    home: {
      title: "Structured production, full visibility at every stage",
      body: "MADAR connects orders with factories and production lines, and shows the progress of each order with real figures.",
      empty: "There are no active orders right now.",
    },
    footer: { rights: "All rights reserved", by: "BY TEXLINK" },
    locale: { switchTo: "العربية" },
  },
} as const;

export type Dictionary = (typeof dictionaries)[Locale];
