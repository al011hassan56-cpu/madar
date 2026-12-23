"use client";

import { useState, useTransition } from "react";
import { Download, Filter, Printer, RotateCcw } from "lucide-react";
import type { OrderStatus } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { ORDER_STATUS_LABELS, orderStatusLabel } from "@/lib/admin-labels";
import type { Locale } from "@/lib/i18n/config";
import type {
  BiComparisonGranularity,
  BiFilters,
  BiPeriodPreset,
} from "@/server/services/bi.service";
import { logBiPrintAction } from "@/server/actions/bi";

type Props = {
  locale: Locale;
  filters: BiFilters;
  facets: {
    cities: string[];
    factories: string[];
    categories: string[];
  };
  exportQuery: string;
  periodSummary: string;
};

export function BiFiltersBar({
  locale,
  filters,
  facets,
  exportQuery,
  periodSummary,
}: Props) {
  const isAr = locale === "ar";
  const [period, setPeriod] = useState<BiPeriodPreset>(filters.period ?? "all");
  const [comparison, setComparison] = useState<BiComparisonGranularity>(
    filters.comparison ?? "monthly",
  );
  const [printing, startPrint] = useTransition();

  const handlePrint = () => {
    startPrint(async () => {
      await logBiPrintAction(periodSummary);
      window.print();
    });
  };

  return (
    <div className="space-y-3 rounded-2xl border border-navy/10 bg-white p-4 sm:p-5 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-xs font-bold text-navy">
          <Filter className="h-4 w-4" aria-hidden="true" />
          {isAr ? "فلاتر التحليل والمقارنة الزمنية" : "Analytics Filters & Comparison"}
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`/api/admin/bi/export?format=xlsx${exportQuery ? `&${exportQuery}` : ""}`}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-lime px-3 py-1.5 text-xs font-bold text-navy transition-opacity hover:opacity-90"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Excel</span>
          </a>
          <a
            href={`/api/admin/bi/export?format=csv${exportQuery ? `&${exportQuery}` : ""}`}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-navy/20 bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:bg-mist"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>CSV</span>
          </a>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handlePrint}
            disabled={printing}
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isAr ? "PDF / طباعة" : "PDF / Print"}</span>
          </Button>
        </div>
      </div>

      <form
        method="GET"
        action="/admin/bi"
        className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
      >
        <select
          name="period"
          value={period}
          onChange={(e) => setPeriod(e.target.value as BiPeriodPreset)}
          aria-label={isAr ? "الفترة الزمنية" : "Time period"}
          className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-xs text-navy"
        >
          <option value="all">{isAr ? "كل الفترات" : "All time"}</option>
          <option value="7d">{isAr ? "آخر 7 أيام" : "Last 7 days"}</option>
          <option value="30d">{isAr ? "آخر 30 يوماً" : "Last 30 days"}</option>
          <option value="90d">{isAr ? "آخر 90 يوماً" : "Last 90 days"}</option>
          <option value="ytd">{isAr ? "من بداية العام" : "Year to date"}</option>
          <option value="custom">{isAr ? "فترة مخصصة" : "Custom range"}</option>
        </select>

        <select
          name="comparison"
          value={comparison}
          onChange={(e) => setComparison(e.target.value as BiComparisonGranularity)}
          aria-label={isAr ? "نوع المقارنة" : "Comparison granularity"}
          className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-xs text-navy"
        >
          <option value="monthly">{isAr ? "مقارنة شهرية" : "Monthly"}</option>
          <option value="quarterly">{isAr ? "مقارنة ربع سنوية" : "Quarterly"}</option>
          <option value="yearly">{isAr ? "مقارنة سنوية" : "Yearly"}</option>
        </select>

        <select
          name="status"
          defaultValue={filters.status ?? ""}
          aria-label={isAr ? "الحالة" : "Status"}
          className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-xs text-navy"
        >
          <option value="">{isAr ? "كل الحالات" : "All statuses"}</option>
          {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
            <option key={st} value={st}>
              {orderStatusLabel(st, locale)}
            </option>
          ))}
        </select>

        <select
          name="factory"
          defaultValue={filters.factory ?? ""}
          aria-label={isAr ? "المصنع" : "Factory"}
          className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-xs text-navy"
        >
          <option value="">{isAr ? "كل المصانع" : "All factories"}</option>
          {facets.factories.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>

        <select
          name="city"
          defaultValue={filters.city ?? ""}
          aria-label={isAr ? "المحافظة / المدينة" : "City / Governorate"}
          className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-xs text-navy"
        >
          <option value="">{isAr ? "كل المحافظات / المدن" : "All cities"}</option>
          {facets.cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          name="category"
          defaultValue={filters.category ?? ""}
          aria-label={isAr ? "فئة المنتج" : "Product category"}
          className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-xs text-navy"
        >
          <option value="">{isAr ? "كل فئات المنتجات" : "All categories"}</option>
          {facets.categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        {period === "custom" ? (
          <>
            <input
              type="date"
              name="dateFrom"
              defaultValue={filters.dateFrom ?? ""}
              aria-label={isAr ? "من تاريخ" : "From date"}
              className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-xs text-navy"
            />
            <input
              type="date"
              name="dateTo"
              defaultValue={filters.dateTo ?? ""}
              aria-label={isAr ? "إلى تاريخ" : "To date"}
              className="h-10 rounded-lg border border-navy/20 bg-white px-3 text-xs text-navy"
            />
          </>
        ) : null}

        <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-2">
          <Button type="submit" variant="primary" size="sm" className="flex-1">
            {isAr ? "تطبيق الفلاتر" : "Apply Filters"}
          </Button>
          <a
            href="/admin/bi"
            className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-navy/20 px-3 text-xs font-medium text-navy hover:bg-mist"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isAr ? "إعادة ضبط" : "Reset"}</span>
          </a>
        </div>
      </form>
    </div>
  );
}
