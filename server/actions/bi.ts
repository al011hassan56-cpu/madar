"use server";

import { getCurrentUser } from "@/lib/auth";
import { formatMoneyEgp } from "@/lib/money";
import type { Locale } from "@/lib/i18n/config";
import { logActivity } from "@/server/services/audit.service";
import { getCeoBiReport, type BiFilters } from "@/server/services/bi.service";

export type AssistantEvidence = {
  label: string;
  value: string;
  source: string;
};

export type CeoAssistantResponse = {
  ok: true;
  answer: string;
  evidence: AssistantEvidence[];
  limitation?: string;
  periodLabel: string;
  generatedAt: string;
} | {
  ok: false;
  error: string;
};

export async function askCeoAssistantAction(
  rawQuestion: string,
  filters: BiFilters,
  locale: Locale,
): Promise<CeoAssistantResponse> {
  const user = await getCurrentUser();
  if (!user || user.role !== "SUPER_ADMIN") {
    return {
      ok: false,
      error:
        locale === "ar"
          ? "المساعد التحليلي متاح لحساب الـ CEO فقط."
          : "The CEO assistant is restricted to the CEO account.",
    };
  }

  const question = rawQuestion.trim();
  if (!question || question.length > 500) {
    return {
      ok: false,
      error:
        locale === "ar"
          ? "يرجى كتابة سؤال واضح (بحد أقصى 500 حرف)."
          : "Please enter a clear question (max 500 characters).",
    };
  }

  const isAr = locale === "ar";
  const report = await getCeoBiReport(filters);
  const periodLabel = isAr ? report.meta.periodLabelAr : report.meta.periodLabelEn;
  const q = question.toLowerCase();

  // Delayed or at-risk orders
  if (
    q.includes("تأخير") ||
    q.includes("متأخر") ||
    q.includes("معرضة") ||
    q.includes("delay") ||
    q.includes("late") ||
    q.includes("risk")
  ) {
    const delayed = report.ordersAnalytics.delayedOrderItems;
    const atRisk = report.ordersAnalytics.atRiskOrderItems;
    const evidence: AssistantEvidence[] = [
      {
        label: isAr ? "أوردرات متأخرة فعلياً" : "Actually Delayed Orders",
        value: String(delayed.length),
        source: "orders (finalDeliveryDate / expectedEndDate < today)",
      },
      {
        label: isAr ? "أوردرات معرضة للتأخير (خلال 7 أيام)" : "At Risk (due ≤ 7 days)",
        value: String(atRisk.length),
        source: "orders (progress < 90%)",
      },
    ];
    for (const item of delayed.slice(0, 3)) {
      evidence.push({
        label: item.code,
        value: isAr ? `متأخر ${item.daysLate} يوم (${item.factoryName})` : `${item.daysLate}d late (${item.factoryName})`,
        source: "orders",
      });
    }

    const answer =
      delayed.length === 0 && atRisk.length === 0
        ? isAr
          ? `لا توجد أوردرات متأخرة أو معرضة للتأخير حالياً خلال الفترة (${periodLabel}) بناءً على التواريخ المسجلة في جدول الأوردرات.`
          : `There are currently no delayed or at-risk orders in (${periodLabel}) based on recorded delivery dates.`
        : isAr
          ? `يوجد حالياً ${delayed.length} أوردر متأخر فعلياً، و${atRisk.length} أوردر معرض للتأخير خلال 7 أيام (نسبة إنجازه أقل من 90%).`
          : `There are ${delayed.length} delayed orders and ${atRisk.length} at-risk orders due within 7 days (<90% progress).`;

    return {
      ok: true,
      answer,
      evidence,
      limitation:
        report.ordersAnalytics.delayedOrderItems.length === 0 &&
        report.executive.activeOrders > 0
          ? isAr
            ? "ملاحظة: الأوردرات التي لا تحتوي على تاريخ تسليم متوقع لا تدخل في حساب التأخير."
            : "Note: Orders without expected/final delivery dates are excluded from delay checks."
          : undefined,
      periodLabel,
      generatedAt: report.meta.generatedAt,
    };
  }

  // Most demanded products
  if (
    q.includes("منتج") ||
    q.includes("طلب") ||
    q.includes("أكثر") ||
    q.includes("product") ||
    q.includes("demand") ||
    q.includes("top")
  ) {
    const top = report.ordersAnalytics.topProducts;
    if (top.length === 0) {
      return {
        ok: true,
        answer: isAr
          ? "البيانات غير كافية حالياً لتحديد المنتجات الأكثر طلباً لعدم وجود أوردرات مطابقة للفترة."
          : "Insufficient data to rank top demanded products for the selected period.",
        evidence: [],
        periodLabel,
        generatedAt: report.meta.generatedAt,
      };
    }
    const leader = top[0]!;
    return {
      ok: true,
      answer: isAr
        ? `أكثر منتج طلباً وفق البيانات الفعلية هو "${leader.titleAr}" (${leader.code}) بكمية مستهدفة ${leader.targetQty} قطعة وطلبات مشاركة مسجلة قدرها ${leader.participationQty} قطعة.`
        : `Top demanded product is "${leader.titleEn}" (${leader.code}) with ${leader.targetQty} target units and ${leader.participationQty} requested participation units.`,
      evidence: top.slice(0, 4).map((p) => ({
        label: `${p.code} · ${isAr ? p.titleAr : p.titleEn}`,
        value: isAr
          ? `${p.targetQty} مستهدف / ${p.participationQty} مشاركة`
          : `${p.targetQty} target / ${p.participationQty} participation`,
        source: "orders + order_participations",
      })),
      periodLabel,
      generatedAt: report.meta.generatedAt,
    };
  }

  // Best performing factories
  if (
    q.includes("مصنع") ||
    q.includes("مصانع") ||
    q.includes("factory") ||
    q.includes("factories")
  ) {
    const factories = report.factoryPerformance;
    if (factories.length === 0) {
      return {
        ok: true,
        answer: isAr
          ? "البيانات غير كافية حالياً لتقييم المصانع."
          : "Insufficient data to rank factories.",
        evidence: [],
        periodLabel,
        generatedAt: report.meta.generatedAt,
      };
    }
    const hasHistory = factories.some(
      (f) => f.onTimeRatePct !== null || f.qcPassRatePct !== null,
    );
    return {
      ok: true,
      answer: hasHistory
        ? isAr
          ? `أفضل المصانع أداءً وفق الالتزام بالمواعيد وجودة الفحص هو ${factories[0]!.name} (${factories[0]!.city}).`
          : `Top factory by recorded metrics is ${factories[0]!.name} (${factories[0]!.city}).`
        : isAr
          ? `يوجد ${factories.length} مصنع مسجل حالياً (أكثرهم أوردرات: ${factories[0]!.name} بعدد ${factories[0]!.totalOrders} أوردر)، ولكن البيانات غير كافية للحكم على الالتزام بالمواعيد أو نسبة الجودة لعدم تسجيل أوردرات مكتملة أو تقارير جودة بعد.`
          : `${factories.length} factories are registered (most orders: ${factories[0]!.name} with ${factories[0]!.totalOrders}), but data is insufficient to rank on-time delivery or QC pass rates yet.`,
      evidence: factories.slice(0, 4).map((f) => ({
        label: `${f.name} (${f.city})`,
        value: isAr
          ? `${f.totalOrders} أوردر · جودة: ${f.qcPassRatePct === null ? "غير مقاسة" : `${f.qcPassRatePct}%`} · التزام: ${f.onTimeRatePct === null ? "غير مقاس" : `${f.onTimeRatePct}%`}`
          : `${f.totalOrders} orders · QC: ${f.qcPassRatePct === null ? "N/A" : `${f.qcPassRatePct}%`} · On-time: ${f.onTimeRatePct === null ? "N/A" : `${f.onTimeRatePct}%`}`,
        source: "factories + orders + quality_inspections",
      })),
      periodLabel,
      generatedAt: report.meta.generatedAt,
    };
  }

  // Marketing / customer acquisition channels
  if (
    q.includes("قناة") ||
    q.includes("قنوات") ||
    q.includes("تسويق") ||
    q.includes("إعلان") ||
    q.includes("حملات") ||
    q.includes("channel") ||
    q.includes("marketing") ||
    q.includes("lead") ||
    q.includes("cac")
  ) {
    return {
      ok: true,
      answer: isAr
        ? `البيانات غير كافية للإجابة عن القنوات الإعلانية أو تكلفة اكتساب العميل لأن جداول مصادر العملاء والحملات والإنفاق الإعلاني غير موجودة في قاعدة البيانات الحالية. المتاح فعلياً فقط هو عدد طلبات المشاركة المسجلة عبر المنصة/واتساب (${report.marketingAnalytics.participationRequestsTotal} طلب، منها ${report.marketingAnalytics.whatsappRedirectedCount} تم تحويلها لواتساب).`
        : `Insufficient data to compare paid acquisition channels or CAC because lead sources, campaigns, and ad spend are not yet tracked in the database. Only platform/WhatsApp participation requests are recorded (${report.marketingAnalytics.participationRequestsTotal} total, ${report.marketingAnalytics.whatsappRedirectedCount} redirected to WhatsApp).`,
      evidence: [
        {
          label: isAr ? "طلبات المشاركة عبر المنصة" : "Platform Participation Requests",
          value: String(report.marketingAnalytics.participationRequestsTotal),
          source: "order_participations",
        },
        {
          label: isAr ? "محوّل إلى واتساب" : "Redirected to WhatsApp",
          value: String(report.marketingAnalytics.whatsappRedirectedCount),
          source: "order_participations.whatsappRedirectedAt",
        },
      ],
      limitation: isAr
        ? report.marketingAnalytics.missingSourcesAr.join(" ")
        : report.marketingAnalytics.missingSourcesEn.join(" "),
      periodLabel,
      generatedAt: report.meta.generatedAt,
    };
  }

  // Completion rate reasons
  if (
    q.includes("إكمال") ||
    q.includes("معدل") ||
    q.includes("انخفاض") ||
    q.includes("completion") ||
    q.includes("cancel")
  ) {
    const rate = report.executive.completionRatePct;
    return {
      ok: true,
      answer:
        report.executive.totalOrders === 0
          ? isAr
            ? "البيانات غير كافية لحساب معدل الإكمال لعدم وجود أوردرات."
            : "Insufficient data to evaluate completion rate."
          : isAr
            ? `معدل إكمال الأوردرات الحالي هو ${rate ?? 0}% (${report.executive.completedOrders} مكتمل من أصل ${report.executive.totalOrders}). باقي الأوردرات: ${report.executive.activeOrders} نشط، ${report.executive.delayedOrders} متأخر، و${report.executive.cancelledOrders} ملغى.`
            : `Current completion rate is ${rate ?? 0}% (${report.executive.completedOrders} of ${report.executive.totalOrders}). Remaining: ${report.executive.activeOrders} active, ${report.executive.delayedOrders} delayed, ${report.executive.cancelledOrders} cancelled.`,
      evidence: [
        {
          label: isAr ? "إجمالي الأوردرات" : "Total Orders",
          value: String(report.executive.totalOrders),
          source: "orders",
        },
        {
          label: isAr ? "المكتملة" : "Completed",
          value: String(report.executive.completedOrders),
          source: "orders (status=COMPLETED)",
        },
        {
          label: isAr ? "الملغاة" : "Cancelled",
          value: String(report.executive.cancelledOrders),
          source: "orders (status=CANCELLED)",
        },
      ],
      limitation:
        report.executive.totalOrders < 5
          ? isAr
            ? "حجم العينة صغير جداً حالياً للحكم على اتجاه إحصائي أو أسباب انخفاض."
            : "Sample size is currently too small to infer systemic completion bottlenecks."
          : undefined,
      periodLabel,
      generatedAt: report.meta.generatedAt,
    };
  }

  // Financial / profit / revenue questions
  if (
    q.includes("ربح") ||
    q.includes("مبيعات") ||
    q.includes("ايراد") ||
    q.includes("إيراد") ||
    q.includes("مصروف") ||
    q.includes("مالي") ||
    q.includes("revenue") ||
    q.includes("profit") ||
    q.includes("sales") ||
    q.includes("cost")
  ) {
    return {
      ok: true,
      answer: isAr
        ? `إجمالي قيمة الأوردرات هو ${formatMoneyEgp(report.executive.totalOrderValueEgp, locale)}، بينما المبيعات المسجلة (مكتمل/مسلم فقط) هي ${formatMoneyEgp(report.executive.recordedSalesValueEgp, locale)}، والمبالغ المحصلة فعلياً ${formatMoneyEgp(report.executive.collectedRevenueEgp, locale)}. هامش الربح التقديري ${formatMoneyEgp(report.executive.estimatedGrossMarginEgp, locale)}، أما هامش الربح الفعلي فـ ${report.financialAnalytics.actualGrossMarginEgp === null ? "غير قابل للحساب حالياً لنقص البيانات الفعلية" : formatMoneyEgp(report.financialAnalytics.actualGrossMarginEgp, locale)}.`
        : `Total order value is ${formatMoneyEgp(report.executive.totalOrderValueEgp, locale)}, recorded sales (delivered/completed) are ${formatMoneyEgp(report.executive.recordedSalesValueEgp, locale)}, and captured payments are ${formatMoneyEgp(report.executive.collectedRevenueEgp, locale)}. Estimated margin is ${formatMoneyEgp(report.executive.estimatedGrossMarginEgp, locale)}; actual margin is ${report.financialAnalytics.actualGrossMarginEgp === null ? "insufficient data" : formatMoneyEgp(report.financialAnalytics.actualGrossMarginEgp, locale)}.`,
      evidence: [
        {
          label: isAr ? "إجمالي قيمة الأوردرات" : "Total Order Value",
          value: formatMoneyEgp(report.executive.totalOrderValueEgp, locale),
          source: "orders.totalBudget (non-cancelled)",
        },
        {
          label: isAr ? "المبيعات المسجلة" : "Recorded Sales",
          value: formatMoneyEgp(report.executive.recordedSalesValueEgp, locale),
          source: "orders.totalBudget (DELIVERED/COMPLETED)",
        },
        {
          label: isAr ? "المبالغ المحصلة" : "Collected Payments",
          value: formatMoneyEgp(report.executive.collectedRevenueEgp, locale),
          source: "payment_transactions (CAPTURED)",
        },
        {
          label: isAr ? "المصروفات الفعلية المسجلة" : "Actual Expenses",
          value: formatMoneyEgp(report.financialAnalytics.recordedExpensesTotalEgp, locale),
          source: "order_expenses",
        },
      ],
      limitation:
        report.financialAnalytics.missingDataNotesAr.length > 0
          ? (isAr
              ? report.financialAnalytics.missingDataNotesAr.join(" ")
              : report.financialAnalytics.missingDataNotesEn.join(" "))
          : undefined,
      periodLabel,
      generatedAt: report.meta.generatedAt,
    };
  }

  // Default: Executive indicators needing attention
  const issues: string[] = [];
  if (report.executive.delayedOrders > 0) {
    issues.push(
      isAr
        ? `${report.executive.delayedOrders} أوردر متأخر`
        : `${report.executive.delayedOrders} delayed orders`,
    );
  }
  if (report.ordersAnalytics.atRiskOrderItems.length > 0) {
    issues.push(
      isAr
        ? `${report.ordersAnalytics.atRiskOrderItems.length} أوردر معرض للتأخير`
        : `${report.ordersAnalytics.atRiskOrderItems.length} orders at risk`,
    );
  }
  if (report.ordersAnalytics.quantities.target > 0 && report.ordersAnalytics.quantities.produced === 0) {
    issues.push(
      isAr
        ? "لم يُسجل أي إنتاج فعلي بعد مقابل الكميات المستهدفة"
        : "No produced quantity logged yet against target quantities",
    );
  }
  if (report.financialAnalytics.actualMarginOrdersCount === 0) {
    issues.push(
      isAr
        ? "لا توجد مصروفات فعلية مسجلة لحساب هامش الربح الفعلي"
        : "No actual expenses recorded to calculate actual gross margin",
    );
  }
  if (report.marketingAnalytics.participationRequestsPending > 0) {
    issues.push(
      isAr
        ? `${report.marketingAnalytics.participationRequestsPending} طلب مشاركة بانتظار المراجعة`
        : `${report.marketingAnalytics.participationRequestsPending} participation requests pending review`,
    );
  }

  return {
    ok: true,
    answer:
      issues.length > 0
        ? isAr
          ? `أهم المؤشرات التي تحتاج تدخلاً إدارياً خلال (${periodLabel}): ${issues.join("، ")}.`
          : `Key indicators needing executive attention (${periodLabel}): ${issues.join(", ")}.`
        : isAr
          ? `لا توجد تنبيهات تشغيلية عاجلة مسجلة حالياً خلال (${periodLabel}).`
          : `No urgent operational flags recorded in (${periodLabel}).`,
    evidence: [
      {
        label: isAr ? "الأوردرات النشطة / الإجمالي" : "Active / Total Orders",
        value: `${report.executive.activeOrders} / ${report.executive.totalOrders}`,
        source: "orders",
      },
      {
        label: isAr ? "الكميات المنفذة / المستهدفة" : "Produced / Target Qty",
        value: `${report.ordersAnalytics.quantities.produced} / ${report.ordersAnalytics.quantities.target}`,
        source: "orders",
      },
      {
        label: isAr ? "طلبات مشاركة معلّقة" : "Pending Participations",
        value: String(report.marketingAnalytics.participationRequestsPending),
        source: "order_participations",
      },
    ],
    periodLabel,
    generatedAt: report.meta.generatedAt,
  };
}

export async function logBiPrintAction(summary: string): Promise<void> {
  const user = await getCurrentUser();
  if (!user || user.role !== "SUPER_ADMIN") return;
  await logActivity({
    userId: user.id,
    action: "BI_REPORT_PRINTED",
    entityType: "CeoBiReport",
    entityId: "executive-bi",
    newValue: { summary: summary.slice(0, 300) },
  });
}
