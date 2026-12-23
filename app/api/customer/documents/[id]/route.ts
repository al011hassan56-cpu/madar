import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isStaffRole } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!id || id.length > 100) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const doc = await prisma.orderDocument.findUnique({
    where: { id },
    select: {
      orderId: true,
      category: true,
      isPublic: true,
      fileName: true,
      mimeType: true,
      sizeBytes: true,
      data: true,
    },
  });

  if (!doc) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (user.role === "FACTORY_MANAGER") {
    const [u, o] = await Promise.all([
      prisma.user.findUnique({
        where: { id: user.id },
        select: { assignedFactoryId: true },
      }),
      prisma.order.findUnique({
        where: { id: doc.orderId },
        select: { factoryId: true, productionManagerId: true },
      }),
    ]);
    const assigned =
      o &&
      (o.productionManagerId === user.id ||
        Boolean(u?.assignedFactoryId && o.factoryId === u.assignedFactoryId));
    if (!assigned) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  } else if (!isStaffRole(user.role)) {
    if (!doc.isPublic || doc.category !== "PRODUCTION_PHOTO") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const participation = await prisma.orderParticipation.findFirst({
      where: {
        orderId: doc.orderId,
        userId: user.id,
        status: { in: ["PENDING", "APPROVED"] },
      },
      select: { id: true },
    });
    if (!participation) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const safeName = doc.fileName.replace(/["\r\n]/g, "_");
  return new NextResponse(new Uint8Array(doc.data), {
    status: 200,
    headers: {
      "Content-Type": doc.mimeType,
      "Content-Length": String(doc.sizeBytes),
      "Content-Disposition": `inline; filename="${safeName}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
