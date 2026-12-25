"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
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
  Menu,
  Network,
  PlusCircle,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import type { Locale } from "@/lib/i18n/config";
import type { PermissionSet } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/server/actions/auth";
import { clearPrivateOfflineData } from "@/lib/offline/store";

type Props = {
  userName: string;
  roleLabel: string;
  isCeo: boolean;
  showFactoryPortal: boolean;
  permissions: PermissionSet;
  unreadNotifications: number;
  locale: Locale;
};

export function AdminMobileNav({
  userName,
  roleLabel,
  isCeo,
  showFactoryPortal,
  permissions,
  unreadNotifications,
  locale,
}: Props) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const isAr = locale === "ar";

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const drawerItems = [
    { href: "/admin", label: isAr ? "لوحة المؤشرات" : "Overview", icon: LayoutDashboard, show: permissions.canView },
    { href: "/admin/control-center", label: isAr ? "Control Center" : "Control Center", icon: LayoutGrid, show: permissions.canView },
    { href: "/admin/control-room", label: isAr ? "ORDER CONTROL CENTER" : "ORDER CONTROL CENTER", icon: SlidersHorizontal, show: permissions.canView },
    { href: "/admin/ecosystem", label: isAr ? "منظومة MADAR" : "Ecosystem Hub", icon: Network, show: permissions.canView },
    { href: "/admin/trade", label: isAr ? "MADAR Trade" : "MADAR Trade", icon: Briefcase, show: permissions.canView },
    { href: "/admin/production/factories", label: isAr ? "المصانع والورش" : "Factories Network", icon: Building2, show: permissions.canView },
    { href: "/admin/bi", label: isAr ? "تحليلات CEO (BI)" : "CEO BI Analytics", icon: BarChart3, show: isCeo },
    { href: "/admin/intelligence", label: isAr ? "Customer Intelligence" : "Customer Intelligence", icon: Compass, show: permissions.canView },
    { href: "/admin/orders", label: isAr ? "إدارة الأوردرات" : "Orders", icon: ClipboardList, show: permissions.canView },
    { href: "/admin/participations", label: isAr ? "طلبات المشاركة" : "Participations", icon: Users, show: permissions.canView },
    { href: "/admin/orders/new", label: isAr ? "إنشاء أوردر جديد" : "New Order", icon: PlusCircle, show: permissions.canCreate },
    { href: "/admin/ai-orders", label: isAr ? "AI Order Center" : "AI Order Center", icon: Sparkles, show: permissions.canCreate },
    { href: "/admin/production", label: isAr ? "متابعة الإنتاج" : "Production", icon: Factory, show: permissions.canView },
    { href: "/admin/factory", label: isAr ? "لوحة المصنع" : "Factory Portal", icon: Layers, show: showFactoryPortal },
    { href: "/admin/quality", label: isAr ? "الجودة والتسليم" : "QC & Delivery", icon: ShieldCheck, show: permissions.canView },
    { href: "/admin/finance", label: isAr ? "السجلات المالية" : "Financial Records", icon: Landmark, show: permissions.canViewMoney },
    { href: "/admin/users", label: isAr ? "المستخدمون والصلاحيات" : "Users & Roles", icon: Users, show: permissions.canManageUser },
    { href: "/admin/terminology", label: isAr ? "مساعد المصطلحات (CEO)" : "Terminology Assistant", icon: BookOpenText, show: isCeo },
    { href: "/admin/security", label: isAr ? "الأمان وصحة النظام" : "Security & Health", icon: Lock, show: isCeo },
    { href: "/admin/activity", label: isAr ? "الإشعارات والسجل" : "Activity & Alerts", icon: Activity, badge: unreadNotifications, show: permissions.canView },
  ].filter((i) => i.show);

  const bottomItems = [
    { href: "/admin", label: isAr ? "المؤشرات" : "Home", icon: LayoutDashboard },
    { href: "/admin/orders", label: isAr ? "الأوردرات" : "Orders", icon: ClipboardList },
    { href: "/admin/production", label: isAr ? "الإنتاج" : "Prod.", icon: Factory },
    { href: "/admin/activity", label: isAr ? "التنبيهات" : "Alerts", icon: Activity, badge: unreadNotifications },
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={isAr ? "فتح قائمة الإدارة" : "Open admin menu"}
        className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-navy/15 bg-white text-navy hover:bg-navy/5 lg:hidden"
      >
        <Menu className="h-5 w-5" aria-hidden="true" />
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? "قائمة الإدارة" : "Admin menu"}
        >
          <div
            className="absolute inset-0 bg-navy/55 backdrop-blur-xs"
            onClick={() => setOpen(false)}
          />
          <div
            className={cn(
              "absolute inset-y-0 flex w-[84vw] max-w-xs flex-col bg-navy text-mist shadow-2xl",
              isAr ? "right-0" : "left-0",
            )}
          >
            <div className="flex h-16 items-center justify-between border-b border-mist/10 px-4 pt-safe">
              <Logo surface="dark" className="max-h-8" />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={isAr ? "إغلاق" : "Close"}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-mist/80 hover:bg-mist/10"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="border-b border-mist/10 px-4 py-3 text-xs">
              <p className="font-bold text-mist">{userName}</p>
              <p className="text-lime">{roleLabel}</p>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
              {drawerItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname === item.href || pathname.startsWith(item.href + "/");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex min-h-[46px] items-center justify-between gap-2 rounded-xl px-3.5 text-sm font-medium",
                      active
                        ? "bg-mist/15 text-lime"
                        : "text-mist/85 hover:bg-mist/10",
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge && item.badge > 0 ? (
                      <span className="rounded-full bg-lime px-2 py-0.5 text-[11px] font-bold text-navy">
                        {item.badge}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </nav>

            <div className="space-y-2 border-t border-mist/10 p-4 pb-safe text-xs">
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/"
                  onClick={() => setOpen(false)}
                  className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-mist/25 text-mist/90"
                >
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isAr ? "الموقع" : "Site"}</span>
                </Link>
                <form
                  action={logoutAction}
                  onSubmit={() => {
                    void clearPrivateOfflineData();
                  }}
                >
                  <button
                    type="submit"
                    className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-mist/25 text-mist/90"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isAr ? "خروج" : "Logout"}</span>
                  </button>
                </form>
              </div>
              <p className="pt-1 text-center text-[11px] text-mist/50">
                مدار BY TEXLINK
              </p>
            </div>
          </div>
        </div>
      ) : null}

      <nav
        aria-label="Admin mobile quick bar"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-navy/10 bg-white/95 pb-safe backdrop-blur lg:hidden print:hidden"
      >
        <div className="grid h-16 grid-cols-5 items-center px-1">
          {bottomItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-medium",
                  active ? "font-bold text-navy" : "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "relative flex h-7 w-10 items-center justify-center rounded-full",
                    active && "bg-lime text-navy",
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.badge && item.badge > 0 ? (
                    <span className="absolute -end-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-navy px-1 text-[9px] font-bold text-lime">
                      {item.badge}
                    </span>
                  ) : null}
                </span>
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-medium text-muted-foreground"
          >
            <span className="flex h-7 w-10 items-center justify-center rounded-full">
              <Menu className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>{isAr ? "المزيد" : "More"}</span>
          </button>
        </div>
      </nav>
    </>
  );
}
