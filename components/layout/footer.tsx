import { Logo } from "@/components/brand/logo";
import { DataSaverToggle } from "@/components/pwa/data-saver-toggle";
import type { Dictionary } from "@/lib/i18n/dictionaries";

type FooterProps = {
  t: Dictionary;
  year: number;
};

export function Footer({ t, year }: FooterProps) {
  return (
    <footer className="border-t border-navy/10 bg-navy text-navy-foreground">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex flex-col gap-3">
          <Logo surface="dark" className="max-h-10" />
          <p className="text-sm text-mist/70">{t.tagline}</p>
        </div>
        <div className="flex flex-col gap-2 text-sm text-mist/70 sm:items-end sm:text-end">
          <p className="font-medium text-mist">
            {t.brand} <span className="text-lime">{t.footer.by}</span>
          </p>
          <p>
            © {year} {t.brand}. {t.footer.rights}
          </p>
          <div className="pt-1 print:hidden">
            <DataSaverToggle isAr={t.brand === "مدار"} />
          </div>
        </div>
      </div>
    </footer>
  );
}
