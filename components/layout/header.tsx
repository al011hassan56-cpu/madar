import Link from "next/link";
import { LogOut } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import { Button } from "@/components/ui/button";
import { getCurrentUser, isAdminRole } from "@/lib/auth";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { logoutAction } from "@/server/actions/auth";

type HeaderProps = {
  t: Dictionary;
  locale: Locale;
};

export async function Header({ t, locale }: HeaderProps) {
  const user = await getCurrentUser();
  const showAdmin = user ? isAdminRole(user.role) : false;

  return (
    <header className="sticky top-0 z-40 border-b border-navy/10 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" aria-label={t.brand} className="shrink-0">
          <Logo surface="light" className="max-h-9" priority />
        </Link>

        <nav
          className="hidden items-center gap-1 md:flex"
          aria-label="Main navigation"
        >
          <Link
            href="/"
            className="rounded-lg px-3 py-2 text-sm text-navy transition-colors hover:bg-navy/5"
          >
            {t.nav.home}
          </Link>
          <Link
            href="/orders"
            className="rounded-lg px-3 py-2 text-sm text-navy transition-colors hover:bg-navy/5"
          >
            {t.nav.orders}
          </Link>
          <Link
            href="/faq"
            className="rounded-lg px-3 py-2 text-sm text-navy transition-colors hover:bg-navy/5"
          >
            {t.nav.faq}
          </Link>
          {user ? (
            <Link
              href="/dashboard"
              className="rounded-lg px-3 py-2 text-sm text-navy transition-colors hover:bg-navy/5"
            >
              {t.nav.dashboard}
            </Link>
          ) : null}
          {showAdmin ? (
            <Link
              href="/admin"
              className="rounded-lg px-3 py-2 text-sm font-medium text-navy transition-colors hover:bg-navy/5"
            >
              {t.nav.admin}
            </Link>
          ) : null}
        </nav>

        <div className="flex items-center gap-2">
          <LocaleSwitcher current={locale} label={t.locale.switchTo} />
          {user ? (
            <form action={logoutAction}>
              <Button type="submit" variant="outline" size="sm">
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">{t.nav.logout}</span>
              </Button>
            </form>
          ) : (
            <Link href="/auth/login">
              <Button variant="outline" size="sm">
                {t.nav.login}
              </Button>
            </Link>
          )}
        </div>
      </div>

      <nav
        className="flex items-center gap-1 overflow-x-auto border-t border-navy/10 px-4 py-1.5 md:hidden"
        aria-label="Mobile navigation"
      >
        <Link
          href="/"
          className="shrink-0 rounded-md px-2.5 py-1 text-xs font-medium text-navy hover:bg-navy/5"
        >
          {t.nav.home}
        </Link>
        <Link
          href="/orders"
          className="shrink-0 rounded-md px-2.5 py-1 text-xs font-medium text-navy hover:bg-navy/5"
        >
          {t.nav.orders}
        </Link>
        <Link
          href="/faq"
          className="shrink-0 rounded-md px-2.5 py-1 text-xs font-medium text-navy hover:bg-navy/5"
        >
          {t.nav.faq}
        </Link>
        {user ? (
          <Link
            href="/dashboard"
            className="shrink-0 rounded-md px-2.5 py-1 text-xs font-medium text-navy hover:bg-navy/5"
          >
            {t.nav.dashboard}
          </Link>
        ) : null}
        {showAdmin ? (
          <Link
            href="/admin"
            className="shrink-0 rounded-md px-2.5 py-1 text-xs font-medium text-navy hover:bg-navy/5"
          >
            {t.nav.admin}
          </Link>
        ) : null}
      </nav>
    </header>
  );
}
