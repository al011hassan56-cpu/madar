import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { EXPENSE_CATEGORY_LABELS } from "@/lib/admin-labels";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { formatMoneyEgp } from "@/lib/money";
import { getEffectivePermissions } from "@/lib/permissions";
import { getFinancialOverview } from "@/server/services/admin.service";

export const dynamic = "force-dynamic";

export default async function AdminFinancePage() {
  const [user, { locale }] = await Promise.all([requireUser(), getDictionary()]);
  const isAr = locale === "ar";
  const perms = await getEffectivePermissions(user.role);

  if (!perms.canViewMoney) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-navy/10 bg-white p-10 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-navy" aria-hidden="true" />
        <h1 className="mt-3 text-lg font-bold text-navy">
          {isAr ? "غير مصرح بالوصول للبيانات المالية" : "Financial access restricted"}
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          {isAr
            ? "هذا القسم متاح فقط للمحاسب والإدارة العليا."
            : "This module is restricted to Accountants and authorized leadership."}
        </p>
      </div>
    );
  }

  const data = await getFinancialOverview();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy">
          {isAr ? "السجلات المحاسبية الداخلية" : "Internal Financial Records"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {isAr
            ? "للتسجيل المحاسبي الداخلي فقط (EGP · Decimal(18,2)). لا يشمل أي تحصيل أو تحويل أموال."
            : "Internal bookkeeping only (EGP · Decimal(18,2)). No public collection or money transfers."}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-navy/10 bg-white p-4">
          <p className="text-xs text-muted-foreground">{isAr ? "إجمالي قيمة البيع" : "Total Sales Value"}</p>
          <p className="mt-1 text-xl font-bold text-navy" dir="ltr">{formatMoneyEgp(data.totals.totalSales, locale)}</p>
        </div>
        <div className="rounded-xl border border-navy/10 bg-white p-4">
          <p className="text-xs text-muted-foreground">{isAr ? "التكلفة التقديرية" : "Estimated Cost"}</p>
          <p className="mt-1 text-xl font-bold text-navy" dir="ltr">{formatMoneyEgp(data.totals.totalEstimated, locale)}</p>
        </div>
        <div className="rounded-xl border border-navy/10 bg-white p-4">
          <p className="text-xs text-muted-foreground">{isAr ? "إجمالي المصروفات الفعلية" : "Total Actual Expenses"}</p>
          <p className="mt-1 text-xl font-bold text-navy" dir="ltr">{formatMoneyEgp(data.totals.totalActual, locale)}</p>
        </div>
        <div className="rounded-xl border border-navy/10 bg-navy p-4 text-mist">
          <p className="text-xs text-mist/70">{isAr ? "خامات / تصنيع / نقل" : "Raw / Mfg / Transport"}</p>
          <p className="mt-1 text-xs font-semibold text-lime" dir="ltr">
            {formatMoneyEgp(data.totals.rawMaterials, locale)} · {formatMoneyEgp(data.totals.manufacturing, locale)} · {formatMoneyEgp(data.totals.transportation, locale)}
          </p>
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border border-navy/10 bg-white">
        <div className="border-b border-navy/10 px-6 py-4">
          <h2 className="text-base font-bold text-navy">
            {isAr ? "ملخص الأوردرات المالي" : "Per-Order Financial Summary"}
          </h2>
        </div>
        <div className="divide-y divide-navy/10 md:hidden">
          {data.orderRows.map((r) => (
            <div key={r.id} className="space-y-2 p-4 text-xs">
              <div className="flex items-center justify-between">
                <Link href={`/admin/orders/${r.id}`} className="font-mono font-bold text-navy hover:underline" dir="ltr">
                  {r.code}
                </Link>
                <span className="font-bold text-navy" dir="ltr">{formatMoneyEgp(r.grossMargin, locale)}</span>
              </div>
              <p className="text-muted-foreground">{isAr ? r.titleAr : r.titleEn}</p>
              <div className="grid grid-cols-3 gap-2 rounded-lg bg-mist/60 p-2 text-center">
                <div><p className="text-[10px] text-muted-foreground">{isAr ? "بيع" : "Sales"}</p><p className="font-semibold text-navy" dir="ltr">{formatMoneyEgp(r.salesValue, locale)}</p></div>
                <div><p className="text-[10px] text-muted-foreground">{isAr ? "تقديري" : "Est."}</p><p className="font-semibold text-navy" dir="ltr">{formatMoneyEgp(r.estimatedCost, locale)}</p></div>
                <div><p className="text-[10px] text-muted-foreground">{isAr ? "فعلي" : "Actual"}</p><p className="font-semibold text-navy" dir="ltr">{formatMoneyEgp(r.actualCost, locale)}</p></div>
              </div>
            </div>
          ))}
        </div>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-xs">
            <thead className="bg-mist/70 text-navy/80">
              <tr>
                <th className="px-4 py-3 text-start">{isAr ? "الأوردر" : "Order"}</th>
                <th className="px-3 py-3 text-start">{isAr ? "قيمة البيع" : "Sales Value"}</th>
                <th className="px-3 py-3 text-start">{isAr ? "التقديرية" : "Est. Cost"}</th>
                <th className="px-3 py-3 text-start">{isAr ? "الفعلية" : "Actual Cost"}</th>
                <th className="px-4 py-3 text-start">{isAr ? "الهامش التقديري" : "Est. Gross Margin"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {data.orderRows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3">
                    <Link href={`/admin/orders/${r.id}`} className="font-mono font-bold text-navy hover:underline" dir="ltr">
                      {r.code}
                    </Link>
                    <div className="text-muted-foreground">{isAr ? r.titleAr : r.titleEn}</div>
                  </td>
                  <td className="px-3 py-3 font-medium text-navy" dir="ltr">{formatMoneyEgp(r.salesValue, locale)}</td>
                  <td className="px-3 py-3 text-navy" dir="ltr">{formatMoneyEgp(r.estimatedCost, locale)}</td>
                  <td className="px-3 py-3 font-semibold text-navy" dir="ltr">{formatMoneyEgp(r.actualCost, locale)}</td>
                  <td className="px-4 py-3 font-bold text-navy" dir="ltr">{formatMoneyEgp(r.grossMargin, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-navy/10 bg-white">
        <div className="border-b border-navy/10 px-6 py-4">
          <h2 className="text-base font-bold text-navy">
            {isAr ? "دفتر الحركات والمصروفات الداخلية" : "Internal Expense Ledger"}
          </h2>
        </div>
        {data.expenses.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            {isAr ? "لا توجد حركات مالية مسجلة بعد." : "No expense entries recorded yet."}
          </p>
        ) : (
          <>
          <div className="divide-y divide-navy/10 md:hidden">
            {data.expenses.map((e) => (
              <div key={e.id} className="space-y-1 p-4 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-navy" dir="ltr">{e.orderCode}</span>
                  <span className="font-bold text-navy" dir="ltr">{formatMoneyEgp(e.amount, locale)}</span>
                </div>
                <p className="font-medium text-navy">{EXPENSE_CATEGORY_LABELS[e.category][locale]}</p>
                <p className="text-muted-foreground">{e.description}{e.reference ? ` (${e.reference})` : ""}</p>
                <p className="text-[11px] text-muted-foreground" dir="ltr">{e.expenseDate.slice(0, 10)}</p>
              </div>
            ))}
          </div>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-xs">
              <thead className="bg-mist/70 text-navy/80">
                <tr>
                  <th className="px-4 py-3 text-start">{isAr ? "الأوردر" : "Order"}</th>
                  <th className="px-3 py-3 text-start">{isAr ? "الفئة" : "Category"}</th>
                  <th className="px-3 py-3 text-start">{isAr ? "الوصف" : "Description"}</th>
                  <th className="px-3 py-3 text-start">{isAr ? "المبلغ" : "Amount"}</th>
                  <th className="px-4 py-3 text-start">{isAr ? "التاريخ" : "Date"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/10">
                {data.expenses.map((e) => (
                  <tr key={e.id}>
                    <td className="px-4 py-3 font-mono font-bold text-navy" dir="ltr">{e.orderCode}</td>
                    <td className="px-3 py-3 text-navy">{EXPENSE_CATEGORY_LABELS[e.category][locale]}</td>
                    <td className="px-3 py-3 text-navy/80">{e.description}{e.reference ? ` (${e.reference})` : ""}</td>
                    <td className="px-3 py-3 font-bold text-navy" dir="ltr">{formatMoneyEgp(e.amount, locale)}</td>
                    <td className="px-4 py-3 text-muted-foreground" dir="ltr">{e.expenseDate.slice(0, 10)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </section>
    </div>
  );
}
