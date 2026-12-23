import { NextResponse } from "next/server";
import { authorizeAction } from "@/lib/auth";
import { roleHasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await authorizeAction("canView");
  if (!user) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  if (!id || id.length > 100) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const doc = await prisma.orderDocument.findUnique({
    where: { id },
    select: {
      fileName: true,
      mimeType: true,
      sizeBytes: true,
      category: true,
      data: true,
    },
  });

  if (!doc) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (doc.category === "FINANCIAL_DOCUMENT" || doc.category === "QUOTATION") {
    const canViewMoney = await roleHasPermission(user.role, "canViewMoney");
    if (!canViewMoney) {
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
