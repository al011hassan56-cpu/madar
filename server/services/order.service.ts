import {
  AttendanceStatus,
  OrderStatus,
  ParticipationStatus,
  Prisma,
  StageStatus,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  addMoneyStrings,
  computePercentFloor,
  decimalLikeToString,
  multiplyMoneyByQuantity,
} from "@/lib/money";

export type OrderSummaryDTO = {
  id: string;
  code: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  factoryName: string;
  city: string;
  status: OrderStatus;
  targetQuantity: number;
  producedQuantity: number;
  remainingQuantity: number;
  progressPercent: number;
  unitPrice: string;
  totalBudget: string;
  fundedAmount: string;
  fundingPercent: number;
  currency: "EGP";
  imageUrl: string | null;
  stagesCount: number;
  completedStagesCount: number;
  startDate: string | null;
  expectedEndDate: string | null;
  finalDeliveryDate: string | null;
};

export type OrderStageDTO = {
  id: string;
  orderId: string;
  sortOrder: number;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  status: StageStatus;
  plannedDate: string | null;
  completedAt: string | null;
};

export type ParticipationDTO = {
  id: string;
  orderId: string;
  orderCode: string;
  orderTitleAr: string;
  orderTitleEn: string;
  userId: string;
  userName: string;
  userEmail: string;
  quantity: number;
  amount: string;
  currency: "EGP";
  status: ParticipationStatus;
  notes: string | null;
  createdAt: string;
};

export type AttendanceRequestDTO = {
  id: string;
  orderId: string;
  orderCode: string;
  orderTitleAr: string;
  orderTitleEn: string;
  factoryName: string;
  userId: string;
  userName: string;
  userEmail: string;
  requestedDate: string;
  attendeesCount: number;
  purpose: string;
  status: AttendanceStatus;
  adminNote: string | null;
  createdAt: string;
};

export type OrderDetailDTO = OrderSummaryDTO & {
  stages: OrderStageDTO[];
};

export type DbResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: "DB_UNAVAILABLE" };

const DEFAULT_ROADMAP_STAGES = [
  {
    sortOrder: 1,
    titleAr: "مراجعة المواصفات والخامات",
    titleEn: "Specifications & materials review",
    descriptionAr: "تأكيد المواصفات الفنية وتوافر الخامات الأساسية في المصنع.",
    descriptionEn: "Confirm technical specifications and core material availability.",
  },
  {
    sortOrder: 2,
    titleAr: "تجهيز خط الإنتاج",
    titleEn: "Production line setup",
    descriptionAr: "ضبط الماكينات وتوزيع فرق التشغيل وبدء العينة الأولى.",
    descriptionEn: "Configure machinery, assign teams, and approve the first sample.",
  },
  {
    sortOrder: 3,
    titleAr: "التشغيل والتصنيع",
    titleEn: "Manufacturing run",
    descriptionAr: "تنفيذ الكمية المستهدفة وفق جدول الإنتاج المعتمد.",
    descriptionEn: "Execute target production volume according to the schedule.",
  },
  {
    sortOrder: 4,
    titleAr: "فحص الجودة والتعبئة",
    titleEn: "Quality check & packing",
    descriptionAr: "مراجعة الجودة النهائية وفرز الوحدات وتجهيز التعبئة.",
    descriptionEn: "Perform final QA inspection, sorting, and packing.",
  },
  {
    sortOrder: 5,
    titleAr: "التسليم والإغلاق",
    titleEn: "Delivery & closeout",
    descriptionAr: "تسليم الأوردر واعتماد التسوية النهائية للأرصدة.",
    descriptionEn: "Hand over the order and finalize account settlement.",
  },
] as const;

function toOrderSummary(order: {
  id: string;
  code: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  factoryName: string;
  city: string;
  status: OrderStatus;
  targetQuantity: number;
  producedQuantity: number;
  unitPrice: Prisma.Decimal;
  totalBudget: Prisma.Decimal;
  fundedAmount: Prisma.Decimal;
  currency: "EGP";
  imageMime: string | null;
  updatedAt: Date;
  startDate: Date | null;
  expectedEndDate: Date | null;
  finalDeliveryDate: Date | null;
  stages: { status: StageStatus }[];
}): OrderSummaryDTO {
  const unitPrice = decimalLikeToString(order.unitPrice);
  const totalBudget = decimalLikeToString(order.totalBudget);
  const fundedAmount = decimalLikeToString(order.fundedAmount);
  const completedStagesCount = order.stages.filter(
    (s) => s.status === StageStatus.COMPLETED,
  ).length;
  const remainingQuantity = Math.max(0, order.targetQuantity - order.producedQuantity);
  const progressPercent =
    order.targetQuantity > 0
      ? Math.min(100, Math.floor((order.producedQuantity * 100) / order.targetQuantity))
      : 0;

  return {
    id: order.id,
    code: order.code,
    titleAr: order.titleAr,
    titleEn: order.titleEn,
    descriptionAr: order.descriptionAr,
    descriptionEn: order.descriptionEn,
    factoryName: order.factoryName,
    city: order.city,
    status: order.status,
    targetQuantity: order.targetQuantity,
    producedQuantity: order.producedQuantity,
    remainingQuantity,
    progressPercent,
    unitPrice,
    totalBudget,
    fundedAmount,
    fundingPercent: computePercentFloor(fundedAmount, totalBudget),
    currency: order.currency,
    imageUrl: order.imageMime
      ? `/api/orders/${order.id}/image?v=${order.updatedAt.getTime()}`
      : null,
    stagesCount: order.stages.length,
    completedStagesCount,
    startDate: order.startDate ? order.startDate.toISOString() : null,
    expectedEndDate: order.expectedEndDate
      ? order.expectedEndDate.toISOString()
      : null,
    finalDeliveryDate: order.finalDeliveryDate
      ? order.finalDeliveryDate.toISOString()
      : null,
  };
}

const ORDER_SUMMARY_SELECT = {
  id: true,
  code: true,
  titleAr: true,
  titleEn: true,
  descriptionAr: true,
  descriptionEn: true,
  factoryName: true,
  city: true,
  status: true,
  targetQuantity: true,
  producedQuantity: true,
  unitPrice: true,
  totalBudget: true,
  fundedAmount: true,
  currency: true,
  imageMime: true,
  updatedAt: true,
  startDate: true,
  expectedEndDate: true,
  finalDeliveryDate: true,
  stages: { select: { status: true } },
} as const;

export const INACTIVE_ORDER_STATUSES: readonly OrderStatus[] = [
  OrderStatus.COMPLETED,
  OrderStatus.CANCELLED,
] as const;

export async function listOrders(
  statusFilter?: OrderStatus,
): Promise<DbResult<OrderSummaryDTO[]>> {
  try {
    const orders = await prisma.order.findMany({
      where: {
        isArchived: false,
        ...(statusFilter ? { status: statusFilter } : {}),
      },
      select: ORDER_SUMMARY_SELECT,
      orderBy: { createdAt: "desc" },
    });

    return { ok: true, data: orders.map(toOrderSummary) };
  } catch {
    return { ok: false, error: "DB_UNAVAILABLE" };
  }
}

export async function listActiveOrders(): Promise<DbResult<OrderSummaryDTO[]>> {
  try {
    const orders = await prisma.order.findMany({
      where: {
        isArchived: false,
        status: {
          notIn: [...INACTIVE_ORDER_STATUSES],
        },
      },
      select: ORDER_SUMMARY_SELECT,
      orderBy: { createdAt: "desc" },
    });

    return { ok: true, data: orders.map(toOrderSummary) };
  } catch {
    return { ok: false, error: "DB_UNAVAILABLE" };
  }
}

export async function getOrderDetail(
  orderId: string,
): Promise<DbResult<OrderDetailDTO | null>> {
  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        ...ORDER_SUMMARY_SELECT,
        stages: {
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            orderId: true,
            sortOrder: true,
            titleAr: true,
            titleEn: true,
            descriptionAr: true,
            descriptionEn: true,
            status: true,
            plannedDate: true,
            completedAt: true,
          },
        },
      },
    });

    if (!order) {
      return { ok: true, data: null };
    }

    return {
      ok: true,
      data: {
        ...toOrderSummary(order),
        stages: order.stages.map((s) => ({
          id: s.id,
          orderId: s.orderId,
          sortOrder: s.sortOrder,
          titleAr: s.titleAr,
          titleEn: s.titleEn,
          descriptionAr: s.descriptionAr,
          descriptionEn: s.descriptionEn,
          status: s.status,
          plannedDate: s.plannedDate ? s.plannedDate.toISOString() : null,
          completedAt: s.completedAt ? s.completedAt.toISOString() : null,
        })),
      },
    };
  } catch {
    return { ok: false, error: "DB_UNAVAILABLE" };
  }
}

export async function getUserDashboardData(userId: string): Promise<
  DbResult<{
    participations: ParticipationDTO[];
    attendanceCount: number;
    pendingAttendanceCount: number;
    approvedAmountEgp: string;
  }>
> {
  try {
    const [participations, attendanceCount, pendingAttendanceCount] =
      await prisma.$transaction([
        prisma.orderParticipation.findMany({
          where: { userId },
          include: {
            order: { select: { code: true, titleAr: true, titleEn: true } },
            user: { select: { name: true, email: true } },
          },
          orderBy: { createdAt: "desc" },
        }),
        prisma.attendanceRequest.count({ where: { userId } }),
        prisma.attendanceRequest.count({
          where: { userId, status: AttendanceStatus.PENDING },
        }),
      ]);

    const approvedAmountEgp = participations
      .filter((p) => p.status === ParticipationStatus.APPROVED)
      .reduce(
        (sum, p) => addMoneyStrings(sum, decimalLikeToString(p.amount)),
        "0.00",
      );

    return {
      ok: true,
      data: {
        participations: participations.map((p) => ({
          id: p.id,
          orderId: p.orderId,
          orderCode: p.order.code,
          orderTitleAr: p.order.titleAr,
          orderTitleEn: p.order.titleEn,
          userId: p.userId,
          userName: p.user.name,
          userEmail: p.user.email,
          quantity: p.quantity,
          amount: decimalLikeToString(p.amount),
          currency: p.currency,
          status: p.status,
          notes: p.notes,
          createdAt: p.createdAt.toISOString(),
        })),
        attendanceCount,
        pendingAttendanceCount,
        approvedAmountEgp,
      },
    };
  } catch {
    return { ok: false, error: "DB_UNAVAILABLE" };
  }
}

export async function listUserAttendanceRequests(
  userId: string,
): Promise<DbResult<AttendanceRequestDTO[]>> {
  try {
    const items = await prisma.attendanceRequest.findMany({
      where: { userId },
      include: {
        order: {
          select: {
            code: true,
            titleAr: true,
            titleEn: true,
            factoryName: true,
          },
        },
        user: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return {
      ok: true,
      data: items.map((item) => ({
        id: item.id,
        orderId: item.orderId,
        orderCode: item.order.code,
        orderTitleAr: item.order.titleAr,
        orderTitleEn: item.order.titleEn,
        factoryName: item.order.factoryName,
        userId: item.userId,
        userName: item.user.name,
        userEmail: item.user.email,
        requestedDate: item.requestedDate.toISOString(),
        attendeesCount: item.attendeesCount,
        purpose: item.purpose,
        status: item.status,
        adminNote: item.adminNote,
        createdAt: item.createdAt.toISOString(),
      })),
    };
  } catch {
    return { ok: false, error: "DB_UNAVAILABLE" };
  }
}

export async function getAdminOverview(): Promise<
  DbResult<{
    ordersCount: number;
    totalBudgetEgp: string;
    totalFundedEgp: string;
    pendingParticipationsCount: number;
    pendingAttendanceCount: number;
    usersCount: number;
    orders: OrderSummaryDTO[];
  }>
> {
  try {
    const [
      orders,
      budgetAgg,
      fundedAgg,
      pendingParticipationsCount,
      pendingAttendanceCount,
      usersCount,
    ] = await prisma.$transaction([
      prisma.order.findMany({
        select: ORDER_SUMMARY_SELECT,
        orderBy: { createdAt: "desc" },
      }),
      prisma.order.aggregate({ _sum: { totalBudget: true } }),
      prisma.order.aggregate({ _sum: { fundedAmount: true } }),
      prisma.orderParticipation.count({
        where: { status: ParticipationStatus.PENDING },
      }),
      prisma.attendanceRequest.count({
        where: { status: AttendanceStatus.PENDING },
      }),
      prisma.user.count(),
    ]);

    return {
      ok: true,
      data: {
        ordersCount: orders.length,
        totalBudgetEgp: decimalLikeToString(budgetAgg._sum.totalBudget),
        totalFundedEgp: decimalLikeToString(fundedAgg._sum.fundedAmount),
        pendingParticipationsCount,
        pendingAttendanceCount,
        usersCount,
        orders: orders.map(toOrderSummary),
      },
    };
  } catch {
    return { ok: false, error: "DB_UNAVAILABLE" };
  }
}

export async function getAdminOrderManagementData(orderId: string): Promise<
  DbResult<{
    order: OrderDetailDTO | null;
    participations: ParticipationDTO[];
    attendanceRequests: AttendanceRequestDTO[];
  }>
> {
  try {
    const orderResult = await getOrderDetail(orderId);
    if (!orderResult.ok) {
      return orderResult;
    }
    if (!orderResult.data) {
      return {
        ok: true,
        data: { order: null, participations: [], attendanceRequests: [] },
      };
    }

    const [participations, attendanceRequests] = await prisma.$transaction([
      prisma.orderParticipation.findMany({
        where: { orderId },
        include: {
          order: { select: { code: true, titleAr: true, titleEn: true } },
          user: { select: { name: true, email: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.attendanceRequest.findMany({
        where: { orderId },
        include: {
          order: {
            select: {
              code: true,
              titleAr: true,
              titleEn: true,
              factoryName: true,
            },
          },
          user: { select: { name: true, email: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return {
      ok: true,
      data: {
        order: orderResult.data,
        participations: participations.map((p) => ({
          id: p.id,
          orderId: p.orderId,
          orderCode: p.order.code,
          orderTitleAr: p.order.titleAr,
          orderTitleEn: p.order.titleEn,
          userId: p.userId,
          userName: p.user.name,
          userEmail: p.user.email,
          quantity: p.quantity,
          amount: decimalLikeToString(p.amount),
          currency: p.currency,
          status: p.status,
          notes: p.notes,
          createdAt: p.createdAt.toISOString(),
        })),
        attendanceRequests: attendanceRequests.map((item) => ({
          id: item.id,
          orderId: item.orderId,
          orderCode: item.order.code,
          orderTitleAr: item.order.titleAr,
          orderTitleEn: item.order.titleEn,
          factoryName: item.order.factoryName,
          userId: item.userId,
          userName: item.user.name,
          userEmail: item.user.email,
          requestedDate: item.requestedDate.toISOString(),
          attendeesCount: item.attendeesCount,
          purpose: item.purpose,
          status: item.status,
          adminNote: item.adminNote,
          createdAt: item.createdAt.toISOString(),
        })),
      },
    };
  } catch {
    return { ok: false, error: "DB_UNAVAILABLE" };
  }
}

export async function createOrderWithDefaultRoadmap(input: {
  code: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  factoryName: string;
  city: string;
  targetQuantity: number;
  unitPrice: string;
  imageData?: Buffer;
  imageMime?: string;
  startDate?: Date;
  expectedEndDate?: Date;
  createdById: string;
}): Promise<{ id: string }> {
  const totalBudget = multiplyMoneyByQuantity(
    input.unitPrice,
    input.targetQuantity,
  );

  return prisma.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        code: input.code.toUpperCase(),
        titleAr: input.titleAr,
        titleEn: input.titleEn,
        descriptionAr: input.descriptionAr,
        descriptionEn: input.descriptionEn,
        factoryName: input.factoryName,
        city: input.city,
        status: OrderStatus.OPEN,
        targetQuantity: input.targetQuantity,
        unitPrice: new Prisma.Decimal(input.unitPrice),
        totalBudget: new Prisma.Decimal(totalBudget),
        fundedAmount: new Prisma.Decimal("0.00"),
        currency: "EGP",
        imageData: input.imageData ?? null,
        imageMime: input.imageMime ?? null,
        startDate: input.startDate ?? null,
        expectedEndDate: input.expectedEndDate ?? null,
        createdById: input.createdById,
      },
      select: { id: true },
    });

    await tx.orderStage.createMany({
      data: DEFAULT_ROADMAP_STAGES.map((stage) => ({
        orderId: order.id,
        sortOrder: stage.sortOrder,
        titleAr: stage.titleAr,
        titleEn: stage.titleEn,
        descriptionAr: stage.descriptionAr,
        descriptionEn: stage.descriptionEn,
        status: StageStatus.PENDING,
      })),
    });

    return order;
  });
}

export async function recalculateOrderFundedAmount(
  tx: Prisma.TransactionClient,
  orderId: string,
): Promise<void> {
  const agg = await tx.orderParticipation.aggregate({
    where: { orderId, status: ParticipationStatus.APPROVED },
    _sum: { amount: true },
  });
  const total = decimalLikeToString(agg._sum.amount);
  await tx.order.update({
    where: { id: orderId },
    data: { fundedAmount: new Prisma.Decimal(total) },
  });
}
