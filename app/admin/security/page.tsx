import Link from "next/link";
import {
  Activity,
  Database,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function SecurityAndHealthPage() {
  const [user, { locale }] = await Promise.all([requireUser(), getDictionary()]);
  const isAr = locale === "ar";

  // Strictly restricted to SUPER_ADMIN (CEO / CISO owner) only!
  if (user.role !== "SUPER_ADMIN") {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-navy/10 bg-white p-10 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-navy" aria-hidden="true" />
        <h1 className="mt-3 text-lg font-bold text-navy">
          {isAr
            ? "لوحة الأمان وصحة النظام متاحة لحساب Super Admin فقط"
            : "Security & System Health is restricted to Super Admin"}
        </h1>
        <Link href="/admin" className="mt-4 inline-block">
          <Button variant="primary" size="sm">
            {isAr ? "العودة للوحة الإدارة" : "Back to Admin"}
          </Button>
        </Link>
      </div>
    );
  }

  const dbStart = Date.now();
  let dbHealthy = false;
  let dbLatencyMs = 0;
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbHealthy = true;
    dbLatencyMs = Date.now() - dbStart;
  } catch {
    dbHealthy = false;
  }

  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [
    activeSessions,
    privilegedUsers,
    failedLogins24h,
    rateLimited24h,
    escalatedTickets,
    recentSecurityLogs,
  ] = await prisma.$transaction([
    prisma.session.count({ where: { expiresAt: { gt: new Date() } } }),
    prisma.user.count({
      where: {
        isActive: true,
        role: { in: ["SUPER_ADMIN", "ADMIN", "OPERATIONS_MANAGER"] },
      },
    }),
    prisma.activityLog.count({
      where: { action: "AUTH_LOGIN_FAILED", createdAt: { gte: since24h } },
    }),
    prisma.activityLog.count({
      where: { action: "AUTH_RATE_LIMITED", createdAt: { gte: since24h } },
    }),
    prisma.orderSupportTicket.count({
      where: { status: "ESCALATED" },
    }),
    prisma.activityLog.findMany({
      where: {
        action: {
          in: [
            "AUTH_LOGIN_FAILED",
            "AUTH_RATE_LIMITED",
            "ROLE_UPDATED",
            "PERMISSIONS_UPDATED",
            "BI_REPORT_EXPORTED",
            "BI_REPORT_PRINTED",
            "AI_ORDER_GENERATED",
          ],
        },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { user: { select: { name: true, role: true } } },
    }),
  ]);

  return (
    <div className="space-y-6">
      <header className="rounded-2xl bg-navy p-5 text-mist sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-lime text-navy">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[11px] font-bold tracking-wide text-lime">
              MADAR SECURITY & SYSTEM HEALTH
            </p>
            <h1 className="text-xl font-bold sm:text-2xl">
              {isAr ? "مركز الأمان وصحة البنية التحتية" : "Security & Infrastructure Health"}
            </h1>
            <p className="mt-1 text-xs text-mist/80">
              {isAr
                ? "مؤشرات حية فعلية من قاعدة البيانات وسجل النشاط — بدون أي درجات أمان وهمية أو محاكاة."
                : "Live telemetry directly from PostgreSQL and ActivityLog — zero fabricated scores."}
            </p>
          </div>
        </div>
      </header>

      {/* Infrastructure & Auth Telemetry */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-navy/10 bg-white p-4">
          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Database className="h-3.5 w-3.5" aria-hidden="true" />
            {isAr ? "قاعدة البيانات" : "Database"}
          </p>
          <p className="mt-1.5 text-lg font-bold text-navy" dir="ltr">
            {dbHealthy ? `OK (${dbLatencyMs}ms)` : "DEGRADED"}
          </p>
        </div>
        <div className="rounded-xl border border-navy/10 bg-white p-4">
          <p className="text-[11px] text-muted-foreground">{isAr ? "الجلسات النشطة" : "Active Sessions"}</p>
          <p className="mt-1.5 text-xl font-bold text-navy" dir="ltr">{activeSessions}</p>
        </div>
        <div className="rounded-xl border border-navy/10 bg-white p-4">
          <p className="text-[11px] text-muted-foreground">{isAr ? "حسابات مميزة نشطة" : "Privileged Accounts"}</p>
          <p className="mt-1.5 text-xl font-bold text-navy" dir="ltr">{privilegedUsers}</p>
        </div>
        <div className={failedLogins24h > 5 ? "rounded-xl border border-amber-300 bg-amber-50 p-4" : "rounded-xl border border-navy/10 bg-white p-4"}>
          <p className="text-[11px] text-muted-foreground">{isAr ? "محاولات دخول فاشلة (24س)" : "Failed Logins (24h)"}</p>
          <p className="mt-1.5 text-xl font-bold text-navy" dir="ltr">{failedLogins24h}</p>
        </div>
        <div className={rateLimited24h > 0 || escalatedTickets > 0 ? "rounded-xl border border-amber-300 bg-amber-50 p-4" : "rounded-xl border border-navy/10 bg-white p-4"}>
          <p className="text-[11px] text-muted-foreground">{isAr ? "حظر مؤقت / تصعيدات" : "Rate Limits / Escalations"}</p>
          <p className="mt-1.5 text-xl font-bold text-navy" dir="ltr">{rateLimited24h} / {escalatedTickets}</p>
        </div>
      </section>

      {/* Honest Controls Status Matrix */}
      <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-3 text-xs">
        <h2 className="flex items-center gap-2 text-sm font-bold text-navy">
          <Lock className="h-4 w-4" aria-hidden="true" />
          {isAr ? "حالة الضوابط الأمنية الرئيسية" : "Key Security Controls Status"}
        </h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            { name: "HSTS + CSP + Security Headers", status: "IMPLEMENTED" },
            { name: "scrypt + HMAC-SHA256 Revocable Sessions", status: "EXISTING & VERIFIED" },
            { name: "In-Process Auth/Public Rate Limiting", status: "IMPLEMENTED" },
            { name: "Server-Side RBAC & Factory IDOR Guard", status: "IMPLEMENTED & VERIFIED" },
            { name: "Edge WAF / Distributed DDoS Protection", status: "REQUIRES EXTERNAL CONFIG (Vercel Firewall / Cloudflare)" },
            { name: "MFA for Privileged Accounts", status: "REQUIRES EXTERNAL CONFIG / FUTURE UPGRADE" },
            { name: "Automated DB PITR / Restore Drill", status: "VERIFY IN NEON CONSOLE" },
            { name: "Dependency Major Upgrades (next@16, zod@4)", status: "REQUIRES HUMAN APPROVAL" },
          ].map((c) => (
            <div key={c.name} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-mist/50 px-3.5 py-2.5">
              <span className="font-semibold text-navy">{c.name}</span>
              <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-navy">
                {c.status}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Security Event Log */}
      <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-bold text-navy">
          <Activity className="h-4 w-4" aria-hidden="true" />
          {isAr ? "أحدث الأحداث الأمنية والتدقيقية" : "Recent Security & Audit Events"}
        </h2>
        {recentSecurityLogs.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">
            {isAr ? "لا توجد أحداث أمنية مسجلة بعد." : "No security events recorded yet."}
          </p>
        ) : (
          <ul className="divide-y divide-navy/10 text-xs">
            {recentSecurityLogs.map((log) => (
              <li key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-navy/10 px-2 py-0.5 font-mono font-bold text-navy">
                    {log.action}
                  </span>
                  <span className="text-navy">{log.user?.name ?? "Anonymous / System"}</span>
                  <span className="font-mono text-[11px] text-muted-foreground" dir="ltr">{log.entityId}</span>
                </div>
                <span className="text-muted-foreground" dir="ltr">
                  {new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-GB", { dateStyle: "short", timeStyle: "short" }).format(log.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
