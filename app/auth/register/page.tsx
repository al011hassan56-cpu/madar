import Link from "next/link";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth/auth-forms";
import { Logo } from "@/components/brand/logo";
import { PageShell } from "@/components/layout/page-shell";
import { getCurrentUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { sanitizeNextPath } from "@/lib/safe-redirect";

export const dynamic = "force-dynamic";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const [{ locale, t }, user, rawParams] = await Promise.all([
    getDictionary(),
    getCurrentUser(),
    searchParams,
  ]);
  const nextPath = sanitizeNextPath(
    Array.isArray(rawParams.next) ? rawParams.next[0] : rawParams.next,
  );

  if (user) {
    redirect(nextPath ?? "/dashboard");
  }

  const loginHref = nextPath
    ? `/auth/login?next=${encodeURIComponent(nextPath)}`
    : "/auth/login";

  return (
    <PageShell locale={locale} t={t}>
      <section className="mx-auto flex max-w-md flex-col justify-center px-4 py-12 sm:px-6 sm:py-16">
        <div className="rounded-2xl border border-navy/10 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <Logo surface="light" className="max-h-10" priority />
            <h1 className="mt-4 text-2xl font-bold text-navy">
              {t.auth.registerTitle}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {t.auth.registerSubtitle}
            </p>
          </div>

          <RegisterForm t={t} nextPath={nextPath ?? undefined} />

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {t.auth.haveAccount}{" "}
            <Link
              href={loginHref}
              className="font-semibold text-navy underline underline-offset-4 hover:text-navy/80"
            >
              {t.nav.login}
            </Link>
          </p>
        </div>
      </section>
    </PageShell>
  );
}
