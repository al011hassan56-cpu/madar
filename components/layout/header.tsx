import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";

type HeaderProps = {
  t: Dictionary;
  locale: Locale;
};

export function Header({ t, locale }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-navy/10 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" aria-label={t.brand} className="shrink-0">
          <Logo surface="light" className="max-h-9" priority />
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          <Link href="/" className="rounded-lg px-3 py-2 text-sm text-navy hover:bg-navy/5">
            {t.nav.home}
          </Link>
          <Link href="/orders" className="rounded-lg px-3 py-2 text-sm text-navy hover:bg-navy/5">
            {t.nav.orders}
          </Link>
          <Link href="/faq" className="rounded-lg px-3 py-2 text-sm text-navy hover:bg-navy/5">
            {t.nav.faq}
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <LocaleSwitcher current={locale} label={t.locale.switchTo} />
          <Link href="/auth/login">
            <Button variant="outline" size="sm">
              {t.nav.login}
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
