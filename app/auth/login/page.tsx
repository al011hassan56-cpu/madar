import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/auth-forms";
import { Logo } from "@/components/brand/logo";
import { PageShell } from "@/components/layout/page-shell";
import { getCurrentUser, isAdminRole } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const [{ locale, t }, user] = await Promise.all([
    getDictionary(),
    getCurrentUser(),
  ]);

  if (user) {
    redirect(isAdminRole(user.role) ? "/admin" : "/dashboard");
  }

  return (
    <PageShell locale={locale} t={t}>
      <section className="mx-auto flex max-w-md flex-col justify-center px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-navy/10 bg-white p-8 shadow-sm">
          <div className="mb-6 flex flex-col items-center text-center">
            <Logo surface="light" className="max-h-10" priority />
            <h1 className="mt-4 text-2xl font-bold text-navy">
              {t.auth.loginTitle}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {t.auth.loginSubtitle}
            </p>
          </div>

          <LoginForm t={t} />

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {t.auth.noAccount}{" "}
            <Link
              href="/auth/register"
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
