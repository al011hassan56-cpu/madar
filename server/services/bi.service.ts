import {
  OrderStatus,
  type ExpenseCategory,
  type Prisma,
} from "@prisma/client";
import {
  decimalLikeToString,
  minorToFixedString,
  parseMoneyToMinor,
  subtractMoneyStrings,
  sumMoneyStrings,
} from "@/lib/money";
import { prisma } from "@/lib/prisma";

export type BiPeriodPreset = "all" | "7d" | "30d" | "90d" | "ytd" | "custom";
export type BiComparisonGranularity = "monthly" | "quarterly" | "yearly";

export type BiFilters = {
  period?: BiPeriodPreset;
  dateFrom?: string;
  dateTo?: string;
  comparison?: BiComparisonGranularity;
  category?: string;
  factory?: string;
  city?: string;
  status?: OrderStatus;
};

const CANCELLED_ONLY: OrderStatus[] = ["CANCELLED"];
const DELIVERED_OR_COMPLETED: OrderStatus[] = ["DELIVERED", "COMPLETED"];
const CLOSED_STATUSES: OrderStatus[] = ["COMPLETED", "CANCELLED"];

function resolveDateRange(filters: BiFilters): {
  gte?: Date;
  lte?: Date;
  labelAr: string;
  labelEn: string;
} {
  const now = new Date();
  const period = filters.period ?? "all";

  if (period === "7d") {
    const start = new Date(now);
    start.setDate(start.getDate() - 7);
    start.setHours(0, 0, 0, 0);
    return { gte: start, lte: now, labelAr: "آخر 7 أيام", labelEn: "Last 7 days" };
  }
  if (period === "30d") {
    const start = new Date(now);
    start.setDate(start.getDate() - 30);
    start.setHours(0, 0, 0, 0);
    return { gte: start, lte: now, labelAr: "آخر 30 يوماً", labelEn: "Last 30 days" };
  }
  if (period === "90d") {
    const start = new Date(now);
    start.setDate(start.getDate() - 90);
    start.setHours(0, 0, 0, 0);
    return { gte: start, lte: now, labelAr: "آخر 90 يوماً", labelEn: "Last 90 days" };
  }
  if (period === "ytd") {
    const start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
    return {
      gte: start,
      lte: now,
      labelAr: `من بداية ${now.getFullYear()}`,
      labelEn: `Year to date (${now.getFullYear()})`,
    };
  }
  if (period === "custom" && (filters.dateFrom || filters.dateTo)) {
    const gte =
      filters.dateFrom && !Number.isNaN(Date.parse(filters.dateFrom))
        ? new Date(filters.dateFrom)
        : undefined;
    let lte: Date | undefined;
    if (filters.dateTo && !Number.isNaN(Date.parse(filters.dateTo))) {
      lte = new Date(filters.dateTo);
      lte.setHours(23, 59, 59, 999);
    }
    const fromTxt = filters.dateFrom ?? "…";
    const toTxt = filters.dateTo ?? "…";
    return {
      gte,
      lte,
      labelAr: `من ${fromTxt} إلى ${toTxt}`,
      labelEn: `${fromTxt} to ${toTxt}`,
    };
  }

  return { labelAr: "كل الفترات المتاحة", labelEn: "All recorded time" };
}

function formatBucket(date: Date, granularity: BiComparisonGranularity): string {
  const y = date.getUTCFullYear();
  if (granularity === "yearly") return String(y);
  if (granularity === "quarterly") {
    const q = Math.floor(date.getUTCMonth() / 3) + 1;
    return `${y}-Q${q}`;
  }
  return `${y}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function divideMoneyMinor(totalMinor: bigint, count: number): string {
  if (count <= 0) return "0.00";
  return minorToFixedString(totalMinor / BigInt(count));
}

function safePct(part: number, total: number): number | null {
  if (total <= 0) return null;
  return Math.round((part * 1000) / total) / 10;
}

function groupAllCount(
  c: true | { _all?: number } | undefined,
): number {
  if (c && typeof c === "object" && typeof c._all === "number") {
    return c._all;
  }
  return 0;
}

export type CeoBiReport = {
  meta: {
    periodLabelAr: string;
    periodLabelEn: string;
    comparison: BiComparisonGranularity;
    generatedAt: string;
    ordersMatched: number;
    hasActiveFilters: boolean;
  };
  facets: {
    cities: string[];
    factories: string[];
    categories: string[];
  };
  executive: {
    totalOrders: number;
    activeOrders: number;
    completedOrders: number;
    delayedOrders: number;
    cancelledOrders: number;
    totalOrderValueEgp: string;
    recordedSalesValueEgp: string;
    openPipelineValueEgp: string;
    collectedRevenueEgp: string;
    outstandingSalesEgp: string;
    estimatedGrossMarginEgp: string;
    avgOrderValueEgp: string;
    activeCustomersCount: number;
    registeredCustomersCount: number;
    registeredFactoriesCount: number;
    completionRatePct: number | null;
  };
  ordersAnalytics: {
    byStatus: { status: OrderStatus; count: number; valueEgp: string }[];
    byProductType: { label: string; count: number; targetQty: number; valueEgp: string }[];
    topProducts: {
      id: string;
      code: string;
      titleAr: string;
      titleEn: string;
      targetQty: number;
      producedQty: number;
      participationQty: number;
      valueEgp: string;
    }[];
    avgExecutionDays: number | null;
    delayRatePct: number | null;
    cancellationRatePct: number | null;
    quantities: {
      target: number;
      produced: number;
      delivered: number;
      remaining: number;
    };
    delayedOrderItems: {
      id: string;
      code: string;
      titleAr: string;
      titleEn: string;
      factoryName: string;
      dueDate: string;
      daysLate: number;
      status: OrderStatus;
    }[];
    atRiskOrderItems: {
      id: string;
      code: string;
      titleAr: string;
      titleEn: string;
      factoryName: string;
      dueDate: string;
      daysLeft: number;
      progressPct: number;
    }[];
  };
  customerAnalytics: {
    totalCustomers: number;
    newCustomersInPeriod: number;
    activeCustomers: number;
    repeatCustomers: number;
    repeatPurchaseRatePct: number | null;
    avgValuePerCustomerEgp: string;
    byCity: { city: string; customersCount: number; ordersCount: number; valueEgp: string }[];
    topCustomers: {
      id: string;
      name: string;
      type: string;
      city: string | null;
      ordersCount: number;
      completedCount: number;
      totalValueEgp: string;
    }[];
    platformParticipantsCount: number;
  };
  factoryPerformance: {
    name: string;
    city: string;
    totalOrders: number;
    activeOrders: number;
    completedOrders: number;
    delayedOrders: number;
    targetQty: number;
    producedQty: number;
    onTimeRatePct: number | null;
    avgProductionDays: number | null;
    qcInspectedQty: number;
    qcAcceptedQty: number;
    qcPassRatePct: number | null;
  }[];
  financialAnalytics: {
    recordedOrderValueEgp: string;
    recordedSalesValueEgp: string;
    estimatedManufacturingCostEgp: string;
    estimatedExpensesEgp: string;
    estimatedTotalCostEgp: string;
    estimatedGrossMarginEgp: string;
    recordedExpensesTotalEgp: string;
    expensesByCategory: { category: ExpenseCategory; amountEgp: string }[];
    collectedPaymentsEgp: string;
    outstandingSalesEgp: string;
    actualGrossMarginEgp: string | null;
    actualMarginOrdersCount: number;
    expectedVsActual: {
      id: string;
      code: string;
      titleAr: string;
      titleEn: string;
      status: OrderStatus;
      salesValueEgp: string;
      estCostEgp: string;
      actualCostEgp: string;
      varianceEgp: string;
      hasActualExpenses: boolean;
    }[];
    missingDataNotesAr: string[];
    missingDataNotesEn: string[];
  };
  marketingAnalytics: {
    hasMarketingSchema: false;
    participationRequestsTotal: number;
    participationRequestsApproved: number;
    participationRequestsPending: number;
    whatsappRedirectedCount: number;
    participationApprovalRatePct: number | null;
    missingSourcesAr: string[];
    missingSourcesEn: string[];
  };
  timeSeries: {
    bucket: string;
    ordersCount: number;
    orderValueEgp: string;
    salesValueEgp: string;
    expensesEgp: string;
    targetQty: number;
    producedQty: number;
  }[];
};

export async function getCeoBiReport(filters: BiFilters = {}): Promise<CeoBiReport> {
  const comparison: BiComparisonGranularity = filters.comparison ?? "monthly";
  const range = resolveDateRange(filters);

  const orderWhere: Prisma.OrderWhereInput = { isArchived: false };
  if (range.gte || range.lte) {
    orderWhere.createdAt = {
      ...(range.gte ? { gte: range.gte } : {}),
      ...(range.lte ? { lte: range.lte } : {}),
    };
  }
  if (filters.category) orderWhere.productCategory = filters.category;
  if (filters.factory) orderWhere.factoryName = filters.factory;
  if (filters.city) orderWhere.city = filters.city;
  if (filters.status) orderWhere.status = filters.status;

  const hasActiveFilters = Boolean(
    (filters.period && filters.period !== "all") ||
      filters.category ||
      filters.factory ||
      filters.city ||
      filters.status,
  );

  const [
    facetsRows,
    orders,
    statusGroup,
    totalCustomers,
    newCustomersInPeriod,
    customersList,
    registeredFactoriesCount,
    factoriesList,
    expenseCategoryGroup,
    capturedPaymentsAgg,
    participationAgg,
    participationsByStatus,
    whatsappRedirectedCount,
    distinctParticipants,
    qcRows,
  ] = await prisma.$transaction([
    prisma.order.findMany({
      where: { isArchived: false },
      select: { city: true, factoryName: true, productCategory: true },
      distinct: ["city", "factoryName", "productCategory"],
    }),
    prisma.order.findMany({
      where: orderWhere,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        code: true,
        titleAr: true,
        titleEn: true,
        status: true,
        city: true,
        factoryId: true,
        factoryName: true,
        customerId: true,
        productCategory: true,
        productType: true,
        targetQuantity: true,
        producedQuantity: true,
        deliveredQuantity: true,
        unitManufacturingCost: true,
        totalBudget: true,
        totalEstimatedCost: true,
        estimatedExpenses: true,
        estimatedGrossMargin: true,
        startDate: true,
        expectedEndDate: true,
        finalDeliveryDate: true,
        actualCompletionDate: true,
        createdAt: true,
        customer: { select: { id: true, name: true, type: true, city: true } },
        expenses: { select: { amount: true, expenseDate: true, category: true } },
        participations: {
          where: { status: { in: ["PENDING", "APPROVED"] } },
          select: { quantity: true },
        },
      },
    }),
    prisma.order.groupBy({
      by: ["status"],
      where: orderWhere,
      orderBy: { status: "asc" },
      _count: { _all: true },
      _sum: { totalBudget: true },
    }),
    prisma.customer.count(),
    prisma.customer.count({
      where:
        range.gte || range.lte
          ? {
              createdAt: {
                ...(range.gte ? { gte: range.gte } : {}),
                ...(range.lte ? { lte: range.lte } : {}),
              },
            }
          : undefined,
    }),
    prisma.customer.findMany({
      select: { id: true, name: true, type: true, city: true },
    }),
    prisma.factory.count(),
    prisma.factory.findMany({ select: { id: true, name: true, city: true } }),
    prisma.orderExpense.groupBy({
      by: ["category"],
      where: {
        order: orderWhere,
      },
      orderBy: { category: "asc" },
      _sum: { amount: true },
    }),
    prisma.paymentTransaction.aggregate({
      where: { status: "CAPTURED" },
      _sum: { amount: true },
    }),
    prisma.orderParticipation.count({
      where:
        range.gte || range.lte
          ? {
              createdAt: {
                ...(range.gte ? { gte: range.gte } : {}),
                ...(range.lte ? { lte: range.lte } : {}),
              },
            }
          : undefined,
    }),
    prisma.orderParticipation.groupBy({
      by: ["status"],
      where:
        range.gte || range.lte
          ? {
              createdAt: {
                ...(range.gte ? { gte: range.gte } : {}),
                ...(range.lte ? { lte: range.lte } : {}),
              },
            }
          : undefined,
      orderBy: { status: "asc" },
      _count: { _all: true },
    }),
    prisma.orderParticipation.count({
      where: {
        whatsappRedirectedAt: { not: null },
        ...(range.gte || range.lte
          ? {
              createdAt: {
                ...(range.gte ? { gte: range.gte } : {}),
                ...(range.lte ? { lte: range.lte } : {}),
              },
            }
          : {}),
      },
    }),
    prisma.orderParticipation.findMany({
      distinct: ["userId"],
      select: { userId: true },
    }),
    prisma.qualityInspection.findMany({
      where: { order: orderWhere },
      select: {
        orderId: true,
        inspectedQuantity: true,
        acceptedQuantity: true,
        order: { select: { factoryName: true } },
      },
    }),
  ]);

  const nowMs = Date.now();
  const nonCancelledOrders = orders.filter(
    (o) => !CANCELLED_ONLY.includes(o.status),
  );
  const activeOrders = orders.filter((o) => !CLOSED_STATUSES.includes(o.status));
  const completedOrders = orders.filter((o) => o.status === "COMPLETED");
  const deliveredOrCompleted = orders.filter((o) =>
    DELIVERED_OR_COMPLETED.includes(o.status),
  );
  const cancelledOrders = orders.filter((o) => o.status === "CANCELLED");

  const delayedOrderItems: CeoBiReport["ordersAnalytics"]["delayedOrderItems"] = [];
  const atRiskOrderItems: CeoBiReport["ordersAnalytics"]["atRiskOrderItems"] = [];

  for (const o of activeOrders) {
    if (o.status === "DELIVERED") continue;
    const due = o.finalDeliveryDate ?? o.expectedEndDate;
    if (!due) continue;
    const diffDays = Math.ceil((due.getTime() - nowMs) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) {
      delayedOrderItems.push({
        id: o.id,
        code: o.code,
        titleAr: o.titleAr,
        titleEn: o.titleEn,
        factoryName: o.factoryName,
        dueDate: due.toISOString(),
        daysLate: Math.abs(diffDays),
        status: o.status,
      });
    } else if (diffDays <= 7) {
      const progressPct =
        o.targetQuantity > 0
          ? Math.min(100, Math.floor((o.producedQuantity * 100) / o.targetQuantity))
          : 0;
      if (progressPct < 90) {
        atRiskOrderItems.push({
          id: o.id,
          code: o.code,
          titleAr: o.titleAr,
          titleEn: o.titleEn,
          factoryName: o.factoryName,
          dueDate: due.toISOString(),
          daysLeft: diffDays,
          progressPct,
        });
      }
    }
  }

  // Exact BigInt financial totals
  const totalOrderValueEgp = sumMoneyStrings(
    nonCancelledOrders.map((o) => decimalLikeToString(o.totalBudget)),
  );
  const recordedSalesValueEgp = sumMoneyStrings(
    deliveredOrCompleted.map((o) => decimalLikeToString(o.totalBudget)),
  );
  const openPipelineValueEgp = subtractMoneyStrings(
    totalOrderValueEgp,
    recordedSalesValueEgp,
  );
  const collectedRevenueEgp = decimalLikeToString(capturedPaymentsAgg._sum.amount);
  const outstandingMinor =
    parseMoneyToMinor(recordedSalesValueEgp) - parseMoneyToMinor(collectedRevenueEgp);
  const outstandingSalesEgp = minorToFixedString(
    outstandingMinor > BigInt(0) ? outstandingMinor : BigInt(0),
  );
  const estimatedGrossMarginEgp = sumMoneyStrings(
    nonCancelledOrders.map((o) => decimalLikeToString(o.estimatedGrossMargin)),
  );
  const estimatedManufacturingCostEgp = sumMoneyStrings(
    nonCancelledOrders.map((o) =>
      minorToFixedString(
        parseMoneyToMinor(decimalLikeToString(o.unitManufacturingCost)) *
          BigInt(o.targetQuantity),
      ),
    ),
  );
  const estimatedExpensesEgp = sumMoneyStrings(
    nonCancelledOrders.map((o) => decimalLikeToString(o.estimatedExpenses)),
  );
  const estimatedTotalCostEgp = sumMoneyStrings(
    nonCancelledOrders.map((o) => decimalLikeToString(o.totalEstimatedCost)),
  );
  const avgOrderValueEgp = divideMoneyMinor(
    parseMoneyToMinor(totalOrderValueEgp),
    nonCancelledOrders.length,
  );

  // Quantities
  const targetTotal = nonCancelledOrders.reduce((s, o) => s + o.targetQuantity, 0);
  const producedTotal = nonCancelledOrders.reduce((s, o) => s + o.producedQuantity, 0);
  const deliveredTotal = nonCancelledOrders.reduce((s, o) => s + o.deliveredQuantity, 0);
  const remainingTotal = Math.max(0, targetTotal - producedTotal);

  // Execution duration (only orders with BOTH startDate/createdAt and actualCompletionDate)
  const completedDurations: number[] = [];
  for (const o of deliveredOrCompleted) {
    if (!o.actualCompletionDate) continue;
    const start = o.startDate ?? o.createdAt;
    const days = Math.max(
      0,
      Math.round((o.actualCompletionDate.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)),
    );
    completedDurations.push(days);
  }
  const avgExecutionDays =
    completedDurations.length > 0
      ? Math.round(
          (completedDurations.reduce((s, v) => s + v, 0) * 10) / completedDurations.length,
        ) / 10
      : null;

  // By product type
  const productTypeMap = new Map<
    string,
    { count: number; targetQty: number; values: string[] }
  >();
  for (const o of nonCancelledOrders) {
    const label = o.productType?.trim() || o.productCategory?.trim() || "غير مصنف";
    const entry = productTypeMap.get(label) ?? { count: 0, targetQty: 0, values: [] };
    entry.count += 1;
    entry.targetQty += o.targetQuantity;
    entry.values.push(decimalLikeToString(o.totalBudget));
    productTypeMap.set(label, entry);
  }
  const byProductType = Array.from(productTypeMap.entries())
    .map(([label, e]) => ({
      label,
      count: e.count,
      targetQty: e.targetQty,
      valueEgp: sumMoneyStrings(e.values),
    }))
    .sort((a, b) => b.targetQty - a.targetQty);

  // Top products by demand
  const topProducts = nonCancelledOrders
    .map((o) => ({
      id: o.id,
      code: o.code,
      titleAr: o.titleAr,
      titleEn: o.titleEn,
      targetQty: o.targetQuantity,
      producedQty: o.producedQuantity,
      participationQty: o.participations.reduce((s, p) => s + p.quantity, 0),
      valueEgp: decimalLikeToString(o.totalBudget),
    }))
    .sort((a, b) => b.targetQty + b.participationQty - (a.targetQty + a.participationQty))
    .slice(0, 8);

  // Customer Analytics
  const customerOrderStats = new Map<
    string,
    {
      name: string;
      type: string;
      city: string | null;
      ordersCount: number;
      completedCount: number;
      values: string[];
    }
  >();
  for (const o of nonCancelledOrders) {
    if (!o.customer) continue;
    const prev = customerOrderStats.get(o.customer.id) ?? {
      name: o.customer.name,
      type: o.customer.type,
      city: o.customer.city ?? o.city,
      ordersCount: 0,
      completedCount: 0,
      values: [],
    };
    prev.ordersCount += 1;
    if (o.status === "COMPLETED") prev.completedCount += 1;
    prev.values.push(decimalLikeToString(o.totalBudget));
    customerOrderStats.set(o.customer.id, prev);
  }
  const activeCustomersCount = customerOrderStats.size;
  const repeatCustomers = Array.from(customerOrderStats.values()).filter(
    (c) => c.ordersCount >= 2,
  ).length;
  const topCustomers = Array.from(customerOrderStats.entries())
    .map(([id, c]) => ({
      id,
      name: c.name,
      type: c.type,
      city: c.city,
      ordersCount: c.ordersCount,
      completedCount: c.completedCount,
      totalValueEgp: sumMoneyStrings(c.values),
    }))
    .sort((a, b) =>
      parseMoneyToMinor(b.totalValueEgp) > parseMoneyToMinor(a.totalValueEgp)
        ? 1
        : parseMoneyToMinor(b.totalValueEgp) < parseMoneyToMinor(a.totalValueEgp)
          ? -1
          : 0,
    )
    .slice(0, 8);

  const cityMap = new Map<
    string,
    { customers: Set<string>; ordersCount: number; values: string[] }
  >();
  for (const c of customersList) {
    const cityName = c.city?.trim() || "غير محددة";
    const entry = cityMap.get(cityName) ?? {
      customers: new Set<string>(),
      ordersCount: 0,
      values: [],
    };
    entry.customers.add(c.id);
    cityMap.set(cityName, entry);
  }
  for (const o of nonCancelledOrders) {
    const cityName = o.city?.trim() || "غير محددة";
    const entry = cityMap.get(cityName) ?? {
      customers: new Set<string>(),
      ordersCount: 0,
      values: [],
    };
    entry.ordersCount += 1;
    entry.values.push(decimalLikeToString(o.totalBudget));
    if (o.customerId) entry.customers.add(o.customerId);
    cityMap.set(cityName, entry);
  }
  const byCity = Array.from(cityMap.entries())
    .map(([city, e]) => ({
      city,
      customersCount: e.customers.size,
      ordersCount: e.ordersCount,
      valueEgp: sumMoneyStrings(e.values),
    }))
    .sort((a, b) => b.ordersCount - a.ordersCount || b.customersCount - a.customersCount);

  // Factory Performance
  const qcByFactory = new Map<string, { inspected: number; accepted: number }>();
  for (const q of qcRows) {
    const fName = q.order.factoryName;
    const prev = qcByFactory.get(fName) ?? { inspected: 0, accepted: 0 };
    prev.inspected += q.inspectedQuantity;
    prev.accepted += q.acceptedQuantity;
    qcByFactory.set(fName, prev);
  }

  const factoryStatsMap = new Map<
    string,
    {
      city: string;
      totalOrders: number;
      activeOrders: number;
      completedOrders: number;
      delayedOrders: number;
      targetQty: number;
      producedQty: number;
      onTimeMeasured: number;
      onTimeHit: number;
      durations: number[];
    }
  >();
  for (const f of factoriesList) {
    factoryStatsMap.set(f.name, {
      city: f.city,
      totalOrders: 0,
      activeOrders: 0,
      completedOrders: 0,
      delayedOrders: 0,
      targetQty: 0,
      producedQty: 0,
      onTimeMeasured: 0,
      onTimeHit: 0,
      durations: [],
    });
  }
  for (const o of nonCancelledOrders) {
    const prev = factoryStatsMap.get(o.factoryName) ?? {
      city: o.city,
      totalOrders: 0,
      activeOrders: 0,
      completedOrders: 0,
      delayedOrders: 0,
      targetQty: 0,
      producedQty: 0,
      onTimeMeasured: 0,
      onTimeHit: 0,
      durations: [],
    };
    prev.totalOrders += 1;
    if (!CLOSED_STATUSES.includes(o.status)) prev.activeOrders += 1;
    if (DELIVERED_OR_COMPLETED.includes(o.status)) prev.completedOrders += 1;
    prev.targetQty += o.targetQuantity;
    prev.producedQty += o.producedQuantity;

    const due = o.finalDeliveryDate ?? o.expectedEndDate;
    if (!CLOSED_STATUSES.includes(o.status) && o.status !== "DELIVERED" && due && due.getTime() < nowMs) {
      prev.delayedOrders += 1;
    }
    if (DELIVERED_OR_COMPLETED.includes(o.status) && o.actualCompletionDate) {
      const start = o.startDate ?? o.createdAt;
      prev.durations.push(
        Math.max(
          0,
          Math.round((o.actualCompletionDate.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)),
        ),
      );
      if (due) {
        prev.onTimeMeasured += 1;
        if (o.actualCompletionDate.getTime() <= due.getTime()) {
          prev.onTimeHit += 1;
        }
      }
    }
    factoryStatsMap.set(o.factoryName, prev);
  }

  const factoryPerformance = Array.from(factoryStatsMap.entries())
    .map(([name, s]) => {
      const qc = qcByFactory.get(name);
      return {
        name,
        city: s.city,
        totalOrders: s.totalOrders,
        activeOrders: s.activeOrders,
        completedOrders: s.completedOrders,
        delayedOrders: s.delayedOrders,
        targetQty: s.targetQty,
        producedQty: s.producedQty,
        onTimeRatePct: safePct(s.onTimeHit, s.onTimeMeasured),
        avgProductionDays:
          s.durations.length > 0
            ? Math.round((s.durations.reduce((a, b) => a + b, 0) * 10) / s.durations.length) / 10
            : null,
        qcInspectedQty: qc?.inspected ?? 0,
        qcAcceptedQty: qc?.accepted ?? 0,
        qcPassRatePct: qc && qc.inspected > 0 ? safePct(qc.accepted, qc.inspected) : null,
      };
    })
    .sort((a, b) => b.totalOrders - a.totalOrders);

  // Financial Expected vs Actual & Actual Margin
  const expensesByCategoryMap = new Map<ExpenseCategory, string>();
  for (const row of expenseCategoryGroup) {
    expensesByCategoryMap.set(row.category, decimalLikeToString(row._sum?.amount));
  }
  const ALL_CATEGORIES: ExpenseCategory[] = [
    "RAW_MATERIALS",
    "MANUFACTURING",
    "TRANSPORTATION",
    "OTHER",
  ];
  const expensesByCategory = ALL_CATEGORIES.map((category) => ({
    category,
    amountEgp: expensesByCategoryMap.get(category) ?? "0.00",
  }));
  const recordedExpensesTotalEgp = sumMoneyStrings(
    expensesByCategory.map((e) => e.amountEgp),
  );

  const expectedVsActual = nonCancelledOrders.map((o) => {
    const salesValueEgp = decimalLikeToString(o.totalBudget);
    const estCostEgp = decimalLikeToString(o.totalEstimatedCost);
    const actualCostEgp = sumMoneyStrings(
      o.expenses.map((e) => decimalLikeToString(e.amount)),
    );
    const varianceEgp = subtractMoneyStrings(actualCostEgp, estCostEgp);
    return {
      id: o.id,
      code: o.code,
      titleAr: o.titleAr,
      titleEn: o.titleEn,
      status: o.status,
      salesValueEgp,
      estCostEgp,
      actualCostEgp,
      varianceEgp,
      hasActualExpenses: o.expenses.length > 0,
    };
  });

  const eligibleActualMarginOrders = deliveredOrCompleted.filter(
    (o) => o.expenses.length > 0,
  );
  const actualGrossMarginEgp =
    eligibleActualMarginOrders.length > 0
      ? subtractMoneyStrings(
          sumMoneyStrings(
            eligibleActualMarginOrders.map((o) => decimalLikeToString(o.totalBudget)),
          ),
          sumMoneyStrings(
            eligibleActualMarginOrders.flatMap((o) =>
              o.expenses.map((e) => decimalLikeToString(e.amount)),
            ),
          ),
        )
      : null;

  const missingDataNotesAr: string[] = [];
  const missingDataNotesEn: string[] = [];
  if (parseMoneyToMinor(recordedExpensesTotalEgp) === BigInt(0)) {
    missingDataNotesAr.push(
      "لم تُسجل مصروفات فعلية (OrderExpense) بعد؛ لذلك تُعرض التكاليف التقديرية فقط منفصلة عن الفعلية.",
    );
    missingDataNotesEn.push(
      "No actual OrderExpense entries recorded yet; estimated costs are shown separately from actuals.",
    );
  }
  if (parseMoneyToMinor(collectedRevenueEgp) === BigInt(0)) {
    missingDataNotesAr.push(
      "لا توجد مدفوعات محصلة (CAPTURED) في جدول PaymentTransaction لأن بوابة الدفع غير مفعّلة بعد.",
    );
    missingDataNotesEn.push(
      "No CAPTURED transactions in PaymentTransaction yet because the live payment gateway is disabled.",
    );
  }
  if (eligibleActualMarginOrders.length === 0) {
    missingDataNotesAr.push(
      "لا يمكن حساب هامش الربح الفعلي لأن ذلك يتطلب أوردرات مكتملة/مسلمة مرتبطة بمصروفات فعلية مسجلة.",
    );
    missingDataNotesEn.push(
      "Actual gross margin cannot be calculated until DELIVERED/COMPLETED orders have recorded expenses.",
    );
  }

  // Time Series comparison
  const seriesMap = new Map<
    string,
    {
      ordersCount: number;
      orderValues: string[];
      salesValues: string[];
      expenses: string[];
      targetQty: number;
      producedQty: number;
    }
  >();
  for (const o of orders) {
    const key = formatBucket(o.createdAt, comparison);
    const entry = seriesMap.get(key) ?? {
      ordersCount: 0,
      orderValues: [],
      salesValues: [],
      expenses: [],
      targetQty: 0,
      producedQty: 0,
    };
    entry.ordersCount += 1;
    if (!CANCELLED_ONLY.includes(o.status)) {
      entry.orderValues.push(decimalLikeToString(o.totalBudget));
      entry.targetQty += o.targetQuantity;
      entry.producedQty += o.producedQuantity;
    }
    if (DELIVERED_OR_COMPLETED.includes(o.status)) {
      entry.salesValues.push(decimalLikeToString(o.totalBudget));
    }
    for (const e of o.expenses) {
      const eKey = formatBucket(e.expenseDate, comparison);
      const eEntry = seriesMap.get(eKey) ?? {
        ordersCount: 0,
        orderValues: [],
        salesValues: [],
        expenses: [],
        targetQty: 0,
        producedQty: 0,
      };
      eEntry.expenses.push(decimalLikeToString(e.amount));
      seriesMap.set(eKey, eEntry);
    }
    seriesMap.set(key, entry);
  }

  const timeSeries = Array.from(seriesMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-12)
    .map(([bucket, e]) => ({
      bucket,
      ordersCount: e.ordersCount,
      orderValueEgp: sumMoneyStrings(e.orderValues),
      salesValueEgp: sumMoneyStrings(e.salesValues),
      expensesEgp: sumMoneyStrings(e.expenses),
      targetQty: e.targetQty,
      producedQty: e.producedQty,
    }));

  // Marketing (honest reporting)
  const participationApproved = groupAllCount(
    participationsByStatus.find((p) => p.status === "APPROVED")?._count,
  );
  const participationPending = groupAllCount(
    participationsByStatus.find((p) => p.status === "PENDING")?._count,
  );

  return {
    meta: {
      periodLabelAr: range.labelAr,
      periodLabelEn: range.labelEn,
      comparison,
      generatedAt: new Date().toISOString(),
      ordersMatched: orders.length,
      hasActiveFilters,
    },
    facets: {
      cities: Array.from(new Set(facetsRows.map((r) => r.city).filter(Boolean))).sort(),
      factories: Array.from(new Set(facetsRows.map((r) => r.factoryName).filter(Boolean))).sort(),
      categories: Array.from(
        new Set(
          facetsRows
            .map((r) => r.productCategory)
            .filter((v): v is string => Boolean(v)),
        ),
      ).sort(),
    },
    executive: {
      totalOrders: orders.length,
      activeOrders: activeOrders.length,
      completedOrders: completedOrders.length,
      delayedOrders: delayedOrderItems.length,
      cancelledOrders: cancelledOrders.length,
      totalOrderValueEgp,
      recordedSalesValueEgp,
      openPipelineValueEgp,
      collectedRevenueEgp,
      outstandingSalesEgp,
      estimatedGrossMarginEgp,
      avgOrderValueEgp,
      activeCustomersCount,
      registeredCustomersCount: totalCustomers,
      registeredFactoriesCount,
      completionRatePct: safePct(completedOrders.length, orders.length),
    },
    ordersAnalytics: {
      byStatus: statusGroup
        .map((s) => ({
          status: s.status,
          count: groupAllCount(s._count),
          valueEgp: decimalLikeToString(s._sum?.totalBudget),
        }))
        .sort((a, b) => b.count - a.count),
      byProductType,
      topProducts,
      avgExecutionDays,
      delayRatePct: safePct(delayedOrderItems.length, activeOrders.length),
      cancellationRatePct: safePct(cancelledOrders.length, orders.length),
      quantities: {
        target: targetTotal,
        produced: producedTotal,
        delivered: deliveredTotal,
        remaining: remainingTotal,
      },
      delayedOrderItems: delayedOrderItems.sort((a, b) => b.daysLate - a.daysLate),
      atRiskOrderItems: atRiskOrderItems.sort((a, b) => a.daysLeft - b.daysLeft),
    },
    customerAnalytics: {
      totalCustomers,
      newCustomersInPeriod,
      activeCustomers: activeCustomersCount,
      repeatCustomers,
      repeatPurchaseRatePct: safePct(repeatCustomers, activeCustomersCount),
      avgValuePerCustomerEgp: divideMoneyMinor(
        parseMoneyToMinor(totalOrderValueEgp),
        activeCustomersCount,
      ),
      byCity,
      topCustomers,
      platformParticipantsCount: distinctParticipants.length,
    },
    factoryPerformance,
    financialAnalytics: {
      recordedOrderValueEgp: totalOrderValueEgp,
      recordedSalesValueEgp,
      estimatedManufacturingCostEgp,
      estimatedExpensesEgp,
      estimatedTotalCostEgp,
      estimatedGrossMarginEgp,
      recordedExpensesTotalEgp,
      expensesByCategory,
      collectedPaymentsEgp: collectedRevenueEgp,
      outstandingSalesEgp,
      actualGrossMarginEgp,
      actualMarginOrdersCount: eligibleActualMarginOrders.length,
      expectedVsActual,
      missingDataNotesAr,
      missingDataNotesEn,
    },
    marketingAnalytics: {
      hasMarketingSchema: false,
      participationRequestsTotal: participationAgg,
      participationRequestsApproved: participationApproved,
      participationRequestsPending: participationPending,
      whatsappRedirectedCount,
      participationApprovalRatePct: safePct(participationApproved, participationAgg),
      missingSourcesAr: [
        "مصادر العملاء (Lead Sources) غير مضافة في جدول العملاء حالياً.",
        "جداول الحملات الإعلانية والإنفاق الإعلاني (Campaigns / AdSpend) غير موجودة في قاعدة البيانات.",
        "تكلفة العميل المحتمل (CPL) وتكلفة اكتساب العميل (CAC) لا يمكن حسابهما دون تسجيل الإنفاق الإعلاني.",
      ],
      missingSourcesEn: [
        "Lead sources are not yet tracked on Customer records.",
        "Campaigns and AdSpend tables are not yet present in the database.",
        "CPL and CAC cannot be calculated without recorded ad spend data.",
      ],
    },
    timeSeries,
  };
}
