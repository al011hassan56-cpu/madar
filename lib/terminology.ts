export type BusinessTerm = {
  id: string;
  termEn: string;
  termAr: string;
  definitionEn: string;
  definitionAr: string;
  phrases: readonly string[];
  keywords: readonly string[];
  reasonAr: string;
  reasonEn: string;
};

export type TermSuggestion = {
  term: BusinessTerm;
  score: number;
  matchedSignals: string[];
  reasonAr: string;
  reasonEn: string;
};

export const MADAR_BUSINESS_TERMS: readonly BusinessTerm[] = [
  {
    id: "order-based-collective-manufacturing",
    termEn: "Order-Based Collective Manufacturing",
    termAr: "منظومة الإنتاج التعاوني القائمة على الأوردرات",
    definitionEn:
      "A manufacturing model where multiple orders or participants collaborate to execute production runs efficiently based on confirmed orders.",
    definitionAr:
      "نموذج تصنيعي يتعاون فيه أكثر من طرف أو أوردر لتنفيذ دورات الإنتاج بكفاءة اعتماداً على طلبات فعلية ومؤكدة.",
    phrases: [
      "إنتاج تعاوني قائم على الأوردرات",
      "تصنيع جماعي بالأوردرات",
      "أوردرات جماعية",
      "نموذج عمل مدار",
      "collective manufacturing",
      "order based collective",
      "shared production orders",
    ],
    keywords: ["تعاوني", "جماعي", "الأوردرات", "أوردرات", "مشاركة", "collective", "orders"],
    reasonAr: "النص يصف نموذجاً يجمع بين الأوردرات الفعلية والإنتاج التعاوني الجماعي.",
    reasonEn: "Your text describes combining confirmed orders with collective production.",
  },
  {
    id: "collective-production-financing",
    termEn: "Collective Production Financing",
    termAr: "تمويل الإنتاج الجماعي",
    definitionEn:
      "Structuring production capital across multiple participating stakeholders for a confirmed manufacturing cycle (subject to legal/regulatory governance).",
    definitionAr:
      "تنظيم تغطية تكلفة دورة إنتاج مؤكدة عبر مشاركة جماعية بين أطراف متعددة (مع خضوع أي تطبيق فعلي للمراجعة القانونية والتنظيمية).",
    phrases: [
      "تمويل الإنتاج",
      "تمويل جماعي للإنتاج",
      "تغطية تكلفة الإنتاج",
      "تمويل الأوردرات",
      "production financing",
      "collective financing",
      "funding production",
    ],
    keywords: ["تمويل", "تغطية", "رأس مال", "ميزانية", "تكلفة الإنتاج", "financing", "funding", "capital"],
    reasonAr: "السياق يتناول تغطية تكاليف التصنيع أو التمويل الجماعي لدورات الإنتاج.",
    reasonEn: "The context mentions funding or covering manufacturing cycle costs collectively.",
  },
  {
    id: "order-based-manufacturing",
    termEn: "Order-Based Manufacturing",
    termAr: "التصنيع القائم على الطلب",
    definitionEn:
      "Producing goods strictly in response to verified customer or partner orders rather than speculative inventory.",
    definitionAr:
      "تصنيع المنتجات استناداً إلى أوردرات فعلية ومؤكدة بدلاً من الإنتاج العشوائي أو التخزين غير المضمون.",
    phrases: [
      "التصنيع حسب الطلب",
      "تصنيع قائم على الأوردر",
      "الإنتاج بعد الطلب",
      "بدون مخزون مكدس",
      "order-based manufacturing",
      "made to order",
      "on-demand manufacturing",
    ],
    keywords: ["حسب الطلب", "أوردر", "الأوردر", "مؤكد", "مخزون", "order-based", "mto"],
    reasonAr: "الجملة تشير إلى ربط عملية التصنيع مباشرةً بأوردرات محددة وتجنّب المخزون الزائد.",
    reasonEn: "Your sentence links manufacturing directly to confirmed orders instead of excess stock.",
  },
  {
    id: "collaborative-production",
    termEn: "Collaborative Production",
    termAr: "الإنتاج التعاوني",
    definitionEn:
      "A coordinated effort where brands, suppliers, and factories share workflows and execution visibility to manufacture together.",
    definitionAr:
      "آلية عمل منسّقة تجمع البراندات والمصانع والموردين لتبادل مراحل التنفيذ والبيانات وإنجاز الإنتاج بشكل مشترك.",
    phrases: [
      "الإنتاج المشترك",
      "تعاون مع المصانع",
      "شراكة تصنيع",
      "العمل المشترك في الإنتاج",
      "collaborative production",
      "joint manufacturing",
    ],
    keywords: ["مشترك", "تعاون", "شراكة", "المصانع", "مصنع", "collaborative", "partnership"],
    reasonAr: "المحتوى يركّز على التعاون والتكامل بين البراندات والمصانع أثناء التشغيل.",
    reasonEn: "The text highlights joint execution between brands, suppliers, and factories.",
  },
  {
    id: "b2b-marketplace",
    termEn: "B2B Marketplace",
    termAr: "سوق إلكتروني بين الشركات",
    definitionEn:
      "A digital platform enabling businesses—such as clothing brands, wholesalers, and factories—to discover partners and transact efficiently.",
    definitionAr:
      "منصة رقمية تربط الشركات ببعضها (مثل براندات الملابس وتجار الجملة والمصانع) لتبادل الفرص والخدمات بكفاءة.",
    phrases: [
      "بين الشركات",
      "منصة تربط الشركات",
      "سوق رقمي للشركات",
      "تجار الجملة والمصانع",
      "b2b marketplace",
      "business to business",
    ],
    keywords: ["شركات", "براندات", "جملة", "تجار", "سوق", "b2b", "marketplace", "brands"],
    reasonAr: "السياق يخاطب تعاملات رقمية بين شركات وبراندات ومصانع وليس مستهلكاً فردياً.",
    reasonEn: "The context addresses digital trade and connections between businesses and brands.",
  },
  {
    id: "manufacturing-coordination-platform",
    termEn: "Manufacturing Coordination Platform",
    termAr: "منصة تنسيق العمليات التصنيعية",
    definitionEn:
      "A central operating layer that aligns planning, specifications, production stages, quality control, and delivery across factories.",
    definitionAr:
      "طبقة تشغيل مركزية تنظّم التخطيط والمواصفات ومراحل الإنتاج وفحص الجودة والتسليم عبر المصانع الشريكة.",
    phrases: [
      "تنسيق العمليات التصنيعية",
      "إدارة مراحل الإنتاج",
      "تشغيل الإنتاج",
      "متابعة خطوط الإنتاج",
      "manufacturing coordination",
      "production operations platform",
    ],
    keywords: ["تنسيق", "مراحل", "جودة", "تشغيل", "متابعة", "خطوط الإنتاج", "coordination", "workflow"],
    reasonAr: "النص يعرّف دور المنصة في تنظيم ومزامنة مراحل التصنيع والجودة والتسليم.",
    reasonEn: "Your text describes coordinating specs, production stages, QC, and delivery.",
  },
  {
    id: "demand-aggregation",
    termEn: "Demand Aggregation",
    termAr: "تجميع الطلب",
    definitionEn:
      "Combining smaller orders from multiple customers into unified production batches to lower unit costs and meet factory minimums.",
    definitionAr:
      "دمج طلبات صغيرة متعددة في دفعة إنتاج واحدة لتحقيق الحد الأدنى للمصانع وتقليل تكلفة الوحدة.",
    phrases: [
      "تجميع الطلبات",
      "دمج الأوردرات",
      "توحيد الطلب",
      "تحقيق الحد الأدنى",
      "تقليل تكلفة الوحدة",
      "demand aggregation",
      "pooling orders",
      "batch orders",
    ],
    keywords: ["تجميع", "دمج", "توحيد", "الحد الأدنى", "دفعة", "aggregation", "moq", "pooling"],
    reasonAr: "الجملة تتحدث عن دمج طلبات متعددة لتحسين التكلفة أو تلبية الحد الأدنى للإنتاج.",
    reasonEn: "The sentence focuses on pooling multiple smaller requests into one production batch.",
  },
  {
    id: "production-capacity-utilization",
    termEn: "Production Capacity Utilization",
    termAr: "استغلال الطاقة الإنتاجية",
    definitionEn:
      "Maximizing the effective use of available factory machines, labor, and time slots to eliminate idle manufacturing capacity.",
    definitionAr:
      "تعظيم الاستفادة من قدرات الماكينات والعمالة وساعات التشغيل المتاحة في المصانع وتقليل الطاقة العاطلة.",
    phrases: [
      "الطاقة الإنتاجية",
      "استغلال المصانع",
      "الطاقة العاطلة",
      "كفاءة خطوط الإنتاج",
      "capacity utilization",
      "idle capacity",
      "factory utilization",
    ],
    keywords: ["طاقة", "قدرة", "عاطلة", "ماكينات", "كفاءة", "تشغيل", "capacity", "utilization", "idle"],
    reasonAr: "السياق يرتبط برفع كفاءة المصانع والاستفادة المثلى من خطوط التشغيل المتاحة.",
    reasonEn: "The context relates to maximizing factory line usage and reducing idle capacity.",
  },
  {
    id: "supply-chain-coordination",
    termEn: "Supply Chain Coordination",
    termAr: "تنسيق سلاسل الإمداد",
    definitionEn:
      "Synchronizing raw material suppliers, accessories, manufacturing, quality checks, and logistics to deliver reliably on time.",
    definitionAr:
      "مزامنة مورّدي الخامات والإكسسوارات والتصنيع وفحص الجودة والتسليم لضمان التوريد في الموعد المحدد.",
    phrases: [
      "سلاسل الإمداد",
      "سلسلة التوريد",
      "موردي الخامات",
      "تنسيق التوريد",
      "التسليم في الموعد",
      "supply chain",
      "raw materials coordination",
    ],
    keywords: ["إمداد", "توريد", "خامات", "مورد", "إكسسوارات", "لوجستيات", "تسليم", "supply", "logistics"],
    reasonAr: "النص يذكر الخامات أو الموردين أو التوريد أو تنسيق التسليم بين أطراف متعددة.",
    reasonEn: "Your text references materials, suppliers, logistics, or synchronized delivery.",
  },
  {
    id: "market-driven-manufacturing",
    termEn: "Market-Driven Manufacturing",
    termAr: "التصنيع المدفوع بطلب السوق",
    definitionEn:
      "Aligning product development and production volume directly with live market trends, customer feedback, and validated demand.",
    definitionAr:
      "توجيه تصميم المنتجات وكميات التصنيع وفق احتياجات السوق الفعلية وتفاعل العملاء والطلب المثبت.",
    phrases: [
      "طلب السوق",
      "احتياجات السوق",
      "مدفوع بالسوق",
      "توجهات السوق",
      "market-driven",
      "market demand",
      "customer demand",
    ],
    keywords: ["السوق", "ترند", "مبيعات", "عملاء", "رغبات العملاء", "market", "demand", "trends"],
    reasonAr: "المحتوى يربط قرارات الإنتاج واتجاهات التصنيع بطلب السوق الفعلي وتفاعل العملاء.",
    reasonEn: "The content connects production decisions directly to validated market demand.",
  },
] as const;

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ")
    .trim();
}

export function suggestTermsForContext(
  rawText: string,
  limit = 4,
): TermSuggestion[] {
  const normalized = normalizeText(rawText);
  if (normalized.length < 4) {
    return [];
  }

  const results: TermSuggestion[] = [];

  for (const term of MADAR_BUSINESS_TERMS) {
    let score = 0;
    const matchedSignals: string[] = [];

    for (const phrase of term.phrases) {
      const pNorm = normalizeText(phrase);
      if (pNorm.length > 0 && normalized.includes(pNorm)) {
        score += 5;
        matchedSignals.push(phrase);
      }
    }

    for (const keyword of term.keywords) {
      const kNorm = normalizeText(keyword);
      if (kNorm.length >= 3 && normalized.includes(kNorm)) {
        score += 2;
        if (!matchedSignals.includes(keyword)) {
          matchedSignals.push(keyword);
        }
      }
    }

    // Require meaningful contextual relevance (at least 1 phrase or 2 keyword signals).
    if (score >= 4) {
      results.push({
        term,
        score,
        matchedSignals: matchedSignals.slice(0, 3),
        reasonAr: term.reasonAr,
        reasonEn: term.reasonEn,
      });
    }
  }

  return results.sort((a, b) => b.score - a.score).slice(0, limit);
}

export function filterTermsByQuery(query: string): BusinessTerm[] {
  const q = normalizeText(query);
  if (!q) {
    return [...MADAR_BUSINESS_TERMS];
  }

  return MADAR_BUSINESS_TERMS.filter((term) => {
    const haystack = normalizeText(
      [
        term.termEn,
        term.termAr,
        term.definitionEn,
        term.definitionAr,
        ...term.phrases,
        ...term.keywords,
      ].join(" "),
    );
    return haystack.includes(q);
  });
}
