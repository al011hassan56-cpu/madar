import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/auth-forms";
import { Logo } from "@/components/brand/logo";
import { PageShell } from "@/components/layout/page-shell";
import { getCurrentUser, isAdminRole } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { sanitizeNextPath } from "@/lib/safe-redirect";

export const dynamic = "force-dynamic";

export default async function LoginPage({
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
    redirect(nextPath ?? (isAdminRole(user.role) ? "/admin" : "/dashboard"));
  }

  const registerHref = nextPath
    ? `/auth/register?next=${encodeURIComponent(nextPath)}`
    : "/auth/register";

  return (
    <PageShell locale={locale} t={t}>
      <section className="mx-auto flex max-w-md flex-col justify-center px-4 py-12 sm:px-6 sm:py-16">
        <div className="rounded-2xl border border-navy/10 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <Logo surface="light" className="max-h-10" priority />
            <h1 className="mt-4 text-2xl font-bold text-navy">
              {t.auth.loginTitle}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {t.auth.loginSubtitle}
            </p>
          </div>

          <LoginForm t={t} nextPath={nextPath ?? undefined} />

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {t.auth.noAccount}{" "}
            <Link
              href={registerHref}
              className="font-semibold text-navy underline underline-offset-4 hover:text-navy/80"
            >
              {t.nav.register}
            </Link>
          </p>
        </div>
      </section>
    </PageShell>
  );
}
