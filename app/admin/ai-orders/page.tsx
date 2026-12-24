import Link from "next/link";
import {
  FileText,
  PlusCircle,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { AiIntakeStatus } from "@prisma/client";
import { AiUploadIntake } from "@/components/admin/ai-upload-intake";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { getEffectivePermissions } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { deleteAiDraftAction } from "@/server/actions/ai-orders";
import type { ExtractedOrderPayload } from "@/server/services/ai-order-engine";

export const dynamic = "force-dynamic";

const INTAKE_LABELS: Record<AiIntakeStatus, { ar: string; en: string; cls: string }> = {
  ANALYZED: { ar: "تم التحليل", en: "Analyzed", cls: "bg-navy/10 text-navy" },
  NEEDS_REVIEW: { ar: "بانتظار المراجعة", en: "Needs Review", cls: "bg-amber-100 text-amber-900" },
  INCOMPLETE: { ar: "غير مكتمل", en: "Incomplete", cls: "bg-red-100 text-red-900" },
  GENERATED: { ar: "تم إنشاء الأوردر", en: "Generated", cls: "bg-lime text-navy" },
  REJECTED: { ar: "مرفوض", en: "Rejected", cls: "bg-slate-200 text-slate-800" },
};

export default async function AiOrderCenterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [user, { locale }, rawParams] = await Promise.all([
    requireUser(),
    getDictionary(),
    searchParams,
  ]);
  const isAr = locale === "ar";
  const perms = await getEffectivePermissions(user.role);

  if (!perms.canCreate) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-navy/10 bg-white p-10 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-navy" aria-hidden="true" />
        <h1 className="mt-3 text-lg font-bold text-navy">
          {isAr
            ? "مركز الأوردرات الذكي متاح للمسؤولين المصرح لهم فقط"
            : "AI Order Center is restricted to authorized admins"}
        </h1>
      </div>
    );
  }

  const pick = (k: string) => {
    const v = rawParams[k];
    return typeof v === "string" && v.trim() ? v.trim() : undefined;
  };
  const q = pick("q")?.toLowerCase();
  const statusFilter = pick("status") as AiIntakeStatus | undefined;

  const [drafts, publishedCount, inProgressCount] = await Promise.all([
    prisma.aiOrderDraft.findMany({
      orderBy: { createdAt: "desc" },
      take: 60,
      select: {
        id: true,
        status: true,
        engineMode: true,
        extractedJson: true,
        generatedOrderId: true,
        createdAt: true,
        createdBy: { select: { name: true } },
        generatedOrder: { select: { code: true, status: true } },
        _count: { select: { files: true } },
      },
    }),
    prisma.order.count({
      where: { isArchived: false, status: { in: ["OPEN", "APPROVED"] } },
    }),
    prisma.order.count({
      where: { isArchived: false, status: "IN_PRODUCTION" },
    }),
  ]);

  const enriched = drafts.map((d) => {
    let title = "—";
    let productType = "";
    try {
      const parsed = JSON.parse(d.extractedJson) as ExtractedOrderPayload;
      title = parsed.titleAr?.value || parsed.titleEn?.value || "أوردر قيد المراجعة";
      productType = parsed.productType?.value || "";
    } catch {
      title = "Draft";
    }
    return { ...d, title, productType };
  });

  const filtered = enriched.filter((d) => {
    if (statusFilter && d.status !== statusFilter) return false;
    if (q) {
      const hay = `${d.title} ${d.productType} ${d.generatedOrder?.code ?? ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const pendingReviewCount = drafts.filter((d) => d.status === "NEEDS_REVIEW").length;
  const incompleteCount = drafts.filter((d) => d.status === "INCOMPLETE").length;

  const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasOpenAi = Boolean(process.env.OPENAI_API_KEY?.trim());
  const hasLlmKey = hasGemini || hasOpenAi;
  const activeEngineName = hasGemini
    ? "Gemini 2.0 Flash"
    : hasOpenAi
      ? "GPT-4o mini"
      : "local_structured";

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl bg-navy p-5 text-mist sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-lime text-navy">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[11px] font-bold tracking-wide text-lime">
              MADAR AI | ORDER INTELLIGENCE
            </p>
            <h1 className="text-xl font-bold sm:text-2xl">
              {isAr ? "مركز إدارة الأوردرات الذكي" : "AI Order Center"}
            </h1>
            <p className="mt-1 text-xs text-mist/80">
              {isAr
                ? "ارفع ملفات الأوردر (PDF / Excel / Word / صور) ودع MADAR AI يستخرج البيانات للمراجعة قبل النشر."
                : "Upload order files and let MADAR AI extract structured data for review before publishing."}
            </p>
          </div>
        </div>
        <Link href="/admin/orders/new">
          <Button
            variant="outline"
            size="sm"
            className="border-mist/30 text-mist hover:bg-mist/10"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? "إدخال أوردر يدوي" : "Manual Order"}</span>
          </Button>
        </Link>
      </header>

      {/* Mini Dashboard KPIs */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: isAr ? "إجمالي مسودات AI" : "Total AI Drafts", value: drafts.length },
          { label: isAr ? "الأوردرات المنشورة" : "Published Orders", value: publishedCount },
          { label: isAr ? "بانتظار المراجعة" : "Needs Review", value: pendingReviewCount },
          { label: isAr ? "غير مكتملة" : "Incomplete", value: incompleteCount },
          { label: isAr ? "قيد التنفيذ" : "In Production", value: inProgressCount },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border border-navy/10 bg-white p-4">
            <p className="text-[11px] font-medium text-muted-foreground">{k.label}</p>
            <p className="mt-1.5 text-xl font-bold text-navy" dir="ltr">
              {k.value.toLocaleString("en-US")}
            </p>
          </div>
        ))}
      </section>

      {/* Upload & Analyze Panel */}
      <section className="rounded-2xl border border-navy/10 bg-white p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-bold text-navy">
          {isAr ? "إنشاء أوردر جديد بالذكاء الاصطناعي" : "Create New Order with AI"}
        </h2>
        <AiUploadIntake
          locale={locale}
          hasLlmKey={hasLlmKey}
          activeEngineName={activeEngineName}
        />
      </section>

      {/* Review Queue & History */}
      <section className="rounded-2xl border border-navy/10 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-navy">
            {isAr ? "الأوردرات المستخرجة وسجل المراجعة" : "Extracted Orders & Review History"}
          </h2>

          <form method="GET" action="/admin/ai-orders" className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute start-2.5 top-2.5 h-4 w-4 text-navy/45" aria-hidden="true" />
              <input
                name="q"
                defaultValue={q ?? ""}
                placeholder={isAr ? "بحث..." : "Search..."}
                className="h-9 rounded-lg border border-navy/20 bg-white ps-8 pe-3 text-xs text-navy"
              />
            </div>
            <select
              name="status"
              defaultValue={statusFilter ?? ""}
              className="h-9 rounded-lg border border-navy/20 bg-white px-2.5 text-xs text-navy"
            >
              <option value="">{isAr ? "كل الحالات" : "All statuses"}</option>
              {(Object.keys(INTAKE_LABELS) as AiIntakeStatus[]).map((st) => (
                <option key={st} value={st}>
                  {INTAKE_LABELS[st][locale]}
                </option>
              ))}
            </select>
            <Button type="submit" variant="primary" size="sm">
              {isAr ? "تصفية" : "Filter"}
            </Button>
          </form>
        </div>

        {filtered.length === 0 ? (
          <p className="rounded-xl border border-dashed border-navy/15 py-10 text-center text-xs text-muted-foreground">
            {isAr
              ? "لا توجد مسودات ذكاء اصطناعي مطابقة بعد."
              : "No AI order drafts yet."}
          </p>
        ) : (
          <div className="divide-y divide-navy/10">
            {filtered.map((d) => {
              const badge = INTAKE_LABELS[d.status];
              return (
                <div
                  key={d.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-xs"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 font-semibold ${badge.cls}`}>
                        {badge[locale]}
                      </span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {d.engineMode}
                      </span>
                      {d.generatedOrder ? (
                        <Link
                          href={`/admin/orders/${d.generatedOrderId}`}
                          className="font-mono font-bold text-navy underline"
                          dir="ltr"
                        >
                          {d.generatedOrder.code}
                        </Link>
                      ) : null}
                    </div>
                    <p className="truncate text-sm font-bold text-navy">{d.title}</p>
                    <p className="text-muted-foreground">
                      <FileText className="me-1 inline h-3 w-3" aria-hidden="true" />
                      {d._count.files} {isAr ? "ملف" : "files"} · {d.createdBy.name} ·{" "}
                      {new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-GB", {
                        dateStyle: "short",
                        timeStyle: "short",
                      }).format(d.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link href={`/admin/ai-orders/${d.id}`}>
                      <Button variant={d.generatedOrderId ? "outline" : "accent"} size="sm">
                        {d.generatedOrderId
                          ? isAr ? "عرض المراجعة" : "View"
                          : isAr ? "مراجعة واعتماد" : "Review"}
                      </Button>
                    </Link>
                    {!d.generatedOrderId && perms.canDelete ? (
                      <form action={deleteAiDraftAction}>
                        <input type="hidden" name="draftId" value={d.id} />
                        <Button type="submit" variant="ghost" size="sm" aria-label="Delete draft">
                          <Trash2 className="h-4 w-4 text-red-700" aria-hidden="true" />
                        </Button>
                      </form>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
