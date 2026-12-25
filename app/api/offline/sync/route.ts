import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { isStaffRole } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getRequestIp } from "@/lib/security/rate-limit";
import { logActivity } from "@/server/services/audit.service";

export const dynamic = "force-dynamic";

const manufacturingPayloadSchema = z.object({
  productName: z.string().trim().min(2).max(160),
  quantity: z.number().int().min(1).max(1_000_000),
  deliveryLocation: z.string().trim().min(2).max(160),
  fabricType: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(1000).optional(),
});

const supportPayloadSchema = z.object({
  orderId: z.string().trim().min(4).max(100),
  subject: z.string().trim().min(2).max(160),
  message: z.string().trim().min(2).max(2000),
  priority: z.enum(["NORMAL", "HIGH", "URGENT"]).optional(),
});

const notePayloadSchema = z.object({
  orderId: z.string().trim().min(4).max(100),
  note: z.string().trim().min(2).max(1500),
});

const syncItemSchema = z.object({
  id: z.string().trim().min(1).max(100),
  idempotencyKey: z
    .string()
    .trim()
    .min(6)
    .max(120)
    .regex(/^[a-zA-Z0-9_-]+$/),
  type: z.enum([
    "manufacturing_request_draft",
    "support_ticket_draft",
    "order_note_draft",
  ]),
  payload: z.record(z.string(), z.unknown()),
});

const syncBodySchema = z.object({
  items: z.array(syncItemSchema).min(1).max(20),
});

type SyncOutcome = {
  id: string;
  status: "synced" | "needs_review" | "failed";
  serverRef?: string;
  error?: string;
};

async function findExistingSyncRef(
  userId: string,
  idempotencyKey: string,
): Promise<string | null> {
  const existing = await prisma.activityLog.findFirst({
    where: {
      userId,
      action: "OFFLINE_DRAFT_SYNCED",
      entityId: idempotencyKey,
    },
    select: { newValue: true },
  });
  if (!existing || !existing.newValue || typeof existing.newValue !== "object") {
    return null;
  }
  const ref = (existing.newValue as { serverRef?: unknown }).serverRef;
  return typeof ref === "string" ? ref : idempotencyKey;
}

async function userCanAccessOrder(
  userId: string,
  role: Parameters<typeof isStaffRole>[0],
  orderId: string,
): Promise<boolean> {
  if (isStaffRole(role)) return true;
  const participation = await prisma.orderParticipation.findFirst({
    where: { orderId, userId },
    select: { id: true },
  });
  if (participation) return true;

  const inquiry = await prisma.tradeInquiry.findFirst({
    where: { convertedOrderId: orderId, createdById: userId },
    select: { id: true },
  });
  return Boolean(inquiry);
}

/**
 * Strictly server-validated, idempotent sync endpoint for LOW-RISK offline drafts only.
 * Payments, approvals, contracts, pricing edits, and admin mutations are rejected by schema.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip = await getRequestIp();
  const rl = checkRateLimit(`offline-sync:${user.id}:${ip}`, 20, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many sync attempts", retryAfterSec: rl.retryAfterSec },
      { status: 429 },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = syncBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid draft payload",
        details: parsed.error.issues[0]?.message,
      },
      { status: 400 },
    );
  }

  const results: SyncOutcome[] = [];

  for (const item of parsed.data.items) {
    try {
      const priorRef = await findExistingSyncRef(user.id, item.idempotencyKey);
      if (priorRef) {
        results.push({
          id: item.id,
          status: "synced",
          serverRef: priorRef,
        });
        continue;
      }

      if (item.type === "manufacturing_request_draft") {
        const p = manufacturingPayloadSchema.safeParse(item.payload);
        if (!p.success) {
          results.push({
            id: item.id,
            status: "needs_review",
            error: p.error.issues[0]?.message ?? "بيانات المسودة غير مكتملة",
          });
          continue;
        }

        let customer = await prisma.customer.findFirst({
          where: { contactEmail: user.email },
          select: { id: true },
        });
        if (!customer) {
          customer = await prisma.customer.create({
            data: {
              name: user.name,
              contactName: user.name,
              contactEmail: user.email,
              contactPhone: user.phone,
              type: "OTHER",
              status: "ACTIVE",
            },
            select: { id: true },
          });
        }

        const code = `INQ-OFF-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
        const inquiry = await prisma.tradeInquiry.create({
          data: {
            code,
            customerId: customer.id,
            productName: p.data.productName,
            quantity: p.data.quantity,
            deliveryLocation: p.data.deliveryLocation,
            fabricType: p.data.fabricType ?? null,
            notes: p.data.notes ?? null,
            stage: "NEW_REQUEST",
            createdById: user.id,
          },
          select: { id: true, code: true },
        });

        await logActivity({
          userId: user.id,
          action: "OFFLINE_DRAFT_SYNCED",
          entityType: "TradeInquiry",
          entityId: item.idempotencyKey,
          newValue: {
            serverRef: inquiry.code,
            recordId: inquiry.id,
            draftType: item.type,
          },
        });

        results.push({
          id: item.id,
          status: "synced",
          serverRef: inquiry.code,
        });
        continue;
      }

      if (item.type === "support_ticket_draft") {
        const p = supportPayloadSchema.safeParse(item.payload);
        if (!p.success) {
          results.push({
            id: item.id,
            status: "needs_review",
            error: p.error.issues[0]?.message ?? "بيانات الرسالة غير مكتملة",
          });
          continue;
        }

        const allowed = await userCanAccessOrder(
          user.id,
          user.role,
          p.data.orderId,
        );
        if (!allowed) {
          results.push({
            id: item.id,
            status: "needs_review",
            error: "لا تملك صلاحية إضافة رسالة لهذا الأوردر",
          });
          continue;
        }

        const ticket = await prisma.orderSupportTicket.create({
          data: {
            orderId: p.data.orderId,
            subject: p.data.subject,
            message: p.data.message,
            priority: p.data.priority ?? "NORMAL",
            authorId: user.id,
            status: "OPEN",
          },
          select: { id: true },
        });

        await logActivity({
          userId: user.id,
          action: "OFFLINE_DRAFT_SYNCED",
          entityType: "OrderSupportTicket",
          entityId: item.idempotencyKey,
          newValue: {
            serverRef: ticket.id,
            draftType: item.type,
          },
        });

        results.push({
          id: item.id,
          status: "synced",
          serverRef: ticket.id,
        });
        continue;
      }

      if (item.type === "order_note_draft") {
        const p = notePayloadSchema.safeParse(item.payload);
        if (!p.success) {
          results.push({
            id: item.id,
            status: "needs_review",
            error: p.error.issues[0]?.message ?? "نص الملاحظة غير مكتمل",
          });
          continue;
        }

        const allowed = await userCanAccessOrder(
          user.id,
          user.role,
          p.data.orderId,
        );
        if (!allowed) {
          results.push({
            id: item.id,
            status: "needs_review",
            error: "لا تملك صلاحية إضافة ملاحظة لهذا الأوردر",
          });
          continue;
        }

        const ticket = await prisma.orderSupportTicket.create({
          data: {
            orderId: p.data.orderId,
            subject: "ملاحظة عميل (مزامنة تلقائية)",
            message: p.data.note,
            priority: "NORMAL",
            authorId: user.id,
            status: "OPEN",
          },
          select: { id: true },
        });

        await logActivity({
          userId: user.id,
          action: "OFFLINE_DRAFT_SYNCED",
          entityType: "OrderSupportTicket",
          entityId: item.idempotencyKey,
          newValue: {
            serverRef: ticket.id,
            draftType: item.type,
          },
        });

        results.push({
          id: item.id,
          status: "synced",
          serverRef: ticket.id,
        });
      }
    } catch {
      results.push({
        id: item.id,
        status: "failed",
        error: "تعذر حفظ المسودة في قاعدة البيانات حالياً",
      });
    }
  }

  return NextResponse.json(
    { results },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
