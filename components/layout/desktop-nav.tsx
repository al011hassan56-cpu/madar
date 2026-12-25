"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getDataSaverEnabled, onOfflineChange } from "@/lib/offline/store";
import { cn } from "@/lib/utils";

export type DesktopNavItem = {
  href: string;
  label: string;
  emphasis?: boolean;
};

export function DesktopNav({ items }: { items: DesktopNavItem[] }) {
  const pathname = usePathname();
  const [dataSaver, setDataSaver] = useState(false);

  useEffect(() => {
    setDataSaver(getDataSaverEnabled());
    return onOfflineChange(() => setDataSaver(getDataSaverEnabled()));
  }, []);

  return (
    <nav
      className="hidden items-center gap-1 md:flex"
      aria-label="Main navigation"
    >
      {items.map((item) => {
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : pathname === item.href || pathname.startsWith(item.href + "/");

        return (
          <Link
            key={item.href}
            href={item.href}
            prefetch={dataSaver ? false : undefined}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "rounded-lg px-3 py-2 text-sm transition-colors",
              isActive
                ? "bg-navy text-lime font-semibold"
                : item.emphasis
                  ? "font-medium text-navy hover:bg-navy/5"
                  : "text-navy hover:bg-navy/5",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
