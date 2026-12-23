import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "MADAR | مدار",
    short_name: "مدار",
    description: "منصة تشغيل الإنتاج والمشاركة في الأوردرات وتأسيس البراندات",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#14233A",
    theme_color: "#14233A",
    lang: "ar",
    dir: "rtl",
    categories: ["business", "productivity"],
    icons: [
      {
        src: "/brand/madar_app_icon_192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/brand/madar_app_icon_512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/brand/madar_app_icon_512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "الأوردرات",
        short_name: "الأوردرات",
        url: "/orders",
        icons: [{ src: "/brand/madar_app_icon_192.png", sizes: "192x192" }],
      },
      {
        name: "تأسيس البراندات",
        short_name: "البراندات",
        url: "/brand-building",
        icons: [{ src: "/brand/madar_app_icon_192.png", sizes: "192x192" }],
      },
      {
        name: "لوحة التحكم",
        short_name: "لوحتي",
        url: "/dashboard",
        icons: [{ src: "/brand/madar_app_icon_192.png", sizes: "192x192" }],
      },
    ],
  };
}
