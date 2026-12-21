import { Check, Clock, Play, SkipForward } from "lucide-react";
import { StatusBadge, stageStatusTone } from "@/components/orders/status-badge";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { OrderStageDTO } from "@/server/services/order.service";
import { cn } from "@/lib/utils";

type OrderRoadmapProps = {
  stages: OrderStageDTO[];
  locale: Locale;
  t: Dictionary;
};

function formatDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(iso));
}

export function OrderRoadmap({ stages, locale, t }: OrderRoadmapProps) {
  if (stages.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-navy/20 bg-white p-8 text-center text-sm text-muted-foreground">
        {t.orders.roadmapEmpty}
      </div>
    );
  }

  return (
    <ol className="relative space-y-4">
      {stages.map((stage, index) => {
        const isLast = index === stages.length - 1;
        const title = locale === "ar" ? stage.titleAr : stage.titleEn;
        const description =
          locale === "ar" ? stage.descriptionAr : stage.descriptionEn;
        const isCompleted = stage.status === "COMPLETED";
        const isInProgress = stage.status === "IN_PROGRESS";
        const isSkipped = stage.status === "SKIPPED";

        return (
          <li key={stage.id} className="relative flex gap-4">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold",
                  isCompleted && "border-lime bg-lime text-navy",
                  isInProgress && "border-navy bg-navy text-mist",
                  isSkipped && "border-amber-300 bg-amber-100 text-amber-900",
                  !isCompleted &&
                    !isInProgress &&
                    !isSkipped &&
                    "border-navy/20 bg-white text-navy/60",
                )}
              >
                {isCompleted ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : isInProgress ? (
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                ) : isSkipped ? (
                  <SkipForward className="h-4 w-4" aria-hidden="true" />
                ) : (
                  stage.sortOrder
                )}
              </span>
              {!isLast ? (
                <span
                  className={cn(
                    "mt-1 w-0.5 flex-1",
                    isCompleted ? "bg-lime" : "bg-navy/15",
                  )}
                  aria-hidden="true"
                />
              ) : null}
            </div>

            <div className="flex-1 rounded-xl border border-navy/10 bg-white p-4 pb-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-navy sm:text-base">
                    {stage.sortOrder}. {title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {description}
                  </p>
                </div>
                <StatusBadge
                  label={t.statuses.stage[stage.status]}
                  tone={stageStatusTone(stage.status)}
                />
              </div>

              {(stage.plannedDate || stage.completedAt) && (
                <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
                  {stage.plannedDate ? (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatDate(stage.plannedDate, locale)}
                    </span>
                  ) : null}
                  {stage.completedAt ? (
                    <span className="inline-flex items-center gap-1 font-medium text-navy">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatDate(stage.completedAt, locale)}
                    </span>
                  ) : null}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
