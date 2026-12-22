import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  Layers,
  MapPin,
} from "lucide-react";
import {
  StatusBadge,
  orderStatusTone,
} from "@/components/orders/status-badge";
import { Button } from "@/components/ui/button";
import { orderStatusLabel } from "@/lib/admin-labels";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { formatMoneyEgp } from "@/lib/money";
import type { OrderSummaryDTO } from "@/server/services/order.service";

type OrderCardProps = {
  order: OrderSummaryDTO;
  locale: Locale;
  t: Dictionary;
};

export function OrderCard({ order, locale, t }: OrderCardProps) {
  const isAr = locale === "ar";
  const title = isAr ? order.titleAr : order.titleEn;
  const desc = isAr ? order.descriptionAr : order.descriptionEn;
  const deliveryDate = order.finalDeliveryDate ?? order.expectedEndDate;
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-navy/10 bg-white shadow-xs transition-shadow hover:shadow-md">
      {order.imageUrl ? (
        <div className="aspect-[16/10] w-full overflow-hidden border-b border-navy/10 bg-mist">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={order.imageUrl}
            alt={title}
            width={640}
            height={400}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        </div>
      ) : null}

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <span className="font-mono text-xs font-bold text-navy/65" dir="ltr">
            {order.code}
          </span>
          <StatusBadge
            label={orderStatusLabel(order.status, locale)}
            tone={orderStatusTone(order.status)}
          />
        </div>

        <h2 className="mt-2.5 text-base font-bold leading-snug text-navy sm:text-lg">
          {title}
        </h2>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
          {desc}
        </p>

        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="max-w-[140px] truncate">{order.factoryName}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {order.city}
          </span>
          <span className="inline-flex items-center gap-1">
            <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {order.completedStagesCount}/{order.stagesCount}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-mist/60 p-3 text-center">
          <div>
            <p className="text-[11px] text-muted-foreground">
              {isAr ? "السعر" : "Price"}
            </p>
            <p className="mt-0.5 text-xs font-bold text-navy" dir="ltr">
              {formatMoneyEgp(order.unitPrice, locale)}
            </p>
          </div>
          <div className="border-x border-navy/10 px-1">
            <p className="text-[11px] text-muted-foreground">
              {isAr ? "المستهدف" : "Target"}
            </p>
            <p className="mt-0.5 text-xs font-bold text-navy" dir="ltr">
              {order.targetQuantity.toLocaleString("en-US")}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">
              {isAr ? "المتبقي" : "Remaining"}
            </p>
            <p className="mt-0.5 text-xs font-bold text-navy" dir="ltr">
              {order.remainingQuantity.toLocaleString("en-US")}
            </p>
          </div>
        </div>

        <div className="mt-3.5 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">
              {isAr ? "نسبة الإنجاز" : "Progress"}
            </span>
            <span className="font-bold text-navy" dir="ltr">
              {order.progressPercent}%
            </span>
          </div>
          <div
            className="h-2.5 w-full overflow-hidden rounded-full bg-navy/10"
            role="progressbar"
            aria-valuenow={order.progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-lime transition-all"
              style={{ width: `${order.progressPercent}%` }}
            />
          </div>
          {deliveryDate ? (
            <p className="inline-flex items-center gap-1 pt-0.5 text-[11px] text-muted-foreground">
              <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>
                {isAr ? "التسليم: " : "Delivery: "}
                {new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-GB", {
                  dateStyle: "medium",
                }).format(new Date(deliveryDate))}
              </span>
            </p>
          ) : null}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 pt-1">
          <Link href={`/orders/${order.id}`} className="block">
            <Button
              variant="primary"
              size="sm"
              className="min-h-[44px] w-full text-xs"
            >
              <span>{t.common.details}</span>
              <ArrowIcon className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </Link>
          <Link href={`/orders/${order.id}#participate`} className="block">
            <Button
              variant="accent"
              size="sm"
              className="min-h-[44px] w-full text-xs font-bold"
            >
              {isAr ? "طلب المشاركة" : "Participate"}
            </Button>
          </Link>
        </div>
      </div>
    </article>
  );
}
