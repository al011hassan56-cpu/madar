import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "مدار MADAR",
    short_name: "مدار",
    description: "منصة تشغيل الإنتاج والمشاركة في الأوردرات",
    start_url: "/",
    display: "standalone",
    background_color: "#F4F3EE",
    theme_color: "#14233A",
    lang: "ar",
    icons: [
      {
        src: "/brand/madar_app_icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
