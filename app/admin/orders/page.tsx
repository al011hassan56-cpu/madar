import Link from "next/link";
import type { OrderStatus } from "@prisma/client";
import { Download, PlusCircle, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ORDER_STATUS_LABELS,
  orderStatusLabel,
  orderStatusToneClass,
} from "@/lib/admin-labels";
import { ALL_ORDER_STATUS_ENUM } from "@/lib/admin-validation";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { formatMoneyEgp } from "@/lib/money";
import { getEffectivePermissions } from "@/lib/permissions";
import { queryAdminOrders } from "@/server/services/admin.service";

export const dynamic = "force-dynamic";

export default async function AdminOrdersListPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    city?: string;
    factory?: string;
    category?: string;
    dateFrom?: string;
    dateTo?: string;
    archived?: string;
    overdue?: string;
    sort?: string;
    page?: string;
  }>;
}) {
  const [user, { locale }, sp] = await Promise.all([
    requireUser(),
    getDictionary(),
    searchParams,
  ]);
  const isAr = locale === "ar";
  const perms = await getEffectivePermissions(user.role);

  const statusParsed = ALL_ORDER_STATUS_ENUM.safeParse(sp.status);
  const status: OrderStatus | undefined = statusParsed.success
    ? statusParsed.data
    : undefined;
  const archived = sp.archived === "true";
  const overdue = sp.overdue === "true";
  const sort =
    sp.sort === "oldest" ||
    sp.sort === "code" ||
    sp.sort === "qty" ||
    sp.sort === "value"
      ? sp.sort
      : "newest";
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);

  const result = await queryAdminOrders(
    {
      q: sp.q,
      status,
      city: sp.city,
      factory: sp.factory,
      category: sp.category,
      dateFrom: sp.dateFrom,
      dateTo: sp.dateTo,
      archived,
      overdue,
      sort,
      page,
      pageSize: 20,
    },
    perms.canViewMoney,
  );

  const exportParams = new URLSearchParams();
  if (sp.q) exportParams.set("q", sp.q);
  if (status) exportParams.set("status", status);
  if (sp.city) exportParams.set("city", sp.city);
  if (sp.factory) exportParams.set("factory", sp.factory);
  if (sp.category) exportParams.set("category", sp.category);
  if (overdue) exportParams.set("overdue", "true");
  if (archived) exportParams.set("archived", "true");
  const exportQs = exportParams.toString();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy">
            {isAr ? "إدارة الأوردرات" : "Order Management"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isAr
              ? `إجمالي النتائج: ${result.total}`
              : `Total matching orders: ${result.total}`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {perms.canExport ? (
            <>
              <a href={`/api/admin/orders/export?format=xlsx${exportQs ? `&${exportQs}` : ""}`}>
                <Button variant="outline" size="sm">
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Excel (.xlsx)</span>
                </Button>
              </a>
              <a href={`/api/admin/orders/export?format=csv${exportQs ? `&${exportQs}` : ""}`}>
                <Button variant="outline" size="sm">
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>CSV</span>
                </Button>
              </a>
            </>
          ) : null}
          {perms.canCreate ? (
            <Link href="/admin/orders/new">
              <Button variant="primary" size="sm">
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? "إنشاء أوردر" : "New Order"}</span>
              </Button>
            </Link>
          ) : null}
        </div>
      </div>

      {/* Filters */}
      <form
        method="GET"
        action="/admin/orders"
        className="grid gap-3 rounded-xl border border-navy/10 bg-white p-4 sm:grid-cols-2 lg:grid-cols-6"
      >
        <div className="relative lg:col-span-2">
          <Search
            className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            name="q"
            defaultValue={sp.q ?? ""}
            placeholder={
              isAr
                ? "بحث بالكود / العميل / المصنع..."
                : "Search code / customer / factory..."
            }
            className="w-full rounded-lg border border-navy/20 bg-white py-2 pe-3 ps-9 text-sm text-navy outline-none focus:border-navy"
          />
        </div>
        <select
          name="status"
          defaultValue={status ?? ""}
          className="rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy"
        >
          <option value="">{isAr ? "كل الحالات" : "All statuses"}</option>
          {Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v[locale]}
            </option>
          ))}
        </select>
        <select
          name="city"
          defaultValue={sp.city ?? ""}
          className="rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy"
        >
          <option value="">{isAr ? "كل المدن" : "All cities"}</option>
          {result.cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          name="sort"
          defaultValue={sort}
          className="rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm text-navy"
        >
          <option value="newest">{isAr ? "الأحدث" : "Newest"}</option>
          <option value="oldest">{isAr ? "الأقدم" : "Oldest"}</option>
          <option value="code">{isAr ? "الكود" : "Code"}</option>
          <option value="qty">{isAr ? "الأكبر كمية" : "Highest Qty"}</option>
          {perms.canViewMoney ? (
            <option value="value">{isAr ? "الأعلى قيمة" : "Highest Value"}</option>
          ) : null}
        </select>
        <div className="flex gap-2">
          <Button type="submit" variant="primary" size="sm" className="flex-1">
            {isAr ? "تطبيق" : "Filter"}
          </Button>
          <Link href="/admin/orders">
            <Button type="button" variant="outline" size="sm">
              {isAr ? "مسح" : "Reset"}
            </Button>
          </Link>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs sm:col-span-2 lg:col-span-6">
          <select
            name="factory"
            defaultValue={sp.factory ?? ""}
            className="rounded-lg border border-navy/20 bg-white px-2.5 py-1.5 text-xs text-navy"
          >
            <option value="">{isAr ? "كل المصانع" : "All factories"}</option>
            {result.factories.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
          <input
            name="category"
            defaultValue={sp.category ?? ""}
            placeholder={isAr ? "فئة المنتج" : "Category"}
            className="rounded-lg border border-navy/20 px-2.5 py-1.5 text-xs text-navy"
          />
          <input
            name="dateFrom"
            type="date"
            defaultValue={sp.dateFrom ?? ""}
            className="rounded-lg border border-navy/20 px-2.5 py-1.5 text-xs text-navy"
          />
          <input
            name="dateTo"
            type="date"
            defaultValue={sp.dateTo ?? ""}
            className="rounded-lg border border-navy/20 px-2.5 py-1.5 text-xs text-navy"
          />
          <label className="inline-flex items-center gap-1.5 text-navy">
            <input
              type="checkbox"
              name="overdue"
              value="true"
              defaultChecked={overdue}
            />
            {isAr ? "المتأخرة فقط" : "Overdue only"}
          </label>
          <label className="inline-flex items-center gap-1.5 text-navy">
            <input
              type="checkbox"
              name="archived"
              value="true"
              defaultChecked={archived}
            />
            {isAr ? "عرض المؤرشَف فقط" : "Show archived only"}
          </label>
        </div>
      </form>

      {/* Data Table */}
      <div className="overflow-hidden rounded-xl border border-navy/10 bg-white">
        {result.orders.length === 0 ? (
          <div className="p-12 text-center text-sm text-muted-foreground">
            {isAr
              ? "لا توجد أوردرات مطابقة للبحث الحالي."
              : "No orders match the current filters."}
          </div>
        ) : (
          <>
          {/* Mobile Cards */}
          <div className="divide-y divide-navy/10 md:hidden">
            {result.orders.map((order) => (
              <article key={order.id} className="space-y-3 p-4">
                <div className="flex items-start gap-3">
                  {order.imageUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={order.imageUrl}
                      alt={order.code}
                      width={64}
                      height={64}
                      loading="lazy"
                      className="h-14 w-14 shrink-0 rounded-xl border border-navy/10 object-cover"
                    />
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-navy" dir="ltr">
                        {order.code}
                      </span>
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${orderStatusToneClass(order.status)}`}
                      >
                        {orderStatusLabel(order.status, locale)}
                      </span>
                    </div>
                    {order.isOverdue ? (
                      <span className="mt-1 inline-flex rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-900">
                        {isAr ? "متأخر عن الموعد" : "Overdue"}
                      </span>
                    ) : null}
                    <p className="mt-1 truncate text-sm font-bold text-navy">
                      {isAr ? order.titleAr : order.titleEn}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {order.factoryName} · {order.city}
                      {order.customerName ? ` · ${order.customerName}` : ""}
                    </p>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-navy">
                    <span dir="ltr">{order.producedQuantity}/{order.targetQuantity}</span>
                    <span className="font-bold" dir="ltr">{order.progressPercent}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-navy/10">
                    <div
                      className="h-full rounded-full bg-lime"
                      style={{ width: `${order.progressPercent}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  {perms.canViewMoney ? (
                    <span className="text-xs font-bold text-navy" dir="ltr">
                      {formatMoneyEgp(order.totalBudget ?? "0.00", locale)}
                    </span>
                  ) : (
                    <span />
                  )}
                  <Link href={`/admin/orders/${order.id}`}>
                    <Button variant="primary" size="sm" className="min-h-[40px]">
                      {isAr ? "فتح وإدارة" : "Manage"}
                    </Button>
                  </Link>
                </div>
              </article>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead className="bg-mist/80 text-xs text-navy/80">
                <tr>
                  <th className="px-4 py-3 text-start font-semibold">{isAr ? "الأوردر" : "Order"}</th>
                  <th className="px-3 py-3 text-start font-semibold">{isAr ? "العميل / المصنع" : "Customer / Factory"}</th>
                  <th className="px-3 py-3 text-start font-semibold">{isAr ? "المدينة" : "City"}</th>
                  <th className="px-3 py-3 text-start font-semibold">{isAr ? "الكمية" : "Qty"}</th>
                  <th className="px-3 py-3 text-start font-semibold">{isAr ? "التقدم" : "Progress"}</th>
                  {perms.canViewMoney ? (
                    <th className="px-3 py-3 text-start font-semibold">{isAr ? "قيمة البيع" : "Sales Value"}</th>
                  ) : null}
                  <th className="px-3 py-3 text-start font-semibold">{isAr ? "الحالة" : "Status"}</th>
                  <th className="px-4 py-3 text-end font-semibold">{isAr ? "إدارة" : "Manage"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/10">
                {result.orders.map((order) => (
                  <tr key={order.id} className="hover:bg-mist/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {order.imageUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={order.imageUrl}
                            alt={order.code}
                            className="h-10 w-10 rounded-lg border border-navy/10 object-cover"
                          />
                        ) : null}
                        <div>
                          <div className="font-mono text-xs font-bold text-navy" dir="ltr">
                            {order.code}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {isAr ? order.titleAr : order.titleEn}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-xs">
                      <div className="font-medium text-navy">{order.factoryName}</div>
                      {order.customerName ? (
                        <div className="text-muted-foreground">{order.customerName}</div>
                      ) : null}
                    </td>
                    <td className="px-3 py-3 text-xs text-navy">{order.city}</td>
                    <td className="px-3 py-3 text-xs font-medium text-navy" dir="ltr">
                      {order.producedQuantity}/{order.targetQuantity}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-16 overflow-hidden rounded-full bg-navy/10">
                          <div
                            className="h-full rounded-full bg-lime"
                            style={{ width: `${order.progressPercent}%` }}
                          />
                        </div>
                        <span className="text-xs font-semibold text-navy" dir="ltr">
                          {order.progressPercent}%
                        </span>
                      </div>
                    </td>
                    {perms.canViewMoney ? (
                      <td className="px-3 py-3 text-xs font-semibold text-navy" dir="ltr">
                        {formatMoneyEgp(order.totalBudget ?? "0.00", locale)}
                      </td>
                    ) : null}
                    <td className="px-3 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${orderStatusToneClass(order.status)}`}
                        >
                          {orderStatusLabel(order.status, locale)}
                        </span>
                        {order.isOverdue ? (
                          <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-900">
                            {isAr ? "متأخر" : "Overdue"}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-end">
                      <Link href={`/admin/orders/${order.id}`}>
                        <Button variant="outline" size="sm">
                          {isAr ? "تفاصيل" : "Open"}
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {/* Pagination */}
      {result.totalPages > 1 ? (
        <div className="flex items-center justify-center gap-2 text-xs">
          {page > 1 ? (
            <Link
              href={`/admin/orders?page=${page - 1}${exportQs ? `&${exportQs}` : ""}`}
              className="rounded-lg border border-navy/20 bg-white px-3 py-1.5 font-medium text-navy hover:bg-navy/5"
            >
              {isAr ? "السابق" : "Previous"}
            </Link>
          ) : null}
          <span className="text-muted-foreground" dir="ltr">
            {page} / {result.totalPages}
          </span>
          {page < result.totalPages ? (
            <Link
              href={`/admin/orders?page=${page + 1}${exportQs ? `&${exportQs}` : ""}`}
              className="rounded-lg border border-navy/20 bg-white px-3 py-1.5 font-medium text-navy hover:bg-navy/5"
            >
              {isAr ? "التالي" : "Next"}
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
