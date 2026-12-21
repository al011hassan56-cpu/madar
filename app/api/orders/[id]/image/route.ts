import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!id || id.length > 100) {
    return new NextResponse("Not found", { status: 404 });
  }

  try {
    const order = await prisma.order.findUnique({
      where: { id },
      select: {
        imageData: true,
        imageMime: true,
        updatedAt: true,
      },
    });

    if (!order || !order.imageData || !order.imageMime) {
      return new NextResponse("Not found", { status: 404 });
    }

    const bytes = new Uint8Array(order.imageData);
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": order.imageMime,
        "Content-Length": String(bytes.byteLength),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
        ETag: `"${order.updatedAt.getTime()}"`,
      },
    });
  } catch {
    return new NextResponse("Service unavailable", { status: 503 });
  }
}
