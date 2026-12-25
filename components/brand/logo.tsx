import Image from "next/image";
import { cn } from "@/lib/utils";

type LogoProps = {
  /** الخلفية الحالية: الكحلي يستخدم الشعار الداكن، والأبيض يستخدم الشعار الفاتح */
  surface: "light" | "dark";
  className?: string;
  priority?: boolean;
};

const LOGO_SOURCES = {
  light: { src: "/brand/madar_logo_primary.png", width: 600, height: 240 },
  dark: { src: "/brand/madar_logo_dark.png", width: 600, height: 240 },
} as const;

export function Logo({ surface, className, priority = false }: LogoProps) {
  const source = surface === "dark" ? LOGO_SOURCES.dark : LOGO_SOURCES.light;
  return (
    <Image
      src={source.src}
      alt="مدار MADAR"
      width={source.width}
      height={source.height}
      priority={priority}
      className={cn("h-auto w-auto max-h-12 object-contain", className)}
    />
  );
}
