import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";

type PageShellProps = {
  locale: Locale;
  t: Dictionary;
  children: React.ReactNode;
};

export function PageShell({ locale, t, children }: PageShellProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-mist/40">
      <Header t={t} locale={locale} />
      <main className="flex-1">{children}</main>
      <Footer t={t} year={new Date().getFullYear()} />
    </div>
  );
}
