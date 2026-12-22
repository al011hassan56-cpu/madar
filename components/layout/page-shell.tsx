import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { MobileBottomNav } from "@/components/layout/mobile-nav";
import { getCurrentUser, isAdminRole } from "@/lib/auth";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";

type PageShellProps = {
  locale: Locale;
  t: Dictionary;
  children: React.ReactNode;
};

export async function PageShell({ locale, t, children }: PageShellProps) {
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

  return (
    <div className="flex min-h-dvh flex-col bg-mist/40 overflow-x-clip">
      <Header t={t} locale={locale} />
      <main className="flex-1">{children}</main>
      <div className="pb-16 md:pb-0">
        <Footer t={t} year={new Date().getFullYear()} />
      </div>
      <MobileBottomNav
        labels={mobileLabels}
        isLoggedIn={Boolean(user)}
        showAdmin={showAdmin}
      />
    </div>
  );
}
