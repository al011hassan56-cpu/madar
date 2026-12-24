import Link from "next/link";
import { ArrowLeft, ArrowRight, ShieldAlert } from "lucide-react";
import { AiReviewWorkbench } from "@/components/admin/ai-review-workbench";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { getEffectivePermissions } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import {
  createEmptyExtractedPayload,
  type ExtractedOrderPayload,
} from "@/server/services/ai-order-engine";

export const dynamic = "force-dynamic";

export default async function AiOrderDraftDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [user, { locale }] = await Promise.all([requireUser(), getDictionary()]);
  const isAr = locale === "ar";
  const perms = await getEffectivePermissions(user.role);
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  if (!perms.canCreate) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-navy/10 bg-white p-10 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-navy" aria-hidden="true" />
        <h1 className="mt-3 text-lg font-bold text-navy">
          {isAr ? "غير مصرح بالوصول" : "Access restricted"}
        </h1>
      </div>
    );
  }

  const draft = await prisma.aiOrderDraft.findUnique({
    where: { id },
    include: {
      files: {
        select: {
          id: true,
          fileName: true,
          mimeType: true,
          sizeBytes: true,
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!draft) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-navy/10 bg-white p-10 text-center">
        <h1 className="text-lg font-bold text-navy">
          {isAr ? "المسودة غير موجودة" : "Draft not found"}
        </h1>
        <Link href="/admin/ai-orders" className="mt-4 inline-block">
          <Button variant="primary" size="sm">
            {isAr ? "العودة لمركز الأوردرات الذكي" : "Back to AI Order Center"}
          </Button>
        </Link>
      </div>
    );
  }

  let payload: ExtractedOrderPayload;
  try {
    payload = JSON.parse(draft.extractedJson) as ExtractedOrderPayload;
  } catch {
    payload = createEmptyExtractedPayload();
  }

  let warnings: string[] = [];
  if (draft.warningsJson) {
    try {
      const parsed = JSON.parse(draft.warningsJson);
      if (Array.isArray(parsed)) warnings = parsed.map(String);
    } catch {
      warnings = [];
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/admin/ai-orders"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy hover:underline"
        >
          <BackIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isAr ? "مركز الأوردرات الذكي" : "AI Order Center"}</span>
        </Link>
      </div>

      <AiReviewWorkbench
        draftId={draft.id}
        engineMode={draft.engineMode}
        initialPayload={payload}
        warnings={warnings}
        files={draft.files}
        generatedOrderId={draft.generatedOrderId}
        canPublish={perms.canApprove || perms.canChangeStat}
        locale={locale}
      />
    </div>
  );
}
