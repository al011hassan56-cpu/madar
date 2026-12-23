import { OrderStatus, type Prisma, type Role } from "@prisma/client";
import { decimalLikeToString, sumMoneyStrings } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { computeOrderAlerts, type OrderAlertItem } from "@/server/services/audit.service";

const CLOSED_STATUSES: OrderStatus[] = ["COMPLETED", "CANCELLED"];

export async function generateNextOrderCode(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `MDR-${year}-`;
  const existing = await prisma.order.findMany({
    where: { code: { startsWith: prefix } },
    select: { code: true },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  let maxNum = 0;
  for (const row of existing) {
    const tail = row.code.slice(prefix.length);
    const parsed = parseInt(tail, 10);
    if (Number.isFinite(parsed) && parsed > maxNum) {
      maxNum = parsed;
    }
  }

  return `${prefix}${String(maxNum + 1).padStart(4, "0")}`;
}

export type DashboardAnalytics = {
  kpis: {
    totalOrders: number;
    activeOrders: number;
    pendingReview: number;
    inProduction: number;
    delayedOrders: number;
    completedOrders: number;
    totalProductionQuantity: number;
    totalDeliveredQuantity: number;
    totalSalesValueEgp: string | null;
    estimatedProductionCostEgp: string | null;
    actualProductionCostEgp: string | null;
  };
  charts: {
    ordersByStatus: { key: string; count: number }[];
    monthlyOrders: { month: string; count: number }[];
    productionPerformance: { label: string; planned: number; produced: number }[];
    deliveryPerformance: { label: string; target: number; delivered: number }[];
    ordersByFactory: { label: string; count: number }[];
    ordersByCategory: { label: string; count: number }[];
  };
  alerts: OrderAlertItem[];
  recentActivities: {
    id: string;
    action: string;
    entityType: string;
    entityId: string;
    userName: string | null;
    createdAt: string;
  }[];
};

export async function getEnterpriseDashboard(
  includeFinancial: boolean,
): Promise<DashboardAnalytics> {
  const [orders, expensesAgg, activities] = await prisma.$transaction([
    prisma.order.findMany({
      where: { isArchived: false },
      select: {
        id: true,
        code: true,
        titleAr: true,
        titleEn: true,
        status: true,
        factoryName: true,
        productCategory: true,
        targetQuantity: true,
        producedQuantity: true,
        deliveredQuantity: true,
        totalBudget: true,
        totalEstimatedCost: true,
        expectedEndDate: true,
        finalDeliveryDate: true,
        lastProgressAt: true,
        createdAt: true,
        updatedAt: true,
        qualityInspections: { select: { status: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.orderExpense.aggregate({ _sum: { amount: true } }),
    prisma.activityLog.findMany({
      take: 12,
      orderBy: { createdAt: "desc" },
      include: { user: { select: { name: true } } },
    }),
  ]);

  const now = Date.now();
  const activeOrders = orders.filter((o) => !CLOSED_STATUSES.includes(o.status));
  const pendingReview = orders.filter((o) => o.status === "PENDING_REVIEW").length;
  const inProduction = orders.filter((o) => o.status === "IN_PRODUCTION").length;
  const completedOrders = orders.filter((o) => o.status === "COMPLETED").length;
  const delayedOrders = orders.filter((o) => {
    if (CLOSED_STATUSES.includes(o.status) || o.status === "DELIVERED") return false;
    const due = o.finalDeliveryDate ?? o.expectedEndDate;
    return due ? due.getTime() < now : false;
  }).length;

  const totalProductionQuantity = orders.reduce((s, o) => s + o.producedQuantity, 0);
  const totalDeliveredQuantity = orders.reduce((s, o) => s + o.deliveredQuantity, 0);

  const statusCounts = new Map<string, number>();
  const monthlyCounts = new Map<string, number>();
  const factoryCounts = new Map<string, number>();
  const categoryCounts = new Map<string, number>();

  for (const o of orders) {
    statusCounts.set(o.status, (statusCounts.get(o.status) ?? 0) + 1);
    const monthKey = o.createdAt.toISOString().slice(0, 7);
    monthlyCounts.set(monthKey, (monthlyCounts.get(monthKey) ?? 0) + 1);
    factoryCounts.set(o.factoryName, (factoryCounts.get(o.factoryName) ?? 0) + 1);
    const cat = o.productCategory || "Uncategorized";
    categoryCounts.set(cat, (categoryCounts.get(cat) ?? 0) + 1);
  }

  return {
    kpis: {
      totalOrders: orders.length,
      activeOrders: activeOrders.length,
      pendingReview,
      inProduction,
      delayedOrders,
      completedOrders,
      totalProductionQuantity,
      totalDeliveredQuantity,
      totalSalesValueEgp: includeFinancial
        ? sumMoneyStrings(orders.map((o) => decimalLikeToString(o.totalBudget)))
        : null,
      estimatedProductionCostEgp: includeFinancial
        ? sumMoneyStrings(
            orders.map((o) => decimalLikeToString(o.totalEstimatedCost)),
          )
        : null,
      actualProductionCostEgp: includeFinancial
        ? decimalLikeToString(expensesAgg._sum.amount)
        : null,
    },
    charts: {
      ordersByStatus: Array.from(statusCounts.entries())
        .map(([key, count]) => ({ key, count }))
        .sort((a, b) => b.count - a.count),
      monthlyOrders: Array.from(monthlyCounts.entries())
        .map(([month, count]) => ({ month, count }))
        .sort((a, b) => a.month.localeCompare(b.month))
        .slice(-6),
      productionPerformance: orders.slice(0, 6).map((o) => ({
        label: o.code,
        planned: o.targetQuantity,
        produced: o.producedQuantity,
      })),
      deliveryPerformance: orders.slice(0, 6).map((o) => ({
        label: o.code,
        target: o.targetQuantity,
        delivered: o.deliveredQuantity,
      })),
      ordersByFactory: Array.from(factoryCounts.entries())
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6),
      ordersByCategory: Array.from(categoryCounts.entries())
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6),
    },
    alerts: computeOrderAlerts(orders),
    recentActivities: activities.map((a) => ({
      id: a.id,
      action: a.action,
      entityType: a.entityType,
      entityId: a.entityId,
      userName: a.user?.name ?? null,
      createdAt: a.createdAt.toISOString(),
    })),
  };
}

export type OrderQueryFilters = {
  q?: string;
  status?: OrderStatus;
  city?: string;
  factory?: string;
  category?: string;
  dateFrom?: string;
  dateTo?: string;
  archived?: boolean;
  overdue?: boolean;
  sort?: "newest" | "oldest" | "code" | "qty" | "value";
  page?: number;
  pageSize?: number;
};

export async function queryAdminOrders(
  filters: OrderQueryFilters,
  includeFinancial: boolean,
) {
  const pageSize = Math.min(Math.max(filters.pageSize ?? 20, 1), 100);
  const page = Math.max(filters.page ?? 1, 1);
  const where: Prisma.OrderWhereInput = {
    isArchived: filters.archived ?? false,
  };

  if (filters.status) where.status = filters.status;
  if (filters.city) where.city = { contains: filters.city, mode: "insensitive" };
  if (filters.factory) {
    where.factoryName = { contains: filters.factory, mode: "insensitive" };
  }
  if (filters.category) {
    where.productCategory = { contains: filters.category, mode: "insensitive" };
  }
  if (filters.overdue) {
    where.status = { notIn: ["COMPLETED", "CANCELLED", "DELIVERED"] };
    where.OR = [
      { finalDeliveryDate: { lt: new Date() } },
      { AND: [{ finalDeliveryDate: null }, { expectedEndDate: { lt: new Date() } }] },
    ];
  }
  if (filters.q) {
    const q = filters.q;
    where.OR = [
      { code: { contains: q, mode: "insensitive" } },
      { titleAr: { contains: q, mode: "insensitive" } },
      { titleEn: { contains: q, mode: "insensitive" } },
      { factoryName: { contains: q, mode: "insensitive" } },
      { customer: { name: { contains: q, mode: "insensitive" } } },
    ];
  }
  if (filters.dateFrom || filters.dateTo) {
    where.createdAt = {};
    if (filters.dateFrom && !Number.isNaN(Date.parse(filters.dateFrom))) {
      where.createdAt.gte = new Date(filters.dateFrom);
    }
    if (filters.dateTo && !Number.isNaN(Date.parse(filters.dateTo))) {
      const end = new Date(filters.dateTo);
      end.setHours(23, 59, 59, 999);
      where.createdAt.lte = end;
    }
  }

  const orderBy: Prisma.OrderOrderByWithRelationInput =
    filters.sort === "oldest"
      ? { createdAt: "asc" }
      : filters.sort === "code"
        ? { code: "asc" }
        : filters.sort === "qty"
          ? { targetQuantity: "desc" }
          : filters.sort === "value"
            ? { totalBudget: "desc" }
            : { createdAt: "desc" };

  const [total, rows, facets] = await prisma.$transaction([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        code: true,
        titleAr: true,
        titleEn: true,
        status: true,
        factoryName: true,
        city: true,
        productCategory: true,
        productType: true,
        targetQuantity: true,
        producedQuantity: true,
        deliveredQuantity: true,
        unitPrice: true,
        unitManufacturingCost: true,
        totalBudget: true,
        totalEstimatedCost: true,
        estimatedExpenses: true,
        estimatedGrossMargin: true,
        fundedAmount: true,
        expectedEndDate: true,
        finalDeliveryDate: true,
        isArchived: true,
        imageMime: true,
        updatedAt: true,
        createdAt: true,
        customer: { select: { name: true, type: true } },
      },
    }),
    prisma.order.findMany({
      select: { city: true, productCategory: true, factoryName: true },
      distinct: ["city", "productCategory", "factoryName"],
    }),
  ]);

  const cities = Array.from(new Set(facets.map((f) => f.city).filter(Boolean))).sort();
  const factories = Array.from(new Set(facets.map((f) => f.factoryName).filter(Boolean))).sort();
  const categories = Array.from(
    new Set(
      facets
        .map((f) => f.productCategory)
        .filter((v): v is string => Boolean(v)),
    ),
  ).sort();

  const nowMs = Date.now();

  return {
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
    cities,
    factories,
    categories,
    orders: rows.map((r) => ({
      id: r.id,
      code: r.code,
      titleAr: r.titleAr,
      titleEn: r.titleEn,
      status: r.status,
      factoryName: r.factoryName,
      customerName: r.customer?.name ?? null,
      customerType: r.customer?.type ?? null,
      city: r.city,
      productCategory: r.productCategory,
      productType: r.productType,
      targetQuantity: r.targetQuantity,
      producedQuantity: r.producedQuantity,
      deliveredQuantity: r.deliveredQuantity,
      progressPercent:
        r.targetQuantity > 0
          ? Math.min(100, Math.floor((r.producedQuantity * 100) / r.targetQuantity))
          : 0,
      unitPrice: includeFinancial ? decimalLikeToString(r.unitPrice) : null,
      unitManufacturingCost: includeFinancial
        ? decimalLikeToString(r.unitManufacturingCost)
        : null,
      totalBudget: includeFinancial ? decimalLikeToString(r.totalBudget) : null,
      totalEstimatedCost: includeFinancial
        ? decimalLikeToString(r.totalEstimatedCost)
        : null,
      estimatedExpenses: includeFinancial
        ? decimalLikeToString(r.estimatedExpenses)
        : null,
      estimatedGrossMargin: includeFinancial
        ? decimalLikeToString(r.estimatedGrossMargin)
        : null,
      expectedEndDate: r.expectedEndDate ? r.expectedEndDate.toISOString() : null,
      finalDeliveryDate: r.finalDeliveryDate
        ? r.finalDeliveryDate.toISOString()
        : null,
      isArchived: r.isArchived,
      isOverdue:
        !["COMPLETED", "CANCELLED", "DELIVERED"].includes(r.status) &&
        Boolean((r.finalDeliveryDate ?? r.expectedEndDate)?.getTime() && (r.finalDeliveryDate ?? r.expectedEndDate)!.getTime() < nowMs),
      imageUrl: r.imageMime
        ? `/api/orders/${r.id}/image?v=${r.updatedAt.getTime()}`
        : null,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

export async function getUnreadNotificationCount(role: Role, userId: string): Promise<number> {
  try {
    return await prisma.notification.count({
      where: {
        isRead: false,
        OR: [{ userId }, { role }, { userId: null, role: null }],
      },
    });
  } catch {
    return 0;
  }
}

export async function getFinancialOverview() {
  const [orders, expenses] = await prisma.$transaction([
    prisma.order.findMany({
      where: { isArchived: false },
      select: {
        id: true,
        code: true,
        titleAr: true,
        titleEn: true,
        status: true,
        totalBudget: true,
        totalEstimatedCost: true,
        estimatedExpenses: true,
        estimatedGrossMargin: true,
        expenses: { select: { category: true, amount: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.orderExpense.findMany({
      take: 100,
      orderBy: { expenseDate: "desc" },
      include: {
        order: { select: { code: true, titleAr: true, titleEn: true } },
        createdBy: { select: { name: true } },
      },
    }),
  ]);

  const byCategory: Record<string, string[]> = {
    RAW_MATERIALS: [],
    MANUFACTURING: [],
    TRANSPORTATION: [],
    OTHER: [],
  };

  const orderRows = orders.map((o) => {
    const actualList = o.expenses.map((e) => decimalLikeToString(e.amount));
    for (const e of o.expenses) {
      byCategory[e.category]?.push(decimalLikeToString(e.amount));
    }
    return {
      id: o.id,
      code: o.code,
      titleAr: o.titleAr,
      titleEn: o.titleEn,
      status: o.status,
      salesValue: decimalLikeToString(o.totalBudget),
      estimatedCost: decimalLikeToString(o.totalEstimatedCost),
      actualCost: sumMoneyStrings(actualList),
      grossMargin: decimalLikeToString(o.estimatedGrossMargin),
    };
  });

  const totalSales = sumMoneyStrings(orderRows.map((r) => r.salesValue));
  const totalEstimated = sumMoneyStrings(orderRows.map((r) => r.estimatedCost));
  const totalActual = sumMoneyStrings(orderRows.map((r) => r.actualCost));

  return {
    totals: {
      totalSales,
      totalEstimated,
      totalActual,
      rawMaterials: sumMoneyStrings(byCategory.RAW_MATERIALS ?? []),
      manufacturing: sumMoneyStrings(byCategory.MANUFACTURING ?? []),
      transportation: sumMoneyStrings(byCategory.TRANSPORTATION ?? []),
      other: sumMoneyStrings(byCategory.OTHER ?? []),
    },
    orderRows,
    expenses: expenses.map((e) => ({
      id: e.id,
      orderId: e.orderId,
      orderCode: e.order.code,
      orderTitleAr: e.order.titleAr,
      orderTitleEn: e.order.titleEn,
      category: e.category,
      amount: decimalLikeToString(e.amount),
      expenseDate: e.expenseDate.toISOString(),
      description: e.description,
      reference: e.reference,
      createdByName: e.createdBy?.name ?? null,
    })),
  };
}
