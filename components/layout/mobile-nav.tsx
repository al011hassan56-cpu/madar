"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardList,
  Factory,
  HelpCircle,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  UserCircle2,
  X,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { LocaleSwitcher } from "@/components/layout/locale-switcher";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/server/actions/auth";
import { clearPrivateOfflineData } from "@/lib/offline/store";

export type MobileNavLabels = {
  home: string;
  orders: string;
  brandBuilding: string;
  faq: string;
  dashboard: string;
  attendance: string;
  admin: string;
  login: string;
  register: string;
  logout: string;
  switchTo: string;
  menu: string;
  close: string;
};

type Props = {
  locale: Locale;
  labels: MobileNavLabels;
  user: { name: string; roleLabel: string } | null;
  showAdmin: boolean;
};

export function MobileMenuDrawer({ locale, labels, user, showAdmin }: Props) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const isRtl = locale === "ar";

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const links = [
    { href: "/", label: labels.home, icon: Home, show: true },
    {
      href: "/diagnose",
      label: locale === "ar" ? "تشخيص احتياجاتك (5 أسئلة)" : "Business Diagnostic",
      icon: ShieldCheck,
      show: true,
    },
    {
      href: "/participation-center",
      label: locale === "ar" ? "مركز شفافية المشاركة التجارية" : "Transparency Center",
      icon: HelpCircle,
      show: true,
    },
    { href: "/trade", label: "MADAR Trade", icon: ClipboardList, show: true },
    {
      href: "/request-manufacturing",
      label: locale === "ar" ? "طلب تصنيع" : "Request Manufacturing",
      icon: Sparkles,
      show: true,
    },
    { href: "/orders", label: labels.orders, icon: ClipboardList, show: true },
    { href: "/factories", label: locale === "ar" ? "شبكة المصانع والورش" : "Factories Network", icon: Factory, show: true },
    { href: "/brand-building", label: labels.brandBuilding, icon: Sparkles, show: true },
    { href: "/faq", label: labels.faq, icon: HelpCircle, show: true },
    { href: "/dashboard", label: labels.dashboard, icon: LayoutDashboard, show: Boolean(user) },
    {
      href: "/dashboard/tracking",
      label: locale === "ar" ? "متابعة أوردراتي" : "Track My Orders",
      icon: Factory,
      show: Boolean(user),
    },
    {
      href: "/dashboard/approvals",
      label: locale === "ar" ? "مركز الموافقات" : "Approvals",
      icon: ShieldCheck,
      show: Boolean(user),
    },
    {
      href: "/dashboard/documents",
      label: locale === "ar" ? "مستنداتي" : "My Documents",
      icon: ClipboardList,
      show: Boolean(user),
    },
    {
      href: "/dashboard/notifications",
      label: locale === "ar" ? "الإشعارات" : "Notifications",
      icon: HelpCircle,
      show: Boolean(user),
    },
    { href: "/dashboard/attendance", label: labels.attendance, icon: ClipboardList, show: Boolean(user) },
    { href: "/admin", label: labels.admin, icon: ShieldCheck, show: showAdmin },
  ].filter((l) => l.show);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={labels.menu}
        aria-expanded={open}
        className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-navy/15 bg-white text-navy transition-colors hover:bg-navy/5 md:hidden"
      >
        <Menu className="h-5 w-5" aria-hidden="true" />
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={labels.menu}
        >
          <div
            className="absolute inset-0 bg-navy/55 backdrop-blur-xs"
            onClick={() => setOpen(false)}
          />
          <div
            className={cn(
              "absolute inset-y-0 flex w-[84vw] max-w-xs flex-col bg-navy text-mist shadow-2xl",
              isRtl ? "right-0" : "left-0",
            )}
          >
            <div className="flex h-16 items-center justify-between border-b border-mist/10 px-4 pt-safe">
              <Link href="/" onClick={() => setOpen(false)}>
                <Logo surface="dark" className="max-h-8" />
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={labels.close}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-mist/80 hover:bg-mist/10"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {user ? (
              <div className="flex items-center gap-3 border-b border-mist/10 px-4 py-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-mist/10 text-lime">
                  <UserCircle2 className="h-6 w-6" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-mist">{user.name}</p>
                  <p className="truncate text-xs text-lime">{user.roleLabel}</p>
                </div>
              </div>
            ) : null}

            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
              {links.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname === item.href || pathname.startsWith(item.href + "/");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex min-h-[46px] items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-mist/15 text-lime"
                        : "text-mist/85 hover:bg-mist/10 hover:text-mist",
                    )}
                  >
                    <Icon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="space-y-2.5 border-t border-mist/10 p-4 pb-safe">
              <div className="flex items-center justify-between gap-2 rounded-xl bg-mist/5 px-3 py-2">
                <span className="text-xs text-mist/75">
                  {isArLabel(locale)}
                </span>
                <LocaleSwitcher current={locale} label={labels.switchTo} />
              </div>

              {user ? (
                <form
                  action={logoutAction}
                  onSubmit={() => {
                    void clearPrivateOfflineData();
                  }}
                >
                  <button
                    type="submit"
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-mist/25 text-sm font-semibold text-mist hover:bg-mist/10"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>{labels.logout}</span>
                  </button>
                </form>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/auth/login"
                    onClick={() => setOpen(false)}
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-lime text-xs font-bold text-navy"
                  >
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    <span>{labels.login}</span>
                  </Link>
                  <Link
                    href="/auth/register"
                    onClick={() => setOpen(false)}
                    className="flex min-h-[44px] items-center justify-center rounded-xl border border-mist/25 text-xs font-semibold text-mist"
                  >
                    {labels.register}
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function isArLabel(locale: Locale): string {
  return locale === "ar" ? "اللغة / Direction" : "Language / الاتجاه";
}

export function MobileBottomNav({
  labels,
  isLoggedIn,
  showAdmin,
}: {
  labels: MobileNavLabels;
  isLoggedIn: boolean;
  showAdmin: boolean;
}) {
  const pathname = usePathname();

  const items = [
    { href: "/", label: labels.home, icon: Home },
    { href: "/orders", label: labels.orders, icon: ClipboardList },
    isLoggedIn
      ? { href: "/dashboard", label: labels.dashboard, icon: LayoutDashboard }
      : { href: "/auth/login", label: labels.login, icon: LogIn },
    showAdmin
      ? { href: "/admin", label: labels.admin, icon: ShieldCheck }
      : { href: "/faq", label: labels.faq, icon: HelpCircle },
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-navy/10 bg-white/95 pb-safe backdrop-blur md:hidden print:hidden"
    >
      <div className="grid h-16 grid-cols-4 items-center px-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-medium transition-colors",
                active ? "font-bold text-navy" : "text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-10 items-center justify-center rounded-full transition-colors",
                  active && "bg-lime text-navy",
                )}
              >
                <Icon className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <span className="max-w-full truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
