import { NextResponse } from "next/server";
import type { OrderStatus } from "@prisma/client";
import { authorizeAction } from "@/lib/auth";
import { roleHasPermission } from "@/lib/permissions";
import { buildCsvBuffer, buildXlsxBuffer } from "@/lib/xlsx-export";
import { ALL_ORDER_STATUS_ENUM } from "@/lib/admin-validation";
import { queryAdminOrders } from "@/server/services/admin.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await authorizeAction("canExport");
  if (!user) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const canViewMoney = await roleHasPermission(user.role, "canViewMoney");
  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") === "xlsx" ? "xlsx" : "csv";
  const statusParsed = ALL_ORDER_STATUS_ENUM.safeParse(searchParams.get("status"));
  const status: OrderStatus | undefined = statusParsed.success
    ? statusParsed.data
    : undefined;

  const result = await queryAdminOrders(
    {
      q: searchParams.get("q") ?? undefined,
      status,
      city: searchParams.get("city") ?? undefined,
      category: searchParams.get("category") ?? undefined,
      archived: searchParams.get("archived") === "true",
      page: 1,
      pageSize: 100,
    },
    canViewMoney,
  );

  const baseHeaders = [
    "Code",
    "Title (AR)",
    "Title (EN)",
    "Customer",
    "Factory",
    "City",
    "Category",
    "Status",
    "Target Qty",
    "Produced Qty",
    "Delivered Qty",
    "Progress %",
    "Created At",
  ];
  const headers = canViewMoney
    ? [
        ...baseHeaders,
        "Unit Price (EGP)",
        "Unit Mfg Cost (EGP)",
        "Total Sales Value (EGP)",
        "Est. Cost (EGP)",
        "Est. Gross Margin (EGP)",
      ]
    : baseHeaders;

  const rows = result.orders.map((o) => {
    const base = [
      o.code,
      o.titleAr,
      o.titleEn,
      o.customerName ?? "",
      o.factoryName,
      o.city,
      o.productCategory ?? "",
      o.status,
      o.targetQuantity,
      o.producedQuantity,
      o.deliveredQuantity,
      o.progressPercent,
      o.createdAt.slice(0, 10),
    ];
    return canViewMoney
      ? [
          ...base,
          o.unitPrice ?? "0.00",
          o.unitManufacturingCost ?? "0.00",
          o.totalBudget ?? "0.00",
          o.totalEstimatedCost ?? "0.00",
          o.estimatedGrossMargin ?? "0.00",
        ]
      : base;
  });

  if (format === "xlsx") {
    const buffer = buildXlsxBuffer("MADAR Orders", headers, rows);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="madar-orders.xlsx"',
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const csvBuffer = buildCsvBuffer(headers, rows);
  return new NextResponse(new Uint8Array(csvBuffer), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="madar-orders.csv"',
      "X-Content-Type-Options": "nosniff",
    },
  });
}
