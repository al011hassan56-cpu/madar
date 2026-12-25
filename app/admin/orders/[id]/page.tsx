import Link from "next/link";
import { Archive, ArrowLeft, ArrowRight, FileText, ListChecks, RotateCcw } from "lucide-react";
import { OrderEditForm } from "@/components/admin/order-edit-form";
import { OrderLifecycleBar } from "@/components/admin/order-lifecycle-bar";
import {
  CreateStageForm,
  OrderImageManager,
} from "@/components/admin/admin-forms";
import {
  DeliveryForm,
  DocumentUploadForm,
  ExpenseForm,
  OrderStatusTransitionForm,
  PrintReportButton,
  ProductionUpdateForm,
  QualityInspectionForm,
} from "@/components/admin/order-operations-forms";
import {
  StatusBadge,
  reviewStatusTone,
  stageStatusTone,
} from "@/components/orders/status-badge";
import { Button } from "@/components/ui/button";
import {
  CUSTOMER_TYPE_LABELS,
  DELIVERY_STATUS_LABELS,
  DOCUMENT_CATEGORY_LABELS,
  EXPENSE_CATEGORY_LABELS,
  QUALITY_STATUS_LABELS,
  orderStatusLabel,
  orderStatusToneClass,
} from "@/lib/admin-labels";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import { decimalLikeToString, formatMoneyEgp, sumMoneyStrings } from "@/lib/money";
import { getEffectivePermissions } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import {
  reviewAttendanceRequestAction,
  reviewParticipationAction,
  updateStageStatusAction,
} from "@/server/actions/admin";
import { toggleArchiveOrderAction } from "@/server/actions/enterprise";
import { applyTwelveStagePresetAction } from "@/server/actions/tracking";

export const dynamic = "force-dynamic";

const STAGE_STATUSES = ["PENDING", "IN_PROGRESS", "COMPLETED", "SKIPPED"] as const;

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [user, { locale, t }] = await Promise.all([
    requireUser(),
    getDictionary(),
  ]);
  const isAr = locale === "ar";
  const perms = await getEffectivePermissions(user.role);
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const [order, orderAuditLogs] = await Promise.all([
    prisma.order.findUnique({
      where: { id },
      include: {
        customer: true,
        productionManager: { select: { name: true } },
        stages: { orderBy: { sortOrder: "asc" } },
        statusHistory: {
          orderBy: { createdAt: "desc" },
          include: { changedBy: { select: { name: true } } },
        },
        productionUpdates: {
          orderBy: { recordedAt: "desc" },
          include: { recordedBy: { select: { name: true } } },
        },
        qualityInspections: { orderBy: { inspectionDate: "desc" } },
        deliveries: { orderBy: { deliveryDate: "desc" } },
        expenses: perms.canViewMoney
          ? {
              orderBy: { expenseDate: "desc" },
              include: { createdBy: { select: { name: true } } },
            }
          : false,
        documents: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            category: true,
            fileName: true,
            mimeType: true,
            sizeBytes: true,
            createdAt: true,
          },
        },
        participations: {
          orderBy: { createdAt: "desc" },
          include: { user: { select: { name: true, email: true } } },
        },
        attendanceRequests: {
          orderBy: { createdAt: "desc" },
          include: { user: { select: { name: true, email: true } } },
        },
      },
    }),
    prisma.activityLog
      .findMany({
        where: { entityType: "Order", entityId: id },
        orderBy: { createdAt: "desc" },
        take: 30,
        include: { user: { select: { name: true } } },
      })
      .catch(() => []),
  ]);

  if (!order) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-navy/10 bg-white p-10 text-center">
        <h1 className="text-xl font-bold text-navy">{t.orders.notFoundTitle}</h1>
        <Link href="/admin/orders" className="mt-4 inline-block">
          <Button variant="primary" size="sm">
            {isAr ? "قائمة الأوردرات" : "All Orders"}
          </Button>
        </Link>
      </div>
    );
  }

  const imageUrl = order.imageMime
    ? `/api/orders/${order.id}/image?v=${order.updatedAt.getTime()}`
    : null;
  const progressPercent =
    order.targetQuantity > 0
      ? Math.min(100, Math.floor((order.producedQuantity * 100) / order.targetQuantity))
      : 0;
  const remainingQty = Math.max(0, order.targetQuantity - order.producedQuantity);
  const nextSortOrder = order.stages.reduce((m, s) => Math.max(m, s.sortOrder), 0) + 1;

  const expensesList = Array.isArray(order.expenses) ? order.expenses : [];
  const actualCostEgp = sumMoneyStrings(
    expensesList.map((e) => decimalLikeToString(e.amount)),
  );
  const visibleDocs = perms.canViewMoney
    ? order.documents
    : order.documents.filter(
        (d) => d.category !== "FINANCIAL_DOCUMENT" && d.category !== "QUOTATION",
      );

  const fmtDate = (d: Date | null) =>
    d
      ? new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-GB", { dateStyle: "medium" }).format(d)
      : "—";

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-xl bg-navy p-6 text-mist print:border print:border-navy print:bg-white print:text-navy">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1 text-xs text-mist/75 hover:text-lime print:hidden"
            >
              <BackIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isAr ? "كل الأوردرات" : "All Orders"}</span>
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-bold text-lime print:text-navy" dir="ltr">
                {order.code}
              </span>
              <span
                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${orderStatusToneClass(order.status)}`}
              >
                {orderStatusLabel(order.status, locale)}
              </span>
              {order.isArchived ? (
                <span className="rounded-full bg-red-200 px-2.5 py-0.5 text-xs font-semibold text-red-900">
                  {isAr ? "مؤرشَف" : "Archived"}
                </span>
              ) : null}
            </div>
            <h1 className="text-2xl font-bold">
              {isAr ? order.titleAr : order.titleEn}
            </h1>
            <p className="text-xs text-mist/75 print:text-muted-foreground">
              {order.factoryName} · {order.city}
              {order.customer
                ? ` · ${order.customer.name} (${CUSTOMER_TYPE_LABELS[order.customer.type][locale]})`
                : ""}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 print:hidden">
            <Link href={`/admin/control-room/${order.id}`}>
              <Button type="button" variant="accent" size="sm" className="font-bold">
                {isAr ? "غرفة القيادة (Control Room)" : "Control Room"}
              </Button>
            </Link>
            <PrintReportButton label={isAr ? "طباعة التقرير" : "Print Report"} />
            {perms.canDelete ? (
              <form action={toggleArchiveOrderAction}>
                <input type="hidden" name="orderId" value={order.id} />
                <input
                  type="hidden"
                  name="archive"
                  value={order.isArchived ? "false" : "true"}
                />
                <Button type="submit" variant="outline" size="sm" className="border-mist/30 text-mist hover:bg-mist/10">
                  {order.isArchived ? (
                    <>
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      <span>{isAr ? "استعادة" : "Restore"}</span>
                    </>
                  ) : (
                    <>
                      <Archive className="h-4 w-4" aria-hidden="true" />
                      <span>{isAr ? "أرشفة" : "Archive"}</span>
                    </>
                  )}
                </Button>
              </form>
            ) : null}
          </div>
        </div>

        {/* Progress Summary */}
        <div className="mt-5 grid gap-3 border-t border-mist/15 pt-4 text-xs sm:grid-cols-4">
          <div>
            <p className="text-mist/65">{isAr ? "المستهدف" : "Target"}</p>
            <p className="mt-0.5 text-base font-bold" dir="ltr">{order.targetQuantity.toLocaleString("en-US")}</p>
          </div>
          <div>
            <p className="text-mist/65">{isAr ? "المنتَج / المتبقي" : "Produced / Remaining"}</p>
            <p className="mt-0.5 text-base font-bold" dir="ltr">
              {order.producedQuantity.toLocaleString("en-US")} / {remainingQty.toLocaleString("en-US")} ({progressPercent}%)
            </p>
          </div>
          <div>
            <p className="text-mist/65">{isAr ? "المسلَّم" : "Delivered"}</p>
            <p className="mt-0.5 text-base font-bold" dir="ltr">{order.deliveredQuantity.toLocaleString("en-US")}</p>
          </div>
          <div>
            <p className="text-mist/65">{isAr ? "التسليم المتوقع" : "Expected End"}</p>
            <p className="mt-0.5 text-base font-bold">{fmtDate(order.finalDeliveryDate ?? order.expectedEndDate)}</p>
          </div>
        </div>
      </div>

      {/* Lifecycle Progress & Status Transition History */}
      <section className="rounded-xl border border-navy/10 bg-white p-6 space-y-4">
        <h2 className="text-base font-bold text-navy">
          {isAr ? "دورة حياة الأوردر وسجل التغييرات" : "Order Lifecycle & Status History"}
        </h2>
        <OrderLifecycleBar status={order.status} locale={locale} />
        {perms.canChangeStat ? (
          <OrderStatusTransitionForm orderId={order.id} currentStatus={order.status} locale={locale} />
        ) : null}
        {order.statusHistory.length > 0 ? (
          <ol className="space-y-2 border-t border-navy/10 pt-4 text-xs">
            {order.statusHistory.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-mist/40 px-3 py-2">
                <span className="font-medium text-navy">
                  {h.fromStatus ? `${orderStatusLabel(h.fromStatus, locale)} → ` : ""}
                  <strong>{orderStatusLabel(h.toStatus, locale)}</strong>
                  {h.note ? ` · ${h.note}` : ""}
                </span>
                <span className="text-muted-foreground" dir="ltr">
                  {h.changedBy?.name ?? "System"} ·{" "}
                  {new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-GB", {
                    dateStyle: "short",
                    timeStyle: "short",
                  }).format(h.createdAt)}
                </span>
              </li>
            ))}
          </ol>
        ) : null}
      </section>

      {/* Edit Order Form */}
      {perms.canEdit ? (
        <OrderEditForm
          order={{
            id: order.id,
            code: order.code,
            titleAr: order.titleAr,
            titleEn: order.titleEn,
            descriptionAr: order.descriptionAr,
            descriptionEn: order.descriptionEn,
            factoryName: order.factoryName,
            suppliers: order.suppliers ?? "",
            city: order.city,
            productCategory: order.productCategory ?? "",
            productType: order.productType ?? "",
            fabricType: order.fabricType ?? "",
            fabricComposition: order.fabricComposition ?? "",
            fabricWeightGsm: order.fabricWeightGsm,
            fabricColor: order.fabricColor ?? "",
            productColors: order.productColors ?? "",
            availableSizes: order.availableSizes ?? "",
            sizeDistribution: order.sizeDistribution ?? "",
            manufacturingSpecs: order.manufacturingSpecs ?? "",
            requiredAccessories: order.requiredAccessories ?? "",
            additionalNotes: order.additionalNotes ?? "",
            targetQuantity: order.targetQuantity,
            minimumQuantity: order.minimumQuantity,
            unitPrice: decimalLikeToString(order.unitPrice),
            unitManufacturingCost: decimalLikeToString(order.unitManufacturingCost),
            estimatedExpenses: decimalLikeToString(order.estimatedExpenses),
            startDate: order.startDate ? order.startDate.toISOString().slice(0, 10) : "",
            expectedEndDate: order.expectedEndDate ? order.expectedEndDate.toISOString().slice(0, 10) : "",
            finalDeliveryDate: order.finalDeliveryDate ? order.finalDeliveryDate.toISOString().slice(0, 10) : "",
          }}
          canViewMoney={perms.canViewMoney}
          locale={locale}
        />
      ) : null}

      {/* Product Specifications + Model Image */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-navy/10 bg-white p-6 space-y-3">
          <h2 className="text-base font-bold text-navy">
            {isAr ? "مواصفات المنتج والخامة" : "Product & Fabric Specifications"}
          </h2>
          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div><dt className="text-muted-foreground">{isAr ? "الفئة" : "Category"}</dt><dd className="font-semibold text-navy">{order.productCategory ?? "—"}</dd></div>
            <div><dt className="text-muted-foreground">{isAr ? "النوع" : "Type"}</dt><dd className="font-semibold text-navy">{order.productType ?? "—"}</dd></div>
            <div><dt className="text-muted-foreground">{isAr ? "الموردون" : "Suppliers"}</dt><dd className="font-semibold text-navy">{order.suppliers ?? "—"}</dd></div>
            <div><dt className="text-muted-foreground">{isAr ? "القماش" : "Fabric"}</dt><dd className="font-semibold text-navy">{order.fabricType ?? "—"}</dd></div>
            <div><dt className="text-muted-foreground">{isAr ? "التركيب" : "Composition"}</dt><dd className="font-semibold text-navy">{order.fabricComposition ?? "—"}</dd></div>
            <div><dt className="text-muted-foreground">GSM</dt><dd className="font-semibold text-navy" dir="ltr">{order.fabricWeightGsm ?? "—"}</dd></div>
            <div><dt className="text-muted-foreground">{isAr ? "الألوان" : "Colors"}</dt><dd className="font-semibold text-navy">{order.productColors ?? order.fabricColor ?? "—"}</dd></div>
            <div><dt className="text-muted-foreground">{isAr ? "المقاسات" : "Sizes"}</dt><dd className="font-semibold text-navy">{order.availableSizes ?? "—"}</dd></div>
            <div><dt className="text-muted-foreground">{isAr ? "توزيع المقاسات" : "Size Dist."}</dt><dd className="font-semibold text-navy">{order.sizeDistribution ?? "—"}</dd></div>
          </dl>
          {order.manufacturingSpecs ? (
            <p className="rounded-lg bg-mist/50 p-3 text-xs text-navy">{order.manufacturingSpecs}</p>
          ) : null}
          {order.requiredAccessories ? (
            <p className="text-xs text-muted-foreground">
              <strong className="text-navy">{isAr ? "الإكسسوارات: " : "Accessories: "}</strong>
              {order.requiredAccessories}
            </p>
          ) : null}
        </section>

        <section className="rounded-xl border border-navy/10 bg-white p-6 space-y-4">
          <h2 className="text-base font-bold text-navy">{t.admin.modelImageTitle}</h2>
          <OrderImageManager
            orderId={order.id}
            imageUrl={imageUrl}
            alt={isAr ? order.titleAr : order.titleEn}
            t={t}
          />
        </section>
      </div>

      {/* Documents & Attachments */}
      <section className="rounded-xl border border-navy/10 bg-white p-6 space-y-4">
        <h2 className="text-base font-bold text-navy">
          {isAr ? "الملفات والمرفقات (Tech Pack / تصاميم / مستندات)" : "Documents & Attachments"}
        </h2>
        {perms.canEdit ? (
          <DocumentUploadForm orderId={order.id} locale={locale} />
        ) : null}
        {visibleDocs.length === 0 ? (
          <p className="text-xs text-muted-foreground">{isAr ? "لا توجد مرفقات مرفوعة." : "No attachments uploaded."}</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {visibleDocs.map((doc) => (
              <a
                key={doc.id}
                href={`/api/admin/documents/${doc.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 rounded-lg border border-navy/10 p-3 text-xs hover:bg-mist/50"
              >
                <FileText className="h-4 w-4 shrink-0 text-navy" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-navy">{doc.fileName}</p>
                  <p className="text-muted-foreground">
                    {DOCUMENT_CATEGORY_LABELS[doc.category][locale]} · {Math.max(1, Math.round(doc.sizeBytes / 1024))} KB
                  </p>
                </div>
              </a>
            ))}
          </div>
        )}
      </section>

      {/* Production Tracking */}
      <section className="rounded-xl border border-navy/10 bg-white p-6 space-y-4">
        <h2 className="text-base font-bold text-navy">
          {isAr ? "تحديثات الإنتاج" : "Production Tracking Updates"}
        </h2>
        {perms.canEdit ? (
          <ProductionUpdateForm orderId={order.id} currentProduced={order.producedQuantity} locale={locale} />
        ) : null}
        {order.productionUpdates.length === 0 ? (
          <p className="text-xs text-muted-foreground">{isAr ? "لا توجد تحديثات إنتاج مسجلة بعد." : "No production updates yet."}</p>
        ) : (
          <ul className="space-y-2 text-xs">
            {order.productionUpdates.map((u) => (
              <li key={u.id} className="rounded-lg border border-navy/10 p-3">
                <div className="flex flex-wrap justify-between gap-2 font-semibold text-navy">
                  <span dir="ltr">
                    {u.producedQuantity} / {order.targetQuantity} ({u.progressPercent}%)
                  </span>
                  <span className="text-muted-foreground" dir="ltr">
                    {u.recordedBy?.name ?? "—"} · {fmtDate(u.recordedAt)}
                  </span>
                </div>
                {u.notes ? <p className="mt-1 text-navy/80">{u.notes}</p> : null}
                {u.delayReason ? <p className="mt-1 font-medium text-amber-800">{isAr ? "سبب التأخير: " : "Delay: "}{u.delayReason}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Quality Control & Delivery */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-navy/10 bg-white p-6 space-y-4">
          <h2 className="text-base font-bold text-navy">
            {isAr ? "تقارير فحص الجودة" : "Quality Control Inspections"}
          </h2>
          {perms.canApprove ? (
            <QualityInspectionForm orderId={order.id} defaultInspector={user.name} locale={locale} />
          ) : null}
          {order.qualityInspections.length === 0 ? (
            <p className="text-xs text-muted-foreground">{isAr ? "لا توجد تقارير جودة." : "No QC reports yet."}</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {order.qualityInspections.map((q) => (
                <li key={q.id} className="rounded-lg border border-navy/10 p-3">
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="font-semibold text-navy">
                      {QUALITY_STATUS_LABELS[q.status][locale]} · {q.inspectorName}
                    </span>
                    <span className="text-muted-foreground" dir="ltr">
                      {fmtDate(q.inspectionDate)}
                    </span>
                  </div>
                  <p className="mt-1 text-navy/80" dir="ltr">
                    Inspected: {q.inspectedQuantity} | Accepted: {q.acceptedQuantity} | Rejected: {q.rejectedQuantity}
                  </p>
                  {q.defectNotes ? <p className="mt-1 text-muted-foreground">{q.defectNotes}</p> : null}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-navy/10 bg-white p-6 space-y-4">
          <h2 className="text-base font-bold text-navy">
            {isAr ? "سجل التسليم" : "Delivery Records"}
          </h2>
          {perms.canEdit ? (
            <DeliveryForm orderId={order.id} locale={locale} />
          ) : null}
          {order.deliveries.length === 0 ? (
            <p className="text-xs text-muted-foreground">{isAr ? "لا توجد تسليمات مسجلة." : "No deliveries recorded yet."}</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {order.deliveries.map((d) => (
                <li key={d.id} className="rounded-lg border border-navy/10 p-3">
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="font-semibold text-navy">
                      {DELIVERY_STATUS_LABELS[d.status][locale]} · {d.receiverName}
                    </span>
                    <span className="text-muted-foreground" dir="ltr">
                      {fmtDate(d.deliveryDate)}
                    </span>
                  </div>
                  <p className="mt-1 text-navy/80" dir="ltr">
                    Delivered: {d.deliveredQuantity} | Remaining: {d.remainingQuantity} | {d.location}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Internal Financial Records (STRICTLY RBAC GATED) */}
      {perms.canViewMoney ? (
        <section className="rounded-xl border border-navy/10 bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-navy">
              {isAr ? "السجلات المحاسبية الداخلية للأوردر (EGP)" : "Internal Order Financial Records (EGP)"}
            </h2>
            <span className="rounded-full bg-mist px-3 py-1 text-[11px] font-semibold text-navy">
              {isAr ? "للتسجيل الداخلي فقط" : "Internal bookkeeping only"}
            </span>
          </div>
          <div className="grid gap-3 rounded-xl bg-mist/60 p-4 text-xs sm:grid-cols-4">
            <div><p className="text-muted-foreground">{isAr ? "قيمة البيع" : "Sales Value"}</p><p className="mt-1 font-bold text-navy" dir="ltr">{formatMoneyEgp(decimalLikeToString(order.totalBudget), locale)}</p></div>
            <div><p className="text-muted-foreground">{isAr ? "التكلفة التقديرية" : "Estimated Cost"}</p><p className="mt-1 font-bold text-navy" dir="ltr">{formatMoneyEgp(decimalLikeToString(order.totalEstimatedCost), locale)}</p></div>
            <div><p className="text-muted-foreground">{isAr ? "المصروف الفعلي" : "Actual Cost"}</p><p className="mt-1 font-bold text-navy" dir="ltr">{formatMoneyEgp(actualCostEgp, locale)}</p></div>
            <div><p className="text-muted-foreground">{isAr ? "الهامش التقديري" : "Est. Gross Margin"}</p><p className="mt-1 font-bold text-navy" dir="ltr">{formatMoneyEgp(decimalLikeToString(order.estimatedGrossMargin), locale)}</p></div>
          </div>
          {perms.canCreate ? <ExpenseForm orderId={order.id} locale={locale} /> : null}
          {expensesList.length > 0 ? (
            <ul className="divide-y divide-navy/10 text-xs">
              {expensesList.map((e) => (
                <li key={e.id} className="flex flex-wrap justify-between gap-2 py-2.5">
                  <div>
                    <span className="font-semibold text-navy">{EXPENSE_CATEGORY_LABELS[e.category][locale]}</span>
                    <span className="text-muted-foreground"> · {e.description}</span>
                  </div>
                  <div className="flex gap-3 font-mono font-bold text-navy" dir="ltr">
                    <span>{formatMoneyEgp(decimalLikeToString(e.amount), locale)}</span>
                    <span className="font-normal text-muted-foreground">{fmtDate(e.expenseDate)}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      {/* Roadmap Stages */}
      <section className="rounded-xl border border-navy/10 bg-white p-6 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-navy">{t.admin.stagesTitle}</h2>
          {perms.canEdit && order.stages.length < 12 ? (
            <form action={applyTwelveStagePresetAction}>
              <input type="hidden" name="orderId" value={order.id} />
              <Button type="submit" variant="accent" size="sm">
                <ListChecks className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isAr
                    ? "تطبيق 12 مرحلة تصنيع قياسية"
                    : "Apply 12 Standard Stages"}
                </span>
              </Button>
            </form>
          ) : null}
        </div>
        <div className="mt-4 space-y-2.5">
          {order.stages.map((stage) => (
            <div key={stage.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-navy/10 p-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-navy">
                    {stage.sortOrder}. {isAr ? stage.titleAr : stage.titleEn}
                  </span>
                  <StatusBadge label={t.statuses.stage[stage.status]} tone={stageStatusTone(stage.status)} />
                </div>
              </div>
              {perms.canChangeStat ? (
                <form action={updateStageStatusAction} className="flex items-center gap-2">
                  <input type="hidden" name="stageId" value={stage.id} />
                  <input type="hidden" name="orderId" value={order.id} />
                  <select name="status" defaultValue={stage.status} className="rounded-lg border border-navy/20 bg-white px-2 py-1 text-xs text-navy">
                    {STAGE_STATUSES.map((st) => (
                      <option key={st} value={st}>{t.statuses.stage[st]}</option>
                    ))}
                  </select>
                  <Button type="submit" variant="outline" size="sm">{t.common.save}</Button>
                </form>
              ) : null}
            </div>
          ))}
        </div>
        {perms.canEdit ? (
          <div className="mt-5 border-t border-navy/10 pt-4">
            <h3 className="mb-2 text-xs font-bold text-navy">{t.admin.addStageTitle}</h3>
            <CreateStageForm orderId={order.id} nextSortOrder={nextSortOrder} t={t} />
          </div>
        ) : null}
      </section>

      {/* Legacy Participations & Attendance Requests Preserved */}
      <div className="grid gap-6 lg:grid-cols-2 print:hidden">
        <section className="rounded-xl border border-navy/10 bg-white p-6">
          <h2 className="mb-3 text-base font-bold text-navy">{t.admin.participationsTitle}</h2>
          {order.participations.length === 0 ? (
            <p className="text-xs text-muted-foreground">{t.admin.participationsEmpty}</p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {order.participations.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-navy/10 p-3">
                  <div>
                    <p className="font-semibold text-navy">{p.user.name} · {p.quantity}</p>
                    <StatusBadge label={t.statuses.participation[p.status]} tone={reviewStatusTone(p.status)} />
                  </div>
                  {perms.canApprove ? (
                    <div className="flex gap-1.5">
                      <form action={reviewParticipationAction}>
                        <input type="hidden" name="participationId" value={p.id} />
                        <input type="hidden" name="orderId" value={order.id} />
                        <input type="hidden" name="status" value="APPROVED" />
                        <Button type="submit" variant="accent" size="sm">{t.admin.approve}</Button>
                      </form>
                      <form action={reviewParticipationAction}>
                        <input type="hidden" name="participationId" value={p.id} />
                        <input type="hidden" name="orderId" value={order.id} />
                        <input type="hidden" name="status" value="REJECTED" />
                        <Button type="submit" variant="outline" size="sm">{t.admin.reject}</Button>
                      </form>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-navy/10 bg-white p-6">
          <h2 className="mb-3 text-base font-bold text-navy">{t.admin.attendanceTitle}</h2>
          {order.attendanceRequests.length === 0 ? (
            <p className="text-xs text-muted-foreground">{t.admin.attendanceEmpty}</p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {order.attendanceRequests.map((req) => (
                <div key={req.id} className="rounded-lg border border-navy/10 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-navy">{req.user.name}</span>
                    <StatusBadge label={t.statuses.attendance[req.status]} tone={reviewStatusTone(req.status)} />
                  </div>
                  <p className="mt-1 text-muted-foreground">{req.purpose}</p>
                  {perms.canApprove ? (
                    <form action={reviewAttendanceRequestAction} className="mt-2 flex flex-wrap gap-2">
                      <input type="hidden" name="requestId" value={req.id} />
                      <input type="hidden" name="orderId" value={order.id} />
                      <input name="adminNote" defaultValue={req.adminNote ?? ""} placeholder={t.admin.adminNotePlaceholder} className="min-w-[160px] flex-1 rounded border border-navy/20 px-2 py-1 text-xs" />
                      <select name="status" defaultValue={req.status === "PENDING" ? "APPROVED" : req.status} className="rounded border border-navy/20 px-2 py-1 text-xs">
                        <option value="APPROVED">{t.admin.approve}</option>
                        <option value="REJECTED">{t.admin.reject}</option>
                        <option value="ATTENDED">{t.admin.markAttended}</option>
                      </select>
                      <Button type="submit" variant="primary" size="sm">{t.common.save}</Button>
                    </form>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Per-Order Audit Log */}
      <section className="rounded-xl border border-navy/10 bg-white p-6 space-y-3 print:hidden">
        <h2 className="text-base font-bold text-navy">
          {isAr ? "سجل التعديلات والعمليات على الأوردر" : "Order Audit & Activity Log"}
        </h2>
        {orderAuditLogs.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            {isAr ? "لا توجد عمليات مسجلة على هذا الأوردر بعد." : "No audit events recorded for this order yet."}
          </p>
        ) : (
          <ul className="divide-y divide-navy/10 text-xs">
            {orderAuditLogs.map((log) => (
              <li key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-navy/10 px-2 py-0.5 font-mono font-semibold text-navy">
                    {log.action}
                  </span>
                  <span className="text-navy font-medium">{log.user?.name ?? "System"}</span>
                  {log.newValue ? (
                    <span className="max-w-md truncate font-mono text-[11px] text-muted-foreground" dir="ltr">
                      {log.newValue}
                    </span>
                  ) : null}
                </div>
                <span className="text-muted-foreground" dir="ltr">
                  {new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-GB", {
                    dateStyle: "short",
                    timeStyle: "short",
                  }).format(log.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
