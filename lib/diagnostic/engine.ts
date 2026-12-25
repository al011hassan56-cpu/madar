import type { DiagnosticSegment, LeadStage } from "@prisma/client";
import {
  CONCERN_LABELS,
  DOC_LABELS,
  SEGMENT_META,
  type DiagnosticOption,
} from "@/lib/diagnostic/catalog";

export type QuestionRecord = {
  code: string;
  segment: DiagnosticSegment | null;
  orderIndex: number;
  titleAr: string;
  titleEn: string;
  inputType: "SINGLE" | "MULTI" | "TEXT";
  options: DiagnosticOption[];
};

export type RecommendationItem = {
  key: string;
  titleAr: string;
  titleEn: string;
  reasonAr: string;
  reasonEn: string;
  href: string;
  ctaAr: string;
  ctaEn: string;
  priority: "PRIMARY" | "SECONDARY" | "EDUCATION";
};

export type ComputedDiagnosticReport = {
  segment: DiagnosticSegment;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  profile: {
    segmentLabelAr: string;
    segmentLabelEn: string;
    answeredCount: number;
    totalQuestions: number;
    urgencyLevel: "LOW" | "MEDIUM" | "HIGH";
    readinessLevel: "EXPLORING" | "NEEDS_INFO" | "READY";
    completenessPercent: number;
    initialStage: LeadStage;
    customerAnswers: Array<{
      code: string;
      questionAr: string;
      questionEn: string;
      valuesAr: string[];
      valuesEn: string[];
    }>;
  };
  challenges: Array<{ key: string; ar: string; en: string }>;
  opportunities: Array<{ ar: string; en: string }>;
  missingInfo: Array<{ key: string; ar: string; en: string }>;
  recommendations: RecommendationItem[];
  educationTags: string[];
  methodologyNoteAr: string;
  methodologyNoteEn: string;
};

export function generateDiagnosticReport(input: {
  segment: DiagnosticSegment;
  questions: QuestionRecord[];
  answers: Record<string, string | string[]>;
}): ComputedDiagnosticReport {
  const { segment, questions, answers } = input;
  const meta = SEGMENT_META[segment];

  let urgencyScore = 0;
  let readinessScore = 0;
  const concernSet = new Set<string>();
  const docSet = new Set<string>();
  const educationTagSet = new Set<string>();

  const customerAnswers: ComputedDiagnosticReport["profile"]["customerAnswers"] =
    [];
  let answeredCount = 0;

  for (const q of questions) {
    const raw = answers[q.code];
    const selectedValues = Array.isArray(raw)
      ? raw.filter((v): v is string => typeof v === "string" && v.trim().length > 0)
      : typeof raw === "string" && raw.trim().length > 0
        ? [raw.trim()]
        : [];

    if (selectedValues.length > 0) {
      answeredCount += 1;
    }

    const valuesAr: string[] = [];
    const valuesEn: string[] = [];

    for (const val of selectedValues) {
      const opt = q.options.find((o) => o.value === val);
      if (opt) {
        valuesAr.push(opt.labelAr);
        valuesEn.push(opt.labelEn);
        urgencyScore += opt.urgencyDelta ?? 0;
        readinessScore += opt.readinessDelta ?? 0;
        if (opt.concernKey) {
          concernSet.add(opt.concernKey);
          educationTagSet.add(opt.concernKey);
        }
        if (opt.docKey) {
          docSet.add(opt.docKey);
        }
      } else {
        valuesAr.push(val);
        valuesEn.push(val);
      }
    }

    customerAnswers.push({
      code: q.code,
      questionAr: q.titleAr,
      questionEn: q.titleEn,
      valuesAr,
      valuesEn,
    });
  }

  const totalQuestions = Math.max(questions.length, 1);
  const completenessPercent = Math.min(
    100,
    Math.round((answeredCount / totalQuestions) * 100),
  );

  const urgencyLevel: "LOW" | "MEDIUM" | "HIGH" =
    urgencyScore >= 3 ? "HIGH" : urgencyScore <= -1 ? "LOW" : "MEDIUM";

  const readinessLevel: "EXPLORING" | "NEEDS_INFO" | "READY" =
    segment === "COMMERCIAL_PARTICIPANT" &&
    (concernSet.has("needs_education") || readinessScore <= 0)
      ? "NEEDS_INFO"
      : readinessScore >= 3
        ? "READY"
        : readinessScore <= -1
          ? "EXPLORING"
          : "NEEDS_INFO";

  const challenges = Array.from(concernSet).map((key) => ({
    key,
    ar: CONCERN_LABELS[key]?.ar ?? key,
    en: CONCERN_LABELS[key]?.en ?? key,
  }));

  const missingInfo = Array.from(docSet).map((key) => ({
    key,
    ar: DOC_LABELS[key]?.ar ?? key,
    en: DOC_LABELS[key]?.en ?? key,
  }));

  const recommendations: RecommendationItem[] = [];
  const opportunities: Array<{ ar: string; en: string }> = [];

  if (segment === "ASPIRING_FOUNDER") {
    recommendations.push({
      key: "brand-building",
      titleAr: "خدمة تأسيس البراندات (MADAR Brand Building)",
      titleEn: "MADAR Brand Building",
      reasonAr: "تناسب احتياجك لبناء الهوية والتغليف والقصة قبل التوسع في الإنتاج.",
      reasonEn: "Matches your need to establish brand identity and packaging before scaling production.",
      href: "/brand-building",
      ctaAr: "استكشف باقة تأسيس البراندات",
      ctaEn: "Explore Brand Building",
      priority: "PRIMARY",
    });
    if (readinessLevel === "READY" || concernSet.has("production_start")) {
      recommendations.push({
        key: "request-mfg",
        titleAr: "تقديم طلب تصنيع أولي (MADAR Production)",
        titleEn: "Request Initial Production",
        reasonAr: "لتنفيذ دفعة أولى مدروسة بمواصفات واضحة.",
        reasonEn: "To execute a measured first batch with clear specs.",
        href: "/request-manufacturing",
        ctaAr: "قدّم طلب تصنيع أولي",
        ctaEn: "Request Manufacturing",
        priority: "SECONDARY",
      });
    }
    opportunities.push(
      { ar: "البدء بتصور وهوية واضحة يقلل أخطاء أول دفعة إنتاج.", en: "Starting with a clear brand identity reduces first-batch rework." },
      { ar: "اختبار السوق بكميات صغيرة قبل الالتزام بمخزون كبير.", en: "Testing demand with smaller MOQs limits excess inventory risk." },
    );
  } else if (segment === "EXISTING_BRAND") {
    recommendations.push({
      key: "production",
      titleAr: "تنسيق التصنيع (MADAR Production)",
      titleEn: "MADAR Production",
      reasonAr: "لتنظيم مراحل التصنيع ومتابعة الجودة والتسليم داخل غرفة قيادة الأوردر.",
      reasonEn: "To coordinate production stages, QC, and delivery tracking.",
      href: "/request-manufacturing",
      ctaAr: "قدّم طلب تصنيع ومراجعة تكلفة",
      ctaEn: "Submit Production Request",
      priority: "PRIMARY",
    });
    recommendations.push({
      key: "trade",
      titleAr: "MADAR Trade والطلبات التجارية",
      titleEn: "MADAR Trade",
      reasonAr: "مناسب إذا كنت تبحث عن بدائل توريد أو عروض أسعار متجددة.",
      reasonEn: "Helpful if you need alternative sourcing or recurring quotes.",
      href: "/trade",
      ctaAr: "تصفّح MADAR Trade",
      ctaEn: "Explore MADAR Trade",
      priority: "SECONDARY",
    });
    opportunities.push(
      { ar: "توحيد متابعة المراحل يقلل مخاطر التأخير غير المرئي.", en: "Centralized stage tracking exposes bottlenecks earlier." },
      { ar: "فصل بنود التكلفة يساعد على مراجعة هوامش الربح بدقة.", en: "Itemized costing clarifies true unit economics." },
    );
  } else if (segment === "TRADER") {
    recommendations.push({
      key: "trade",
      titleAr: "MADAR Trade",
      titleEn: "MADAR Trade",
      reasonAr: "لإدارة طلبات التوريد وعروض الأسعار والمقارنة الموضوعية.",
      reasonEn: "To manage sourcing requests, quotes, and structured comparisons.",
      href: "/trade",
      ctaAr: "ابدأ عبر MADAR Trade",
      ctaEn: "Open MADAR Trade",
      priority: "PRIMARY",
    });
    recommendations.push({
      key: "orders",
      titleAr: "الأوردرات المتاحة حالياً",
      titleEn: "Active Production Orders",
      reasonAr: "استكشف الأوردرات المنشورة لمراجعة الكميات والأسعار والمواعيد.",
      reasonEn: "Review published orders, pricing, and timelines.",
      href: "/orders",
      ctaAr: "تصفّح الأوردرات",
      ctaEn: "Browse Orders",
      priority: "SECONDARY",
    });
    opportunities.push(
      { ar: "مقارنة العروض وفق الجودة وإعادة التوريد وليس السعر فقط.", en: "Compare offers on quality and replenishment, not price alone." },
    );
  } else if (segment === "FACTORY") {
    recommendations.push({
      key: "factories-network",
      titleAr: "شبكة مصانع MADAR",
      titleEn: "MADAR Production Network",
      reasonAr: "لعرض قدرات مصنعك وتخصصاتك أمام أوردرات إنتاج متوافقة.",
      reasonEn: "To present your capabilities for compatible production orders.",
      href: "/factories",
      ctaAr: "استكشف شبكة المصانع",
      ctaEn: "Explore Factories Network",
      priority: "PRIMARY",
    });
    recommendations.push({
      key: "submit-profile",
      titleAr: "تسجيل بيانات المصنع والتواصل",
      titleEn: "Submit Factory Profile",
      reasonAr: "لتسهيل تقييم فريق التشغيل لقدراتك وإسناد فرص مناسبة.",
      reasonEn: "Helps operations evaluate capacity and match suitable orders.",
      href: "/request-manufacturing",
      ctaAr: "تواصل مع فريق التشغيل",
      ctaEn: "Contact Operations",
      priority: "SECONDARY",
    });
    opportunities.push(
      { ar: "توثيق الطاقة المتاحة وإجراءات QC يسرّع التوافق مع أوردرات جديدة.", en: "Documented open capacity and QC routines speed up order matching." },
    );
  } else if (segment === "SUPPLIER") {
    recommendations.push({
      key: "supplier-network",
      titleAr: "شبكة موردي MADAR",
      titleEn: "MADAR Supplier Network",
      reasonAr: "لربط عروض الخامات والخدمات باحتياجات الأوردرات والمصانع.",
      reasonEn: "To align your material/service offers with active order needs.",
      href: "/request-manufacturing",
      ctaAr: "أرسل عرض التوريد",
      ctaEn: "Submit Supply Offer",
      priority: "PRIMARY",
    });
    recommendations.push({
      key: "factories",
      titleAr: "تعرّف على شبكة التصنيع",
      titleEn: "Explore Factories Network",
      reasonAr: "للاطلاع على التخصصات التي تخدمها خاماتك أو خدماتك.",
      reasonEn: "Review manufacturing specialties served by your products.",
      href: "/factories",
      ctaAr: "عرض شبكة المصانع",
      ctaEn: "View Factories",
      priority: "SECONDARY",
    });
    opportunities.push(
      { ar: "وضوح المواصفات الفنية والحد الأدنى يختصر دورة الموافقة.", en: "Clear technical specs and MOQs shorten buyer approval cycles." },
    );
  } else {
    // COMMERCIAL_PARTICIPANT — education-first, zero pressure, zero return promises!
    recommendations.push({
      key: "transparency-center",
      titleAr: "مركز شفافية المشاركة التجارية",
      titleEn: "Commercial Participation Transparency Center",
      reasonAr: "يشرح كيفية عمل الأوردرات، التكاليف، المخاطر، المسؤوليات التعاقدية، والتسوية قبل أي قرار.",
      reasonEn: "Explains order mechanics, costs, risks, responsibilities, and settlement before any decision.",
      href: "/participation-center",
      ctaAr: "راجع مركز الشفافية والمخاطر",
      ctaEn: "Read Transparency Center",
      priority: "PRIMARY",
    });
    if (readinessLevel === "READY") {
      recommendations.push({
        key: "live-orders",
        titleAr: "استعراض الأوردرات النشطة ومستنداتها المسموح بها",
        titleEn: "Review Live Orders & Authorized Details",
        reasonAr: "أبديت استعدادك لمراجعة فرصة فعلية وشروطها التجارية ومخاطرها.",
        reasonEn: "You indicated readiness to review an actual order and its commercial terms.",
        href: "/orders",
        ctaAr: "استعرض الأوردرات النشطة",
        ctaEn: "Browse Active Orders",
        priority: "SECONDARY",
      });
    } else {
      recommendations.push({
        key: "education-path",
        titleAr: "المسار التوضيحي قبل اتخاذ أي قرار",
        titleEn: "Educational Pathway First",
        reasonAr: "لا نضغط لاتخاذ قرار مشاركة قبل فهم جميع التفاصيل والمخاطر.",
        reasonEn: "No pressure to participate before reviewing every detail and risk.",
        href: "/participation-center#education",
        ctaAr: "ابدأ القراءة التوضيحية",
        ctaEn: "Start Educational Review",
        priority: "EDUCATION",
      });
    }
    opportunities.push(
      {
        ar: "مراجعة تفاصيل الأوردر والمخاطر والمستندات قبل أي التزام تقلل عدم اليقين.",
        en: "Reviewing order details, risks, and agreements beforehand reduces uncertainty.",
      },
      {
        ar: "الاطلاع على متابعة مراحل الإنتاج يمنح وضوحاً تشغيلياً (مع بقاء المخاطر التجارية قائمة).",
        en: "Stage visibility improves operational clarity, though commercial risks always remain.",
      },
    );
  }

  let initialStage: LeadStage = "DIAGNOSTIC_COMPLETED";
  if (segment === "COMMERCIAL_PARTICIPANT" && readinessLevel !== "READY") {
    initialStage = "NEEDS_EDUCATION";
  } else if (readinessLevel === "READY") {
    initialStage = "QUALIFIED";
  } else if (urgencyLevel === "LOW") {
    initialStage = "NOT_READY";
  }

  const titleAr = `تقرير التشخيص المبدئي — ${meta.labelAr}`;
  const titleEn = `Diagnostic Report — ${meta.labelEn}`;

  const summaryAr =
    segment === "COMMERCIAL_PARTICIPANT"
      ? `بناءً على إجاباتك (${answeredCount} من ${totalQuestions})، حدّد التقرير ${challenges.length} تحفظات رئيسية و${missingInfo.length} بنود ومستندات يُنصح بمراجعتها قبل أي قرار مشاركة. هذا التقرير لأغراض الفهم والتقييم ولا يتضمن أي وعد بعائد مضمون.`
      : `بناءً على إجاباتك (${answeredCount} من ${totalQuestions})، يندرج وضعك ضمن مسار "${meta.labelAr}" مع ${challenges.length} تحديات محددة وتوصيات عملية مرتبطة بخدمات مدار الفعلية.`;

  const summaryEn =
    segment === "COMMERCIAL_PARTICIPANT"
      ? `Based on your ${answeredCount}/${totalQuestions} responses, we identified ${challenges.length} primary concerns and ${missingInfo.length} disclosure items to review before deciding. This report is informational and carries no guaranteed-return claim.`
      : `Based on your ${answeredCount}/${totalQuestions} responses, your profile aligns with "${meta.labelEn}" with ${challenges.length} identified challenges matched to real MADAR services.`;

  return {
    segment,
    titleAr,
    titleEn,
    summaryAr,
    summaryEn,
    profile: {
      segmentLabelAr: meta.labelAr,
      segmentLabelEn: meta.labelEn,
      answeredCount,
      totalQuestions,
      urgencyLevel,
      readinessLevel,
      completenessPercent,
      initialStage,
      customerAnswers,
    },
    challenges,
    opportunities,
    missingInfo,
    recommendations,
    educationTags: Array.from(educationTagSet),
    methodologyNoteAr:
      "منهجية التقرير: (1) الإجابات والتحديات من بيانات أدخلتها أنت مباشرة. (2) نسبة الاكتمال ومستوى الجاهزية والأولوية مؤشرات محسوبة بقواعد شفافة داخل الخادم دون تقييم ائتماني. (3) التوصيات مرتبطة بخدمات مدار الفعلية، ولا توجد أي أرقام مالية أو توقعات ربح مفبركة.",
    methodologyNoteEn:
      "Methodology: (1) Responses & concerns are customer-provided. (2) Completeness, readiness, and urgency are rule-based server indicators—never creditworthiness scores. (3) Recommendations map to real MADAR services with zero fabricated financial projections.",
  };
}
