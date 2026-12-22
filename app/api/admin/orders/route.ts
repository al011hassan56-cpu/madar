import { NextResponse } from "next/server";
import type { OrderStatus } from "@prisma/client";
import { authorizeAction } from "@/lib/auth";
import { ALL_ORDER_STATUS_ENUM } from "@/lib/admin-validation";
import { roleHasPermission } from "@/lib/permissions";
import { queryAdminOrders } from "@/server/services/admin.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await authorizeAction("canView");
  if (!user) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const canViewMoney = await roleHasPermission(user.role, "canViewMoney");
  const { searchParams } = new URL(request.url);
  const statusParsed = ALL_ORDER_STATUS_ENUM.safeParse(searchParams.get("status"));
  const status: OrderStatus | undefined = statusParsed.success
    ? statusParsed.data
    : undefined;
  const page = Number(searchParams.get("page") ?? "1") || 1;
  const pageSize = Number(searchParams.get("pageSize") ?? "20") || 20;

  const result = await queryAdminOrders(
    {
      q: searchParams.get("q") ?? undefined,
      status,
      city: searchParams.get("city") ?? undefined,
      category: searchParams.get("category") ?? undefined,
      dateFrom: searchParams.get("dateFrom") ?? undefined,
      dateTo: searchParams.get("dateTo") ?? undefined,
      archived: searchParams.get("archived") === "true",
      page,
      pageSize,
    },
    canViewMoney,
  );

  return NextResponse.json(result);
}
