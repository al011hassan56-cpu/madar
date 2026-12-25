import Link from "next/link";
import {
  Activity,
  BarChart3,
  Bell,
  BookOpenText,
  Briefcase,
  Building2,
  ClipboardList,
  Compass,
  Factory,
  Globe,
  Landmark,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  Lock,
  LogOut,
  Network,
  PlusCircle,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
} from "lucide-react";
import { AdminMobileNav } from "@/components/admin/admin-mobile-nav";
import { Logo } from "@/components/brand/logo";
import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import type { SessionUser } from "@/lib/auth";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { getRoleLabel, type PermissionSet } from "@/lib/permissions";
import { logoutAction } from "@/server/actions/auth";
import { LogoutForm } from "@/components/auth/logout-form";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  visible: boolean;
};

export function AdminShell({
  user,
  permissions,
  unreadNotifications,
  locale,
  t,
  children,
}: {
  user: SessionUser;
  permissions: PermissionSet;
  unreadNotifications: number;
  locale: Locale;
  t: Dictionary;
  children: React.ReactNode;
}) {
  const isAr = locale === "ar";
  const roleLabel = getRoleLabel(user.role, locale);
  const showFactoryPortal = [
    "SUPER_ADMIN",
    "ADMIN",
    "OPERATIONS_MANAGER",
    "QUALITY_CONTROL",
    "FACTORY_MANAGER",
  ].includes(user.role);
  const items: NavItem[] = [
    { href: "/admin", label: isAr ? "لوحة المؤشرات" : "Overview", icon: LayoutDashboard, visible: permissions.canView },
    { href: "/admin/control-center", label: isAr ? "Control Center" : "Control Center", icon: LayoutGrid, visible: permissions.canView },
    { href: "/admin/control-room", label: isAr ? "ORDER CONTROL CENTER" : "ORDER CONTROL CENTER", icon: SlidersHorizontal, visible: permissions.canView },
    { href: "/admin/ecosystem", label: isAr ? "منظومة MADAR" : "Ecosystem Hub", icon: Network, visible: permissions.canView },
    { href: "/admin/trade", label: isAr ? "MADAR Trade" : "MADAR Trade", icon: Briefcase, visible: permissions.canView },
    { href: "/admin/production/factories", label: isAr ? "المصانع والورش" : "Factories Network", icon: Building2, visible: permissions.canView },
    { href: "/admin/bi", label: isAr ? "تحليلات CEO (BI)" : "CEO BI Analytics", icon: BarChart3, visible: user.role === "SUPER_ADMIN" },
    { href: "/admin/intelligence", label: isAr ? "Customer Intelligence" : "Customer Intelligence", icon: Compass, visible: permissions.canView },
    { href: "/admin/orders", label: isAr ? "إدارة الأوردرات" : "Orders", icon: ClipboardList, visible: permissions.canView },
    { href: "/admin/participations", label: isAr ? "طلبات المشاركة" : "Participations", icon: Users, visible: permissions.canView },
    { href: "/admin/orders/new", label: isAr ? "إنشاء أوردر" : "New Order", icon: PlusCircle, visible: permissions.canCreate },
    { href: "/admin/ai-orders", label: isAr ? "AI Order Center" : "AI Order Center", icon: Sparkles, visible: permissions.canCreate },
    { href: "/admin/production", label: isAr ? "متابعة الإنتاج" : "Production", icon: Factory, visible: permissions.canView },
    { href: "/admin/factory", label: isAr ? "لوحة المصنع" : "Factory Portal", icon: Layers, visible: showFactoryPortal },
    { href: "/admin/quality", label: isAr ? "الجودة والتسليم" : "QC & Delivery", icon: ShieldCheck, visible: permissions.canView },
    { href: "/admin/finance", label: isAr ? "السجلات المالية" : "Financial Records", icon: Landmark, visible: permissions.canViewMoney },
    { href: "/admin/users", label: isAr ? "المستخدمون والصلاحيات" : "Users & Roles", icon: Users, visible: permissions.canManageUser },
    {
      href: "/admin/terminology",
      label: isAr ? "مساعد المصطلحات (CEO)" : "Terminology Assistant",
      icon: BookOpenText,
      visible: user.role === "SUPER_ADMIN",
    },
    {
      href: "/admin/security",
      label: isAr ? "الأمان وصحة النظام" : "Security & Health",
      icon: Lock,
      visible: user.role === "SUPER_ADMIN",
    },
    {
      href: "/admin/activity",
      label: isAr ? "الإشعارات والسجل" : "Activity & Alerts",
      icon: Activity,
      badge: unreadNotifications > 0 ? unreadNotifications : undefined,
      visible: permissions.canView,
    },
  ].filter((item) => item.visible);

  return (
    <div className="flex min-h-dvh overflow-x-clip bg-mist/40 print:bg-white">
      <aside className="hidden w-64 shrink-0 flex-col bg-navy text-mist lg:flex print:hidden">
        <div className="flex h-16 items-center border-b border-mist/10 px-5">
          <Link href="/admin" aria-label={t.brand}>
            <Logo surface="dark" className="max-h-9" priority />
          </Link>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Admin sidebar">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-mist/85 transition-colors hover:bg-mist/10 hover:text-lime"
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {item.badge ? (
                  <span className="rounded-full bg-lime px-2 py-0.5 text-[11px] font-bold text-navy">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-mist/10 p-4 text-xs">
          <div>
            <p className="font-bold text-mist">{user.name}</p>
            <p className="text-lime">{roleLabel}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-mist/20 px-2.5 py-1.5 text-mist/80 hover:bg-mist/10"
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isAr ? "الموقع" : "Site"}</span>
            </Link>
            <LogoutForm action={logoutAction} className="flex-1">
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-mist/20 px-2.5 py-1.5 text-mist/80 hover:bg-mist/10"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isAr ? "خروج" : "Logout"}</span>
              </button>
            </LogoutForm>
          </div>
          <p className="pt-1 text-center text-[11px] text-mist/50">
            مدار BY TEXLINK
          </p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-navy/10 bg-white/95 pt-safe backdrop-blur print:hidden">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <Link href="/admin" className="shrink-0 lg:hidden">
                <Logo surface="light" className="max-h-8" />
              </Link>
              <div className="hidden min-w-0 sm:block">
                <p className="truncate text-sm font-bold text-navy">
                  {isAr ? "مركز إدارة الإنتاج والأوردرات" : "Operations & Order Control Center"}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {roleLabel} · {user.name}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Link
                href="/admin/activity"
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-navy/15 text-navy hover:bg-navy/5"
                aria-label={isAr ? "الإشعارات" : "Notifications"}
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadNotifications > 0 ? (
                  <span className="absolute -end-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-lime px-1 text-[10px] font-bold text-navy">
                    {unreadNotifications}
                  </span>
                ) : null}
              </Link>
              <LocaleSwitcher current={locale} label={t.locale.switchTo} />
              <AdminMobileNav
                userName={user.name}
                roleLabel={roleLabel}
                isCeo={user.role === "SUPER_ADMIN"}
                showFactoryPortal={showFactoryPortal}
                permissions={permissions}
                unreadNotifications={unreadNotifications}
                locale={locale}
              />
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 pb-24 sm:p-6 lg:p-8 lg:pb-8 print:p-0">
          {children}
        </main>
      </div>
    </div>
  );
}
