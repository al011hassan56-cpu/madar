import type { OrderStatus } from "@prisma/client";
import { orderStatusLabel } from "@/lib/admin-labels";
import type { Locale } from "@/lib/i18n/config";
import type { DashboardAnalytics } from "@/server/services/admin.service";

function EmptyChart({ text }: { text: string }) {
  return (
    <div className="flex h-36 items-center justify-center rounded-lg border border-dashed border-navy/15 text-xs text-muted-foreground">
      {text}
    </div>
  );
}

function HorizontalBarChart({
  items,
  emptyText,
  accent,
}: {
  items: { label: string; value: number }[];
  emptyText: string;
  accent?: boolean;
}) {
  if (items.length === 0) return <EmptyChart text={emptyText} />;
  const max = Math.max(1, ...items.map((i) => i.value));

  return (
    <div className="space-y-2.5">
      {items.map((item) => {
        const pct = Math.max(4, Math.round((item.value / max) * 100));
        return (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="truncate font-medium text-navy">
                {item.label}
              </span>
              <span className="font-bold text-navy" dir="ltr">
                {item.value.toLocaleString("en-US")}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-navy/10">
              <div
                className={
                  accent
                    ? "h-full rounded-full bg-lime"
                    : "h-full rounded-full bg-navy"
                }
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function PairedBarChart({
  items,
  primaryLabel,
  secondaryLabel,
  emptyText,
}: {
  items: { label: string; primary: number; secondary: number }[];
  primaryLabel: string;
  secondaryLabel: string;
  emptyText: string;
}) {
  if (items.length === 0) return <EmptyChart text={emptyText} />;
  const max = Math.max(
    1,
    ...items.flatMap((i) => [i.primary, i.secondary]),
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-navy/25" />
          {primaryLabel}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-lime" />
          {secondaryLabel}
        </span>
      </div>

      <div className="space-y-2.5">
        {items.map((item) => (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono font-semibold text-navy" dir="ltr">
                {item.label}
              </span>
              <span className="text-[11px] text-muted-foreground" dir="ltr">
                {item.secondary.toLocaleString("en-US")} /{" "}
                {item.primary.toLocaleString("en-US")}
              </span>
            </div>
            <div className="space-y-1">
              <div className="h-2 w-full overflow-hidden rounded-full bg-navy/5">
                <div
                  className="h-full rounded-full bg-navy/30"
                  style={{
                    width: `${Math.max(item.primary > 0 ? 3 : 0, Math.round((item.primary / max) * 100))}%`,
                  }}
                />
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-navy/5">
                <div
                  className="h-full rounded-full bg-lime"
                  style={{
                    width: `${Math.max(item.secondary > 0 ? 3 : 0, Math.round((item.secondary / max) * 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DashboardCharts({
  charts,
  locale,
}: {
  charts: DashboardAnalytics["charts"];
  locale: Locale;
}) {
  const isAr = locale === "ar";
  const emptyText = isAr
    ? "لا توجد بيانات كافية للرسم البياني بعد"
    : "No data recorded yet";

  const statusItems = charts.ordersByStatus.map((s) => ({
    label: orderStatusLabel(s.key as OrderStatus, locale),
    value: s.count,
  }));

  const monthlyMax = Math.max(1, ...charts.monthlyOrders.map((m) => m.count));

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="rounded-xl border border-navy/10 bg-white p-5">
        <h3 className="mb-4 text-sm font-bold text-navy">
          {isAr ? "الأوردرات حسب الحالة" : "Orders by Status"}
        </h3>
        <HorizontalBarChart items={statusItems} emptyText={emptyText} />
      </div>

      <div className="rounded-xl border border-navy/10 bg-white p-5">
        <h3 className="mb-4 text-sm font-bold text-navy">
          {isAr ? "الأوردرات الشهرية" : "Monthly Orders"}
        </h3>
        {charts.monthlyOrders.length === 0 ? (
          <EmptyChart text={emptyText} />
        ) : (
          <div className="flex h-40 items-end justify-around gap-2 pt-4">
            {charts.monthlyOrders.map((m) => {
              const heightPct = Math.max(8, Math.round((m.count / monthlyMax) * 100));
              return (
                <div
                  key={m.month}
                  className="flex flex-1 flex-col items-center gap-1.5"
                >
                  <span className="text-xs font-bold text-navy" dir="ltr">
                    {m.count}
                  </span>
                  <div className="flex h-28 w-full max-w-[44px] items-end rounded-t-md bg-navy/10">
                    <div
                      className="w-full rounded-t-md bg-navy"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[10px] text-muted-foreground" dir="ltr">
                    {m.month.slice(2)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-navy/10 bg-white p-5">
        <h3 className="mb-4 text-sm font-bold text-navy">
          {isAr ? "أداء الإنتاج" : "Production Performance"}
        </h3>
        <PairedBarChart
          items={charts.productionPerformance.map((p) => ({
            label: p.label,
            primary: p.planned,
            secondary: p.produced,
          }))}
          primaryLabel={isAr ? "المخطط" : "Planned"}
          secondaryLabel={isAr ? "المنتَج" : "Produced"}
          emptyText={emptyText}
        />
      </div>

      <div className="rounded-xl border border-navy/10 bg-white p-5">
        <h3 className="mb-4 text-sm font-bold text-navy">
          {isAr ? "أداء التسليم" : "Delivery Performance"}
        </h3>
        <PairedBarChart
          items={charts.deliveryPerformance.map((d) => ({
            label: d.label,
            primary: d.target,
            secondary: d.delivered,
          }))}
          primaryLabel={isAr ? "المستهدف" : "Target"}
          secondaryLabel={isAr ? "المسلَّم" : "Delivered"}
          emptyText={emptyText}
        />
      </div>

      <div className="rounded-xl border border-navy/10 bg-white p-5">
        <h3 className="mb-4 text-sm font-bold text-navy">
          {isAr ? "الأوردرات حسب المصنع" : "Orders by Factory"}
        </h3>
        <HorizontalBarChart
          items={charts.ordersByFactory.map((f) => ({
            label: f.label,
            value: f.count,
          }))}
          emptyText={emptyText}
          accent
        />
      </div>

      <div className="rounded-xl border border-navy/10 bg-white p-5">
        <h3 className="mb-4 text-sm font-bold text-navy">
          {isAr ? "الأوردرات حسب الفئة" : "Orders by Product Category"}
        </h3>
        <HorizontalBarChart
          items={charts.ordersByCategory.map((c) => ({
            label: c.label,
            value: c.count,
          }))}
          emptyText={emptyText}
        />
      </div>
    </div>
  );
}
