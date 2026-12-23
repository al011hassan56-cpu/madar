import { Check, PauseCircle, XCircle } from "lucide-react";
import type { OrderStatus } from "@prisma/client";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

const LIFECYCLE_STEPS: {
  key: string;
  statuses: OrderStatus[];
  ar: string;
  en: string;
}[] = [
  { key: "DRAFT", statuses: ["DRAFT"], ar: "مسودة", en: "Draft" },
  { key: "PENDING_REVIEW", statuses: ["PENDING_REVIEW"], ar: "قيد المراجعة", en: "Under Review" },
  { key: "APPROVED", statuses: ["APPROVED"], ar: "معتمد", en: "Approved" },
  { key: "OPEN", statuses: ["OPEN"], ar: "مفتوح", en: "Open" },
  {
    key: "IN_PROGRESS",
    statuses: ["PRODUCTION_PLANNING", "RAW_MATERIALS_PREPARATION", "IN_PRODUCTION"],
    ar: "قيد التنفيذ",
    en: "In Progress",
  },
  {
    key: "QUALITY_CHECK",
    statuses: ["QUALITY_CHECK", "QUALITY_CONTROL"],
    ar: "فحص الجودة",
    en: "Quality Check",
  },
  {
    key: "READY_FOR_DELIVERY",
    statuses: ["READY", "READY_FOR_DELIVERY"],
    ar: "جاهز للتسليم",
    en: "Ready for Delivery",
  },
  { key: "DELIVERED", statuses: ["DELIVERED"], ar: "تم التسليم", en: "Delivered" },
  { key: "COMPLETED", statuses: ["COMPLETED"], ar: "مكتمل", en: "Completed" },
];

export function OrderLifecycleBar({
  status,
  locale,
}: {
  status: OrderStatus;
  locale: Locale;
}) {
  const isAr = locale === "ar";
  const isPaused = status === "ON_HOLD";
  const isCancelled = status === "CANCELLED";
  const currentIdx = LIFECYCLE_STEPS.findIndex((s) =>
    s.statuses.includes(status),
  );

  return (
    <div className="space-y-3">
      {isPaused ? (
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
          <PauseCircle className="h-4 w-4" aria-hidden="true" />
          <span>{isAr ? "الأوردر متوقف مؤقتاً (Paused)" : "Order is Paused / On Hold"}</span>
        </div>
      ) : isCancelled ? (
        <div className="inline-flex items-center gap-2 rounded-full border border-red-300 bg-red-100 px-3 py-1 text-xs font-bold text-red-900">
          <XCircle className="h-4 w-4" aria-hidden="true" />
          <span>{isAr ? "الأوردر ملغى (Cancelled)" : "Order is Cancelled"}</span>
        </div>
      ) : null}

      <div className="no-scrollbar overflow-x-auto pb-1">
        <ol className="flex min-w-[680px] items-center justify-between gap-1">
          {LIFECYCLE_STEPS.map((step, idx) => {
            const done = currentIdx > idx && !isCancelled;
            const active = currentIdx === idx && !isCancelled && !isPaused;
            return (
              <li key={step.key} className="flex flex-1 items-center gap-1">
                <div className="flex flex-col items-center gap-1.5 text-center">
                  <span
                    className={cn(
                      "flex h-7 w-7 items-center justify-center rounded-full border-2 text-[11px] font-bold transition-colors",
                      done && "border-lime bg-lime text-navy",
                      active && "border-navy bg-navy text-lime",
                      !done && !active && "border-navy/20 bg-white text-navy/50",
                    )}
                  >
                    {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : idx + 1}
                  </span>
                  <span
                    className={cn(
                      "whitespace-nowrap text-[10px]",
                      active ? "font-bold text-navy" : done ? "font-semibold text-navy/80" : "text-muted-foreground",
                    )}
                  >
                    {isAr ? step.ar : step.en}
                  </span>
                </div>
                {idx < LIFECYCLE_STEPS.length - 1 ? (
                  <span
                    className={cn(
                      "mb-5 h-0.5 flex-1",
                      done ? "bg-lime" : "bg-navy/15",
                    )}
                    aria-hidden="true"
                  />
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
