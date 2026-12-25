import Link from "next/link";
import { LogOut } from "lucide-react";
import { LogoutForm } from "@/components/auth/logout-form";
import { Logo } from "@/components/brand/logo";
import { DesktopNav, type DesktopNavItem } from "@/components/layout/desktop-nav";
import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import { MobileMenuDrawer } from "@/components/layout/mobile-nav";
import { Button } from "@/components/ui/button";
import { getCurrentUser, isAdminRole } from "@/lib/auth";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { getRoleLabel } from "@/lib/permissions";
import { logoutAction } from "@/server/actions/auth";

type HeaderProps = {
  t: Dictionary;
  locale: Locale;
};

export async function Header({ t, locale }: HeaderProps) {
  const user = await getCurrentUser();
  const showAdmin = user ? isAdminRole(user.role) : false;

  const mobileLabels = {
    home: t.nav.home,
    orders: t.nav.orders,
    brandBuilding: t.nav.brandBuilding,
    faq: t.nav.faq,
    dashboard: t.nav.dashboard,
    attendance: t.nav.attendance,
    admin: t.nav.admin,
    login: t.nav.login,
    register: t.nav.register,
    logout: t.nav.logout,
    switchTo: t.locale.switchTo,
    menu: locale === "ar" ? "فتح القائمة" : "Open menu",
    close: locale === "ar" ? "إغلاق القائمة" : "Close menu",
  };

  const desktopItems: DesktopNavItem[] = [
    { href: "/", label: t.nav.home },
    { href: "/trade", label: "MADAR Trade" },
    { href: "/request-manufacturing", label: locale === "ar" ? "طلب تصنيع" : "Request Order" },
    { href: "/brand-building", label: t.nav.brandBuilding },
    { href: "/factories", label: locale === "ar" ? "شبكة المصانع" : "Factories" },
    { href: "/faq", label: t.nav.faq },
    ...(user ? [{ href: "/dashboard", label: t.nav.dashboard }] : []),
    ...(showAdmin ? [{ href: "/admin", label: t.nav.admin, emphasis: true }] : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-navy/10 bg-white/95 pt-safe backdrop-blur print:hidden">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" aria-label={t.brand} className="shrink-0">
          <Logo surface="light" className="max-h-9" priority />
        </Link>

        <DesktopNav items={desktopItems} />

        <div className="flex items-center gap-2">
          <div className="hidden md:flex md:items-center md:gap-2">
            <LocaleSwitcher current={locale} label={t.locale.switchTo} />
            {user ? (
              <LogoutForm action={logoutAction}>
                <Button type="submit" variant="outline" size="sm">
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>{t.nav.logout}</span>
                </Button>
              </LogoutForm>
            ) : (
              <Link href="/auth/login">
                <Button variant="outline" size="sm">
                  {t.nav.login}
                </Button>
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <LocaleSwitcher current={locale} label={t.locale.switchTo} />
            <MobileMenuDrawer
              locale={locale}
              labels={mobileLabels}
              user={
                user
                  ? { name: user.name, roleLabel: getRoleLabel(user.role, locale) }
                  : null
              }
              showAdmin={showAdmin}
            />
          </div>
        </div>
      </div>
    </header>
  );
}
