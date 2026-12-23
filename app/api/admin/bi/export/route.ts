import { NextResponse } from "next/server";
import type { OrderStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { ALL_ORDER_STATUS_ENUM } from "@/lib/admin-validation";
import { buildCsvBuffer, buildXlsxBuffer } from "@/lib/xlsx-export";
import { logActivity } from "@/server/services/audit.service";
import {
  getCeoBiReport,
  type BiComparisonGranularity,
  type BiPeriodPreset,
} from "@/server/services/bi.service";

export const dynamic = "force-dynamic";

const ALLOWED_PERIODS = new Set<BiPeriodPreset>(["all", "7d", "30d", "90d", "ytd", "custom"]);
const ALLOWED_COMPARISONS = new Set<BiComparisonGranularity>(["monthly", "quarterly", "yearly"]);

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") === "xlsx" ? "xlsx" : "csv";
  const rawPeriod = searchParams.get("period") as BiPeriodPreset | null;
  const rawComparison = searchParams.get("comparison") as BiComparisonGranularity | null;
  const statusParsed = ALL_ORDER_STATUS_ENUM.safeParse(searchParams.get("status"));

  const filters = {
    period: rawPeriod && ALLOWED_PERIODS.has(rawPeriod) ? rawPeriod : "all",
    comparison:
      rawComparison && ALLOWED_COMPARISONS.has(rawComparison)
        ? rawComparison
        : "monthly",
    dateFrom: searchParams.get("dateFrom") || undefined,
    dateTo: searchParams.get("dateTo") || undefined,
    category: searchParams.get("category") || undefined,
    factory: searchParams.get("factory") || undefined,
    city: searchParams.get("city") || undefined,
    status: statusParsed.success ? (statusParsed.data as OrderStatus) : undefined,
  };

  const report = await getCeoBiReport(filters);

  await logActivity({
    userId: user.id,
    action: "BI_REPORT_EXPORTED",
    entityType: "CeoBiReport",
    entityId: format,
    newValue: {
      format,
      period: filters.period,
      comparison: filters.comparison,
      ordersMatched: report.meta.ordersMatched,
    },
  });

  const headers = ["Section", "Metric / Label", "Value", "Extra / Source"];
  const rows: (string | number)[][] = [
    ["Meta", "Period", report.meta.periodLabelEn, report.meta.generatedAt],
    ["Meta", "Orders Matched", report.meta.ordersMatched, `Comparison: ${report.meta.comparison}`],
    ["Executive", "Total Orders", report.executive.totalOrders, "orders"],
    ["Executive", "Active Orders", report.executive.activeOrders, "non-closed"],
    ["Executive", "Completed Orders", report.executive.completedOrders, "COMPLETED"],
    ["Executive", "Delayed Orders", report.executive.delayedOrders, "due < today"],
    ["Executive", "Cancelled Orders", report.executive.cancelledOrders, "CANCELLED"],
    ["Executive", "Total Order Value (EGP)", report.executive.totalOrderValueEgp, "non-cancelled orders.totalBudget"],
    ["Executive", "Recorded Sales Value (EGP)", report.executive.recordedSalesValueEgp, "DELIVERED/COMPLETED only"],
    ["Executive", "Collected Revenue (EGP)", report.executive.collectedRevenueEgp, "payment_transactions CAPTURED"],
    ["Executive", "Outstanding Sales (EGP)", report.executive.outstandingSalesEgp, "recordedSales - collected"],
    ["Executive", "Estimated Gross Margin (EGP)", report.executive.estimatedGrossMarginEgp, "estimated only"],
    ["Executive", "Actual Gross Margin (EGP)", report.financialAnalytics.actualGrossMarginEgp ?? "INSUFFICIENT_DATA", "requires DELIVERED/COMPLETED + OrderExpense"],
    ["Executive", "Average Order Value (EGP)", report.executive.avgOrderValueEgp, "totalOrderValue / non-cancelled"],
    ["Executive", "Active Customers", report.executive.activeCustomersCount, `Registered: ${report.executive.registeredCustomersCount}`],
    ["Executive", "Registered Factories", report.executive.registeredFactoriesCount, "factories"],
    ["Executive", "Completion Rate (%)", report.executive.completionRatePct ?? "N/A", "completed / total"],
    ["Orders", "Target Qty", report.ordersAnalytics.quantities.target, "units"],
    ["Orders", "Produced Qty", report.ordersAnalytics.quantities.produced, "units"],
    ["Orders", "Delivered Qty", report.ordersAnalytics.quantities.delivered, "units"],
    ["Orders", "Remaining Qty", report.ordersAnalytics.quantities.remaining, "units"],
    ["Orders", "Avg Execution Days", report.ordersAnalytics.avgExecutionDays ?? "INSUFFICIENT_DATA", "orders with actualCompletionDate"],
    ["Orders", "Delay Rate (%)", report.ordersAnalytics.delayRatePct ?? "N/A", "delayed / active"],
    ["Orders", "Cancellation Rate (%)", report.ordersAnalytics.cancellationRatePct ?? "N/A", "cancelled / total"],
    ["Customers", "Total Registered", report.customerAnalytics.totalCustomers, "customers"],
    ["Customers", "New In Period", report.customerAnalytics.newCustomersInPeriod, report.meta.periodLabelEn],
    ["Customers", "Repeat Purchase Rate (%)", report.customerAnalytics.repeatPurchaseRatePct ?? "N/A", `Repeat: ${report.customerAnalytics.repeatCustomers}`],
    ["Financial", "Est. Manufacturing Cost (EGP)", report.financialAnalytics.estimatedManufacturingCostEgp, "unitCost * targetQty"],
    ["Financial", "Est. Additional Expenses (EGP)", report.financialAnalytics.estimatedExpensesEgp, "orders.estimatedExpenses"],
    ["Financial", "Actual Recorded Expenses (EGP)", report.financialAnalytics.recordedExpensesTotalEgp, "order_expenses"],
    ["Marketing", "Participation Requests (Total)", report.marketingAnalytics.participationRequestsTotal, "order_participations"],
    ["Marketing", "WhatsApp Redirected", report.marketingAnalytics.whatsappRedirectedCount, "whatsappRedirectedAt != null"],
    ["Marketing", "Ad Campaigns / CPL / CAC", "INSUFFICIENT_DATA", "No ad spend / lead source schema"],
  ];

  for (const s of report.ordersAnalytics.byStatus) {
    rows.push(["Orders By Status", s.status, s.count, `Value EGP: ${s.valueEgp}`]);
  }
  for (const f of report.factoryPerformance) {
    rows.push([
      "Factory Performance",
      `${f.name} (${f.city})`,
      f.totalOrders,
      `OnTime: ${f.onTimeRatePct ?? "N/A"}% | QC: ${f.qcPassRatePct ?? "N/A"}% | Produced: ${f.producedQty}`,
    ]);
  }
  for (const e of report.financialAnalytics.expectedVsActual) {
    rows.push([
      "Expected vs Actual",
      e.code,
      e.actualCostEgp,
      `Est: ${e.estCostEgp} | Variance: ${e.varianceEgp} | HasActual: ${e.hasActualExpenses}`,
    ]);
  }

  if (format === "xlsx") {
    const buffer = buildXlsxBuffer("MADAR CEO BI", headers, rows);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="madar-ceo-bi-report.xlsx"',
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  }

  const csvBuffer = buildCsvBuffer(headers, rows);
  return new NextResponse(new Uint8Array(csvBuffer), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="madar-ceo-bi-report.csv"',
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
