import type { Metadata, Viewport } from "next";
import { Inter, Tajawal } from "next/font/google";
import "./globals.css";
import { getDictionary } from "@/lib/i18n/server";
import { directionOf } from "@/lib/i18n/config";
import { env } from "@/lib/env";
import { PwaRegister } from "@/components/pwa/pwa-register";
import { NetworkStatusBar } from "@/components/pwa/network-status-bar";

const latin = Inter({
  subsets: ["latin"],
  variable: "--font-latin",
  display: "swap",
});

const arabic = Tajawal({
  subsets: ["arabic"],
  weight: ["400", "500", "700"],
  variable: "--font-arabic",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(env.APP_URL),
  title: {
    default: "مدار MADAR",
    template: "%s | مدار MADAR",
  },
  description: "منصة تشغيل الإنتاج والمشاركة في الأوردرات - مدار BY TEXLINK",
  applicationName: "مدار MADAR",
  icons: {
    icon: [
      { url: "/brand/madar_app_icon_192.png", sizes: "192x192", type: "image/png" },
      { url: "/brand/madar_app_icon_512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/brand/madar_app_icon_192.png",
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "مدار MADAR",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: "#14233A",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { locale } = await getDictionary();

  return (
    <html
      lang={locale}
      dir={directionOf(locale)}
      className={`${latin.variable} ${arabic.variable}`}
    >
      <body>
        {children}
        <NetworkStatusBar isAr={locale === "ar"} />
        <PwaRegister />
      </body>
    </html>
  );
}
