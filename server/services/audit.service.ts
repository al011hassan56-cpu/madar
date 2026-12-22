import type { NotificationType, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function logActivity(input: {
  userId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  previousValue?: unknown;
  newValue?: unknown;
}): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        userId: input.userId,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        previousValue:
          input.previousValue !== undefined
            ? JSON.stringify(input.previousValue)
            : null,
        newValue:
          input.newValue !== undefined
            ? JSON.stringify(input.newValue)
            : null,
      },
    });
  } catch {
    // Activity logging never breaks the primary transaction if already committed.
  }
}

export async function createNotification(input: {
  userId?: string | null;
  role?: Role | null;
  type: NotificationType;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  orderId?: string | null;
}): Promise<void> {
  try {
    await prisma.notification.create({
      data: {
        userId: input.userId ?? null,
        role: input.role ?? null,
        type: input.type,
        titleAr: input.titleAr,
        titleEn: input.titleEn,
        bodyAr: input.bodyAr,
        bodyEn: input.bodyEn,
        orderId: input.orderId ?? null,
      },
    });
  } catch {
    // Notification persistence is best-effort after primary write.
  }
}

export type OrderAlertItem = {
  orderId: string;
  orderCode: string;
  titleAr: string;
  titleEn: string;
  kind: "DEADLINE_APPROACHING" | "DELAYED" | "STALE" | "QUALITY_ISSUE";
  detailAr: string;
  detailEn: string;
};

const ACTIVE_EXCLUDED = new Set(["COMPLETED", "CANCELLED", "DELIVERED"]);
const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function computeOrderAlerts(
  orders: {
    id: string;
    code: string;
    titleAr: string;
    titleEn: string;
    status: string;
    expectedEndDate: Date | null;
    finalDeliveryDate: Date | null;
    lastProgressAt: Date | null;
    updatedAt: Date;
    qualityInspections: { status: string }[];
  }[],
): OrderAlertItem[] {
  const now = Date.now();
  const alerts: OrderAlertItem[] = [];

  for (const order of orders) {
    const failedQc = order.qualityInspections.some((q) => q.status === "FAILED");
    if (failedQc) {
      alerts.push({
        orderId: order.id,
        orderCode: order.code,
        titleAr: order.titleAr,
        titleEn: order.titleEn,
        kind: "QUALITY_ISSUE",
        detailAr: "يوجد تقرير فحص جودة مرفوض يحتاج مراجعة.",
        detailEn: "A failed quality inspection requires review.",
      });
    }

    if (ACTIVE_EXCLUDED.has(order.status)) {
      continue;
    }

    const dueDate = order.finalDeliveryDate ?? order.expectedEndDate;
    if (dueDate) {
      const diffDays = Math.ceil((dueDate.getTime() - now) / MS_PER_DAY);
      if (diffDays < 0) {
        alerts.push({
          orderId: order.id,
          orderCode: order.code,
          titleAr: order.titleAr,
          titleEn: order.titleEn,
          kind: "DELAYED",
          detailAr: `متأخر عن الموعد المتوقع بمقدار ${Math.abs(diffDays)} يوم.`,
          detailEn: `Overdue by ${Math.abs(diffDays)} day(s).`,
        });
      } else if (diffDays <= 5) {
        alerts.push({
          orderId: order.id,
          orderCode: order.code,
          titleAr: order.titleAr,
          titleEn: order.titleEn,
          kind: "DEADLINE_APPROACHING",
          detailAr: `موعد التسليم خلال ${diffDays} يوم.`,
          detailEn: `Delivery due in ${diffDays} day(s).`,
        });
      }
    }

    const lastTouch = (order.lastProgressAt ?? order.updatedAt).getTime();
    const idleDays = Math.floor((now - lastTouch) / MS_PER_DAY);
    if (
      idleDays >= 7 &&
      (order.status === "IN_PRODUCTION" ||
        order.status === "RAW_MATERIALS_PREPARATION" ||
        order.status === "PRODUCTION_PLANNING")
    ) {
      alerts.push({
        orderId: order.id,
        orderCode: order.code,
        titleAr: order.titleAr,
        titleEn: order.titleEn,
        kind: "STALE",
        detailAr: `لا توجد تحديثات إنتاج منذ ${idleDays} يوم.`,
        detailEn: `No production updates for ${idleDays} day(s).`,
      });
    }
  }

  return alerts;
}
