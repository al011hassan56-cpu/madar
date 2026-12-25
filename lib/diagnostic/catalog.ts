import type { DiagnosticInputType, DiagnosticSegment, LeadStage } from "@prisma/client";

export type DiagnosticOption = {
  value: string;
  labelAr: string;
  labelEn: string;
  tag?: string;
  concernKey?: string;
  docKey?: string;
  urgencyDelta?: number; // -1, 0, +1, +2
  readinessDelta?: number; // -1, 0, +1, +2
};

export type DefaultQuestionSeed = {
  code: string;
  segment: DiagnosticSegment | null;
  orderIndex: number;
  titleAr: string;
  titleEn: string;
  helperAr?: string;
  helperEn?: string;
  inputType: DiagnosticInputType;
  isRequired: boolean;
  options: DiagnosticOption[];
};

export type SegmentMeta = {
  key: DiagnosticSegment;
  labelAr: string;
  labelEn: string;
  shortDescAr: string;
  shortDescEn: string;
  primaryServiceAr: string;
  primaryServiceEn: string;
  primaryHref: string;
  ctaAr: string;
  ctaEn: string;
};

export const SEGMENT_ORDER: readonly DiagnosticSegment[] = [
  "ASPIRING_FOUNDER",
  "EXISTING_BRAND",
  "TRADER",
  "FACTORY",
  "SUPPLIER",
  "COMMERCIAL_PARTICIPANT",
] as const;

export const SEGMENT_META: Record<DiagnosticSegment, SegmentMeta> = {
  ASPIRING_FOUNDER: {
    key: "ASPIRING_FOUNDER",
    labelAr: "مؤسس براند ملابس جديد",
    labelEn: "Aspiring Brand Founder",
    shortDescAr: "تريد إطلاق براندك من الصفر بهوية واضحة وخطوات تصنيع مدروسة.",
    shortDescEn: "Launch a clothing brand from scratch with clear identity and structured production.",
    primaryServiceAr: "MADAR تأسيس البراندات",
    primaryServiceEn: "MADAR Brand Building",
    primaryHref: "/brand-building",
    ctaAr: "اكتشف خدمة تأسيس البراندات",
    ctaEn: "Explore Brand Building",
  },
  EXISTING_BRAND: {
    key: "EXISTING_BRAND",
    labelAr: "براند ملابس قائم",
    labelEn: "Existing Clothing Brand",
    shortDescAr: "لديك براند حالي وتواجه تحديات في التصنيع أو الجودة أو المواعيد أو التوسع.",
    shortDescEn: "Established brand facing production, quality, scheduling, or scaling challenges.",
    primaryServiceAr: "MADAR Production & Trade",
    primaryServiceEn: "MADAR Production & Trade",
    primaryHref: "/request-manufacturing",
    ctaAr: "قدّم طلب تنسيق تصنيع",
    ctaEn: "Submit Production Request",
  },
  TRADER: {
    key: "TRADER",
    labelAr: "تاجر جملة أو تجزئة",
    labelEn: "Wholesale / Retail Trader",
    shortDescAr: "تبحث عن توريد ملابس موثوق وشروط تجارية واضحة وكميات متجددة.",
    shortDescEn: "Seeking reliable apparel supply, clear commercial terms, and steady replenishment.",
    primaryServiceAr: "MADAR Trade",
    primaryServiceEn: "MADAR Trade",
    primaryHref: "/trade",
    ctaAr: "استكشف MADAR Trade",
    ctaEn: "Explore MADAR Trade",
  },
  FACTORY: {
    key: "FACTORY",
    labelAr: "مصنع أو ورشة ملابس",
    labelEn: "Factory or Workshop",
    shortDescAr: "ترغب في استقبال أوردرات تصنيع منظمة واستغلال طاقتك الإنتاجية المتاحة.",
    shortDescEn: "Looking for organized production orders to better utilize available capacity.",
    primaryServiceAr: "شبكة مصانع MADAR",
    primaryServiceEn: "MADAR Production Network",
    primaryHref: "/factories",
    ctaAr: "تعرّف على شبكة المصانع",
    ctaEn: "Explore Factories Network",
  },
  SUPPLIER: {
    key: "SUPPLIER",
    labelAr: "مورد خامات أو خدمات تصنيع",
    labelEn: "Raw Material / Service Supplier",
    shortDescAr: "توفر أقمشة أو إكسسوارات أو خدمات طباعة/تطريز/تشطيب وتبحث عن فرص تجارية.",
    shortDescEn: "Supplying fabrics, trims, printing, embroidery, or finishing services.",
    primaryServiceAr: "شبكة موردي MADAR",
    primaryServiceEn: "MADAR Supplier Network",
    primaryHref: "/request-manufacturing",
    ctaAr: "سجّل عرض التوريد",
    ctaEn: "Register Supply Profile",
  },
  COMMERCIAL_PARTICIPANT: {
    key: "COMMERCIAL_PARTICIPANT",
    labelAr: "مهتم بالمشاركة التجارية في الأوردرات",
    labelEn: "Commercial Participant",
    shortDescAr: "تدرس المشاركة التجارية في أوردرات إنتاج ملابس وتحتاج لفهم التفاصيل والمخاطر أولاً.",
    shortDescEn: "Evaluating commercial participation in production orders and seeking clarity first.",
    primaryServiceAr: "مركز شفافية المشاركة التجارية",
    primaryServiceEn: "Commercial Participation Center",
    primaryHref: "/participation-center",
    ctaAr: "راجع مركز الشفافية والأوردرات",
    ctaEn: "Open Transparency Center",
  },
};

export const LEAD_STAGE_ORDER: readonly LeadStage[] = [
  "NEW",
  "DIAGNOSTIC_STARTED",
  "DIAGNOSTIC_COMPLETED",
  "REPORT_VIEWED",
  "NEEDS_EDUCATION",
  "QUALIFIED",
  "FOLLOW_UP_REQUIRED",
  "SERVICE_REQUESTED",
  "COMMERCIAL_DISCUSSION",
  "CONVERTED",
  "NOT_READY",
  "CLOSED",
] as const;

export const LEAD_STAGE_LABELS: Record<LeadStage, { ar: string; en: string; tone: string }> = {
  NEW: { ar: "جديد", en: "New", tone: "bg-slate-100 text-slate-700" },
  DIAGNOSTIC_STARTED: { ar: "بدأ التشخيص", en: "Diagnostic Started", tone: "bg-sky-50 text-sky-700" },
  DIAGNOSTIC_COMPLETED: { ar: "أكمل التشخيص", en: "Diagnostic Completed", tone: "bg-blue-50 text-blue-700" },
  REPORT_VIEWED: { ar: "شاهد التقرير", en: "Report Viewed", tone: "bg-indigo-50 text-indigo-700" },
  NEEDS_EDUCATION: { ar: "يحتاج محتوى توضيحي", en: "Needs Education", tone: "bg-amber-50 text-amber-800" },
  QUALIFIED: { ar: "مؤهل للمتابعة", en: "Qualified", tone: "bg-lime/30 text-navy" },
  FOLLOW_UP_REQUIRED: { ar: "مطلوب متابعة", en: "Follow-up Required", tone: "bg-orange-50 text-orange-800" },
  SERVICE_REQUESTED: { ar: "طلب خدمة", en: "Service Requested", tone: "bg-emerald-50 text-emerald-800" },
  COMMERCIAL_DISCUSSION: { ar: "مناقشة تجارية", en: "Commercial Discussion", tone: "bg-teal-50 text-teal-800" },
  CONVERTED: { ar: "تم التحويل", en: "Converted", tone: "bg-navy text-lime" },
  NOT_READY: { ar: "غير جاهز حالياً", en: "Not Ready", tone: "bg-zinc-100 text-zinc-600" },
  CLOSED: { ar: "مغلق", en: "Closed", tone: "bg-zinc-200 text-zinc-700" },
};

export const DEFAULT_QUESTIONS: DefaultQuestionSeed[] = [
  // Q1 — Entry Segment Selector (shared)
  {
    code: "Q1_SEGMENT",
    segment: null,
    orderIndex: 1,
    titleAr: "أي وصف يعبّر عن وضعك الحالي بشكل أدق؟",
    titleEn: "Which option best describes your current role or goal?",
    helperAr: "بناءً على اختيارك ستظهر لك 4 أسئلة مخصصة فقط لإعداد تقرير عملي يناسب وضعك.",
    helperEn: "Your choice unlocks 4 tailored questions to produce a practical diagnostic report.",
    inputType: "SINGLE",
    isRequired: true,
    options: SEGMENT_ORDER.map((seg) => ({
      value: seg,
      labelAr: SEGMENT_META[seg].labelAr,
      labelEn: SEGMENT_META[seg].labelEn,
      tag: seg,
    })),
  },

  // SEGMENT 01 — ASPIRING FOUNDER (4 tailored questions)
  {
    code: "AF_Q2_STAGE",
    segment: "ASPIRING_FOUNDER",
    orderIndex: 2,
    titleAr: "في أي مرحلة تقف فكرة براندك حالياً؟",
    titleEn: "Where is your clothing brand concept right now?",
    inputType: "SINGLE",
    isRequired: true,
    options: [
      { value: "idea", labelAr: "مجرد فكرة أولية دون تحديد منتج", labelEn: "Early idea without a defined product", readinessDelta: -1, concernKey: "undefined_concept" },
      { value: "concept", labelAr: "حددّت الفئة والسوق المستهدف بدون هوية", labelEn: "Defined niche/market, no visual identity yet", readinessDelta: 0, concernKey: "branding_gap" },
      { value: "identity", labelAr: "لدي هوية مبدئية وأحتاج عينات وتصنيع", labelEn: "Draft identity ready, need samples & production", readinessDelta: 1, urgencyDelta: 1, concernKey: "production_start" },
      { value: "ready", labelAr: "المنتج والتصور جاهزان وأريد خطة إطلاق سريعة", labelEn: "Product & plan ready for launch", readinessDelta: 2, urgencyDelta: 2 },
    ],
  },
  {
    code: "AF_Q3_NEEDS",
    segment: "ASPIRING_FOUNDER",
    orderIndex: 3,
    titleAr: "ما أبرز العناصر التي تحتاجها الآن؟ (يمكن اختيار أكثر من إجابة)",
    titleEn: "Which elements do you currently need? (Select all that apply)",
    inputType: "MULTI",
    isRequired: true,
    options: [
      { value: "branding", labelAr: "الهوية البصرية والتغليف وقصة البراند", labelEn: "Visual identity, packaging & brand story", docKey: "brand_package_guide" },
      { value: "first_product", labelAr: "اختيار أول منتج ومواصفاته الفنية", labelEn: "Selecting the first product & specs", concernKey: "product_selection", docKey: "first_product_guide" },
      { value: "small_moq", labelAr: "كميات تصنيع أولية صغيرة للاختبار", labelEn: "Small initial MOQ for market testing", concernKey: "high_moq", docKey: "moq_guide" },
      { value: "costing", labelAr: "فهم تكلفة القطعة والتسعير الواقعي", labelEn: "Understanding unit cost & realistic pricing", concernKey: "cost_clarity", docKey: "cost_guide" },
    ],
  },
  {
    code: "AF_Q4_QUANTITY",
    segment: "ASPIRING_FOUNDER",
    orderIndex: 4,
    titleAr: "ما حجم أول دفعة إنتاج تتوقع البدء بها؟",
    titleEn: "What initial production batch size are you considering?",
    inputType: "SINGLE",
    isRequired: true,
    options: [
      { value: "10_50", labelAr: "من 10 إلى 50 قطعة (اختبار السوق)", labelEn: "10–50 units (market test)", readinessDelta: 1 },
      { value: "51_150", labelAr: "من 51 إلى 150 قطعة", labelEn: "51–150 units", readinessDelta: 1, urgencyDelta: 1 },
      { value: "151_500", labelAr: "من 151 إلى 500 قطعة", labelEn: "151–500 units", readinessDelta: 2, urgencyDelta: 1 },
      { value: "unsure", labelAr: "غير متأكد وأحتاج توجيه", labelEn: "Not sure yet — need guidance", readinessDelta: -1, concernKey: "moq_uncertainty" },
    ],
  },
  {
    code: "AF_Q5_READINESS",
    segment: "ASPIRING_FOUNDER",
    orderIndex: 5,
    titleAr: "متى تخطط لاتخاذ أول خطوة عملية لتأسيس البراند؟",
    titleEn: "When do you plan to take your first practical step?",
    inputType: "SINGLE",
    isRequired: true,
    options: [
      { value: "now", labelAr: "خلال هذا الشهر", labelEn: "Within this month", urgencyDelta: 2, readinessDelta: 2 },
      { value: "3months", labelAr: "خلال 1 إلى 3 أشهر", labelEn: "Within 1–3 months", urgencyDelta: 1, readinessDelta: 1 },
      { value: "learning", labelAr: "أجمع معلومات وأتعلم قبل القرار", labelEn: "Exploring & learning before deciding", urgencyDelta: -1, readinessDelta: -1 },
    ],
  },

  // SEGMENT 02 — EXISTING BRAND (4 tailored questions)
  {
    code: "EB_Q2_MODEL",
    segment: "EXISTING_BRAND",
    orderIndex: 2,
    titleAr: "كيف تدير عملية التصنيع حالياً؟",
    titleEn: "How do you currently manage apparel production?",
    inputType: "SINGLE",
    isRequired: true,
    options: [
      { value: "single_workshop", labelAr: "ورشة أو مصنع واحد دون بدائل", labelEn: "Single workshop/factory without backups", concernKey: "supplier_dependency" },
      { value: "multiple", labelAr: "عدة مصانع لكن التنسيق صعب", labelEn: "Multiple factories, hard coordination", concernKey: "coordination_gap" },
      { value: "wholesale_buy", labelAr: "شراء جاهز ونفكر بالتحول للتصنيع الخاص", labelEn: "Buying ready stock, shifting to custom runs", concernKey: "production_shift" },
      { value: "inhouse", labelAr: "إنتاج داخلي مع حاجة لطاقة إضافية", labelEn: "In-house needing overflow capacity", urgencyDelta: 1 },
    ],
  },
  {
    code: "EB_Q3_PAINS",
    segment: "EXISTING_BRAND",
    orderIndex: 3,
    titleAr: "ما أكبر التحديات التي تواجهك في التشغيل؟ (متعدد)",
    titleEn: "What are your main operational challenges? (Multi-select)",
    inputType: "MULTI",
    isRequired: true,
    options: [
      { value: "delays", labelAr: "تأخير مواعيد التسليم", labelEn: "Production delivery delays", concernKey: "production_delays", urgencyDelta: 1 },
      { value: "quality", labelAr: "تذبذب الجودة والتشطيب", labelEn: "Inconsistent quality & finishing", concernKey: "quality_control", urgencyDelta: 1 },
      { value: "costs", labelAr: "ارتفاع تكلفة الوحدة أو عدم وضوحها", labelEn: "Rising or unclear unit costs", concernKey: "cost_pressure" },
      { value: "tracking", labelAr: "غياب متابعة واضحة لمراحل الإنتاج", labelEn: "Lack of real-time stage tracking", concernKey: "visibility_gap" },
      { value: "inventory", labelAr: "نفاد المخزون أو سوء تخطيط الكميات", labelEn: "Stockouts or inventory planning issues", concernKey: "inventory_planning" },
    ],
  },
  {
    code: "EB_Q4_VOLUME",
    segment: "EXISTING_BRAND",
    orderIndex: 4,
    titleAr: "ما متوسط الكمية التي تصنّعها لكل موديل أو دفعة؟",
    titleEn: "What is your typical production volume per style or batch?",
    inputType: "SINGLE",
    isRequired: true,
    options: [
      { value: "under_100", labelAr: "أقل من 100 قطعة", labelEn: "Under 100 units", readinessDelta: 0 },
      { value: "100_300", labelAr: "100 إلى 300 قطعة", labelEn: "100–300 units", readinessDelta: 1 },
      { value: "301_1000", labelAr: "301 إلى 1,000 قطعة", labelEn: "301–1,000 units", readinessDelta: 2, urgencyDelta: 1 },
      { value: "over_1000", labelAr: "أكثر من 1,000 قطعة", labelEn: "Over 1,000 units", readinessDelta: 2, urgencyDelta: 2 },
    ],
  },
  {
    code: "EB_Q5_PRIORITY",
    segment: "EXISTING_BRAND",
    orderIndex: 5,
    titleAr: "ما الأولوية الأولى لديك الآن؟",
    titleEn: "What is your top priority right now?",
    inputType: "SINGLE",
    isRequired: true,
    options: [
      { value: "new_run", labelAr: "تنفيذ أوردر تصنيع جديد فوراً", labelEn: "Start a new production order soon", urgencyDelta: 2, readinessDelta: 2 },
      { value: "cost_quote", labelAr: "مقارنة تكلفة وعرض سعر لموديل حالي", labelEn: "Compare costing/quote for an existing style", urgencyDelta: 1, readinessDelta: 1 },
      { value: "qc_system", labelAr: "تحسين الجودة والمتابعة للموسم القادم", labelEn: "Improve QC & tracking for next season", readinessDelta: 1 },
      { value: "exploring", labelAr: "التعرف على مدار للمستقبل", labelEn: "Exploring MADAR for future needs", urgencyDelta: -1, readinessDelta: -1 },
    ],
  },

  // SEGMENT 03 — TRADER (4 tailored questions)
  {
    code: "TR_Q2_TYPE",
    segment: "TRADER",
    orderIndex: 2,
    titleAr: "ما طبيعة نشاطك التجاري؟",
    titleEn: "What is your primary trading model?",
    inputType: "SINGLE",
    isRequired: true,
    options: [
      { value: "wholesale", labelAr: "تاجر جملة / موزع", labelEn: "Wholesaler / Distributor", readinessDelta: 1 },
      { value: "retail", labelAr: "متاجر تجزئة / فروع", labelEn: "Retail stores / Chains", readinessDelta: 1 },
      { value: "ecommerce", labelAr: "تجارة إلكترونية / متجر أونلاين", labelEn: "E-commerce / Online store", readinessDelta: 1 },
      { value: "exporter", labelAr: "تصدير / شراء كميات كبيرة", labelEn: "Export / Bulk sourcing", readinessDelta: 2, urgencyDelta: 1 },
    ],
  },
  {
    code: "TR_Q3_CHALLENGES",
    segment: "TRADER",
    orderIndex: 3,
    titleAr: "ما أبرز صعوبات التوريد التي تواجهك؟ (متعدد)",
    titleEn: "What are your main sourcing challenges? (Multi-select)",
    inputType: "MULTI",
    isRequired: true,
    options: [
      { value: "reliability", labelAr: "عدم التزام الموردين بالمواعيد", labelEn: "Unreliable supplier lead times", concernKey: "supplier_reliability" },
      { value: "pricing", labelAr: "عدم تنافسية أسعار الجملة", labelEn: "Uncompetitive wholesale pricing", concernKey: "price_pressure" },
      { value: "quality", labelAr: "اختلاف الجودة عن العينات", labelEn: "Quality mismatch vs samples", concernKey: "quality_mismatch" },
      { value: "replenish", labelAr: "صعوبة إعادة التوريد لنفس الموديل", labelEn: "Hard to replenish winning styles", concernKey: "replenishment_gap" },
    ],
  },
  {
    code: "TR_Q4_QUANTITY",
    segment: "TRADER",
    orderIndex: 4,
    titleAr: "ما حجم طلبات الشراء المعتادة لديك؟",
    titleEn: "What is your typical purchasing quantity?",
    inputType: "SINGLE",
    isRequired: true,
    options: [
      { value: "under_100", labelAr: "أقل من 100 قطعة للموديل", labelEn: "Under 100 units per style" },
      { value: "100_500", labelAr: "100 إلى 500 قطعة", labelEn: "100–500 units", readinessDelta: 1 },
      { value: "501_2000", labelAr: "501 إلى 2,000 قطعة", labelEn: "501–2,000 units", readinessDelta: 2, urgencyDelta: 1 },
      { value: "over_2000", labelAr: "أكثر من 2,000 قطعة", labelEn: "Over 2,000 units", readinessDelta: 2, urgencyDelta: 2 },
    ],
  },
  {
    code: "TR_Q5_NEXT",
    segment: "TRADER",
    orderIndex: 5,
    titleAr: "هل لديك طلب توريد محدد تبحث له عن عرض سعر؟",
    titleEn: "Do you have a specific sourcing request ready to quote?",
    inputType: "SINGLE",
    isRequired: true,
    options: [
      { value: "yes_now", labelAr: "نعم، جاهز لتقديم المواصفات الآن", labelEn: "Yes, ready to share specs now", urgencyDelta: 2, readinessDelta: 2 },
      { value: "browse", labelAr: "أفضل مراجعة الأوردرات والفرص المتاحة أولاً", labelEn: "Prefer reviewing available orders first", readinessDelta: 1 },
      { value: "exploring", labelAr: "أقارن الخيارات فقط في الوقت الحالي", labelEn: "Just comparing options for now", urgencyDelta: -1 },
    ],
  },

  // SEGMENT 04 — FACTORY (4 tailored questions)
  {
    code: "FA_Q2_SPECIALTY",
    segment: "FACTORY",
    orderIndex: 2,
    titleAr: "ما التخصص الرئيسي لمصنعك أو ورشتك؟ (متعدد)",
    titleEn: "What are your factory's main product specialties?",
    inputType: "MULTI",
    isRequired: true,
    options: [
      { value: "knitwear", labelAr: "تريكو وقطنيات (تيشيرت / هودي / سويت شيرت)", labelEn: "Knitwear (t-shirts, hoodies, fleece)" },
      { value: "woven", labelAr: "منسوجات (قمصان / بناطيل / جاكيت)", labelEn: "Woven (shirts, pants, jackets)" },
      { value: "abayas_modest", labelAr: "عبايات / ملابس محجبات / فساتين", labelEn: "Abayas, modest wear & dresses" },
      { value: "outerwear", labelAr: "كابات / معاطف / ملابس شتوية", labelEn: "Outerwear, capes & winterwear" },
    ],
  },
  {
    code: "FA_Q3_CAPACITY",
    segment: "FACTORY",
    orderIndex: 3,
    titleAr: "ما وضع الطاقة الإنتاجية المتاحة لديك حالياً؟",
    titleEn: "What is your current available production capacity?",
    inputType: "SINGLE",
    isRequired: true,
    options: [
      { value: "high_open", labelAr: "لدي خطوط متاحة وتحتاج أوردرات الآن", labelEn: "Open lines available immediately", urgencyDelta: 2, readinessDelta: 2 },
      { value: "partial", labelAr: "متاح طاقة جزئية (20–50%)", labelEn: "Partial capacity available (20–50%)", urgencyDelta: 1, readinessDelta: 1 },
      { value: "upcoming", labelAr: "مشغول حالياً وتُفتح طاقة قريباً", labelEn: "Busy now, opening capacity soon", readinessDelta: 1 },
      { value: "planning", labelAr: "أخطط للتوسع وإضافة خطوط جديدة", labelEn: "Planning expansion/new lines", concernKey: "capacity_planning" },
    ],
  },
  {
    code: "FA_Q4_MOQ",
    segment: "FACTORY",
    orderIndex: 4,
    titleAr: "ما الحد الأدنى للأوردر (MOQ) الذي يمكنك تنفيذه؟",
    titleEn: "What is your minimum order quantity (MOQ)?",
    inputType: "SINGLE",
    isRequired: true,
    options: [
      { value: "small", labelAr: "مرن (من 10 إلى 100 قطعة)", labelEn: "Flexible (10–100 units)", readinessDelta: 2 },
      { value: "medium", labelAr: "متوسط (101 إلى 500 قطعة)", labelEn: "Medium (101–500 units)", readinessDelta: 1 },
      { value: "large", labelAr: "كبير (أكثر من 500 قطعة)", labelEn: "Large (500+ units)", readinessDelta: 1 },
    ],
  },
  {
    code: "FA_Q5_QC",
    segment: "FACTORY",
    orderIndex: 5,
    titleAr: "هل لديك نظام فحص جودة وتقارير تقدم مرحلية؟",
    titleEn: "Do you maintain internal QC checks and stage reporting?",
    inputType: "SINGLE",
    isRequired: true,
    options: [
      { value: "full", labelAr: "نعم، فريق QC ومستعدون للتقارير الرقمية", labelEn: "Yes, dedicated QC & digital reporting ready", readinessDelta: 2 },
      { value: "basic", labelAr: "فحص يدوي بسيط ونحتاج تنظيم التقارير", labelEn: "Basic manual check; need structured reporting", concernKey: "qc_documentation", readinessDelta: 1 },
      { value: "none", labelAr: "نعتمد على خبرة الفنيين فقط حالياً", labelEn: "Informal technician checks only", concernKey: "qc_gap" },
    ],
  },

  // SEGMENT 05 — SUPPLIER (4 tailored questions)
  {
    code: "SU_Q2_CATEGORY",
    segment: "SUPPLIER",
    orderIndex: 2,
    titleAr: "ما فئة الخامات أو الخدمات التي تقدمها؟ (متعدد)",
    titleEn: "Which material or service categories do you supply?",
    inputType: "MULTI",
    isRequired: true,
    options: [
      { value: "fabrics", labelAr: "أقمشة وخيوط", labelEn: "Fabrics & yarns" },
      { value: "trims", labelAr: "إكسسوارات ومستلزمات (سوست / أزرار / تيكت)", labelEn: "Trims & accessories" },
      { value: "print_emb", labelAr: "طباعة وتطريز", labelEn: "Printing & embroidery" },
      { value: "packaging", labelAr: "تغليف وتعبئة وكراتين", labelEn: "Packaging & labeling" },
    ],
  },
  {
    code: "SU_Q3_STOCK",
    segment: "SUPPLIER",
    orderIndex: 3,
    titleAr: "ما مدى جاهزية المخزون أو الطاقة التشغيلية لديك؟",
    titleEn: "What is your inventory or capacity availability?",
    inputType: "SINGLE",
    isRequired: true,
    options: [
      { value: "ready_stock", labelAr: "مخزون حاضر للتسليم الفوري", labelEn: "Ready stock for immediate delivery", urgencyDelta: 2, readinessDelta: 2 },
      { value: "on_order", labelAr: "توريد حسب الطلب خلال مدة محددة", labelEn: "Made/sourced to order with defined lead time", readinessDelta: 1 },
      { value: "seasonal", labelAr: "متاح موسمياً حسب التوافر", labelEn: "Seasonal availability", concernKey: "availability_fluctuation" },
    ],
  },
  {
    code: "SU_Q4_COVERAGE",
    segment: "SUPPLIER",
    orderIndex: 4,
    titleAr: "ما نطاق التغطية الجغرافية والتسليم؟",
    titleEn: "What is your geographic delivery coverage?",
    inputType: "SINGLE",
    isRequired: true,
    options: [
      { value: "cairo_giza", labelAr: "القاهرة الكبرى والجيزة وشبرا", labelEn: "Greater Cairo, Giza & Shubra" },
      { value: "delta_alex", labelAr: "المحلة والدلتا والإسكندرية", labelEn: "Mahalla, Delta & Alexandria" },
      { value: "nationwide", labelAr: "جميع محافظات مصر", labelEn: "All Egypt governorates", readinessDelta: 1 },
    ],
  },
  {
    code: "SU_Q5_TERMS",
    segment: "SUPPLIER",
    orderIndex: 5,
    titleAr: "هل لديك هيكل تسعير واضح وحد أدنى للطلب؟",
    titleEn: "Do you have clear pricing tiers and minimum quantities?",
    inputType: "SINGLE",
    isRequired: true,
    options: [
      { value: "clear_list", labelAr: "نعم، قائمة أسعار وشروط واضحة", labelEn: "Yes, structured price list & terms", readinessDelta: 2, urgencyDelta: 1 },
      { value: "quote_based", labelAr: "التسعير حسب كل طلب ومواصفاته", labelEn: "Quoted per order specification", readinessDelta: 1 },
      { value: "needs_struct", labelAr: "نحتاج تنظيم عرضنا التجاري", labelEn: "Need help structuring our offer", concernKey: "pricing_structure" },
    ],
  },

  // SEGMENT 06 — COMMERCIAL PARTICIPANT (SPECIAL JOURNEY — 4 tailored questions after Q1)
  {
    code: "CP_Q2_EXPERIENCE",
    segment: "COMMERCIAL_PARTICIPANT",
    orderIndex: 2,
    titleAr: "هل سبق لك المشاركة التجارية في أوردرات إنتاج ملابس؟",
    titleEn: "Have you previously participated in commercial production orders?",
    helperAr: "عايز تشارك في أوردرات إنتاج ملابس، لكن عندك تحفظات؟ جاوب على الأسئلة لتعرف ما تحتاج مراجعته قبل أي قرار.",
    helperEn: "Answer honestly so we surface the exact disclosures and explanations you should review first.",
    inputType: "SINGLE",
    isRequired: true,
    options: [
      { value: "never", labelAr: "لا، هذه أول مرة أدرس الفكرة", labelEn: "No, this is my first time evaluating it", readinessDelta: -1, concernKey: "first_time" },
      { value: "once_twice", labelAr: "نعم، تجربة واحدة أو اثنتين محدودة", labelEn: "Yes, limited experience (1–2 orders)", readinessDelta: 1 },
      { value: "experienced", labelAr: "نعم، شاركت في عدة أوردرات تجارية", labelEn: "Yes, experienced across multiple orders", readinessDelta: 2 },
    ],
  },
  {
    code: "CP_Q3_CONCERNS",
    segment: "COMMERCIAL_PARTICIPANT",
    orderIndex: 3,
    titleAr: "ما أكثر المخاوف أو التحفظات التي تشغلك؟ (اختر كل ما ينطبق)",
    titleEn: "What concerns you most? (Select all that apply)",
    inputType: "MULTI",
    isRequired: true,
    options: [
      { value: "capital_exposure", labelAr: "مخاطر رأس المال والتعرض للخسارة", labelEn: "Capital exposure & potential loss", concernKey: "capital_exposure", docKey: "risk_disclosure" },
      { value: "order_authenticity", labelAr: "حقيقة الأوردر وجدية الطلب التجاري", labelEn: "Order authenticity & verified demand", concernKey: "order_authenticity", docKey: "order_details" },
      { value: "production_delays", labelAr: "تأخير التصنيع أو عدم الالتزام بالتسليم", labelEn: "Production delays or missed delivery", concernKey: "production_delays", docKey: "timeline" },
      { value: "profit_calc", labelAr: "عدم وضوح آلية احتساب العائد أو الربح إن وجد", labelEn: "Unclear profit/return calculation", concernKey: "profit_calc", docKey: "cost_breakdown" },
      { value: "financial_transparency", labelAr: "غياب الشفافية المالية وتفاصيل التكاليف", labelEn: "Lack of financial transparency", concernKey: "financial_transparency", docKey: "cost_breakdown" },
      { value: "production_tracking", labelAr: "ضعف متابعة مراحل الإنتاج الفعلية", labelEn: "Lack of production tracking visibility", concernKey: "production_tracking", docKey: "production_specs" },
      { value: "contract_resp", labelAr: "المسؤوليات والالتزامات التعاقدية", labelEn: "Contractual responsibilities", concernKey: "contract_resp", docKey: "commercial_agreement" },
      { value: "exit_settlement", labelAr: "شروط التسوية المالية أو الخروج في حال التعثر", labelEn: "Settlement or exit conditions", concernKey: "exit_settlement", docKey: "settlement_mechanism" },
    ],
  },
  {
    code: "CP_Q4_DOCUMENTS",
    segment: "COMMERCIAL_PARTICIPANT",
    orderIndex: 4,
    titleAr: "ما المعلومات والمستندات التي ترغب في مراجعتها قبل التفكير في أي مشاركة؟",
    titleEn: "Which information would you like to review before considering participation?",
    inputType: "MULTI",
    isRequired: true,
    options: [
      { value: "order_details", labelAr: "تفاصيل الأوردر الكاملة", labelEn: "Complete order details", docKey: "order_details" },
      { value: "production_specs", labelAr: "المواصفات الفنية والتصنيعية", labelEn: "Production specifications", docKey: "production_specs" },
      { value: "cost_breakdown", labelAr: "تفصيل التكاليف والأسعار والمصروفات", labelEn: "Itemized cost breakdown", docKey: "cost_breakdown" },
      { value: "timeline", labelAr: "الجدول الزمني المتوقع ومراحل التنفيذ", labelEn: "Expected timeline & milestones", docKey: "timeline" },
      { value: "commercial_agreement", labelAr: "الاتفاقية التجارية والحقوق والالتزامات", labelEn: "Commercial agreement & obligations", docKey: "commercial_agreement" },
      { value: "risk_disclosure", labelAr: "إفصاح المخاطر والسيناريوهات السلبية المحتملة", labelEn: "Risk disclosures & downside scenarios", docKey: "risk_disclosure" },
      { value: "settlement_mechanism", labelAr: "آلية التسوية المالية بعد التسليم", labelEn: "Financial settlement mechanism", docKey: "settlement_mechanism" },
    ],
  },
  {
    code: "CP_Q5_VISIBILITY_AND_READY",
    segment: "COMMERCIAL_PARTICIPANT",
    orderIndex: 5,
    titleAr: "ما مدى أهمية متابعة مراحل الإنتاج واستعدادك لمراجعة فرصة فعلية وشروطها؟",
    titleEn: "How important is stage visibility & are you ready to review a live order?",
    inputType: "SINGLE",
    isRequired: true,
    options: [
      { value: "critical_ready", labelAr: "المتابعة أساسية جداً، وأرغب في مراجعة أوردر فعلي وشروطه", labelEn: "Visibility is critical & I'm ready to review a real order", readinessDelta: 2, urgencyDelta: 2 },
      { value: "critical_learn", labelAr: "المتابعة أساسية، لكني أفضل قراءة الشرح والمخاطر أولاً", labelEn: "Visibility is critical, prefer educational review first", readinessDelta: 0, concernKey: "needs_education" },
      { value: "important_later", labelAr: "مهمة، وأحتاج وقتاً أطول قبل اتخاذ أي خطوة", labelEn: "Important, need more time before taking action", readinessDelta: -1, urgencyDelta: -1 },
    ],
  },
];

export type EducationSeed = {
  slug: string;
  segment: DiagnosticSegment;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  bodyAr: string;
  bodyEn: string;
  tags: string[];
  sortOrder: number;
};

export const DEFAULT_EDUCATION: EducationSeed[] = [
  {
    slug: "how-to-start-clothing-brand",
    segment: "ASPIRING_FOUNDER",
    titleAr: "كيف تؤسس براند ملابس بخطوات عملية واضحة؟",
    titleEn: "How to start a clothing brand with structured steps",
    summaryAr: "إطار مبسّط يرتب الفكرة والهوية والمنتج الأول قبل ضخ تكاليف تصنيع كبيرة.",
    summaryEn: "A practical framework organizing concept, identity, and first product before heavy spend.",
    bodyAr: "ابدأ بتحديد الفئة المستهدفة والمشكلة التي يحلها منتجك، ثم صمّم هوية متكاملة تشمل الاسم والألوان والتغليف. اختبر السوق بدفعة أولى صغيرة ومدروسة قبل التوسع في الكميات.",
    bodyEn: "Start by defining your target customer and product focus, build a cohesive identity including packaging, and validate demand with a measured initial batch before scaling.",
    tags: ["branding_gap", "undefined_concept"],
    sortOrder: 1,
  },
  {
    slug: "understanding-moq-and-unit-cost",
    segment: "ASPIRING_FOUNDER",
    titleAr: "فهم الحد الأدنى للتصنيع (MOQ) وتكلفة القطعة",
    titleEn: "Understanding MOQ and true unit production cost",
    summaryAr: "كيف تؤثر الكمية والخامة والتشطيب والتغليف على تكلفة الوحدة النهائية.",
    summaryEn: "How quantity, fabric, finishing, and packaging affect final unit cost.",
    bodyAr: "تكلفة القطعة لا تقتصر على سعر القماش والخياطة، بل تشمل الهالك والطباعة والتطريز والإكسسوارات والتغليف والنقل ومراقبة الجودة. وضوح هذه البنود يمنع المفاجآت عند التسعير.",
    bodyEn: "Unit cost extends beyond fabric and sewing to include cutting waste, trims, printing/embroidery, packaging, logistics, and QC. Itemizing every line prevents pricing surprises.",
    tags: ["high_moq", "cost_clarity", "moq_uncertainty"],
    sortOrder: 2,
  },
  {
    slug: "managing-production-and-qc",
    segment: "EXISTING_BRAND",
    titleAr: "كيف تدير التصنيع وتقلل التأخير وتذبذب الجودة؟",
    titleEn: "Managing production to cut delays and quality variance",
    summaryAr: "أهمية اعتماد العينة، جدول المراحل الواضح، والفحص المرحلي قبل التسليم.",
    summaryEn: "Why sample sign-off, stage milestones, and in-line QC protect delivery.",
    bodyAr: "توثيق المواصفات الفنية (Tech Pack) واعتماد العينة قبل القص وتقسيم التشغيل إلى مراحل مسجلة (استلام خامة، قص، تشغيل، فحص جودة، تعبئة) يقلل النزاعات ويكشف أي تأخير مبكراً.",
    bodyEn: "Locked tech packs, signed pre-production samples, and stage-by-stage checkpoints reveal delays or defects early before packing and delivery.",
    tags: ["production_delays", "quality_control", "visibility_gap"],
    sortOrder: 1,
  },
  {
    slug: "evaluating-wholesale-suppliers",
    segment: "TRADER",
    titleAr: "كيف تقيّم الموردين وتقارن عروض الجملة بموضوعية؟",
    titleEn: "Evaluating suppliers and comparing wholesale offers",
    summaryAr: "معايير مقارنة لا تقتصر على السعر فقط: الجودة، الالتزام، وإعادة التوريد.",
    summaryEn: "Comparing beyond unit price: consistency, lead times, and replenishment.",
    bodyAr: "قارن بين العروض عبر جودة الخامة الفعلية مقارنة بالعينة، قدرة المورد على إعادة نفس الموديل (Replenishment)، وضوح شروط الفحص والاستلام، والمدة الواقعية للتوريد.",
    bodyEn: "Evaluate offers on sample-to-bulk consistency, replenishment capability, inspection terms, and realistic delivery timelines—not just lowest quoted price.",
    tags: ["supplier_reliability", "quality_mismatch", "replenishment_gap"],
    sortOrder: 1,
  },
  {
    slug: "preparing-factory-capability-profile",
    segment: "FACTORY",
    titleAr: "كيف تجهز ملف قدرات مصنعك لاستقبال أوردرات منظمة؟",
    titleEn: "Preparing a factory capability profile for buyers",
    summaryAr: "البيانات التي يحتاجها أصحاب البراندات والتجار قبل إسناد أمر تشغيل.",
    summaryEn: "The key information buyers check before assigning production orders.",
    bodyAr: "توضيح التخصص الدقيق، عدد الخطوط والماكينات، الحد الأدنى والأقصى للأوردر، الطاقة المتاحة، وإجراءات فحص الجودة يزيد سرعة التوافق مع أوردرات مناسبة لقدراتك.",
    bodyEn: "Clearly documenting specialties, line counts, MOQ range, open capacity, and QC routines speeds up matching with compatible production orders.",
    tags: ["qc_documentation", "qc_gap", "capacity_planning"],
    sortOrder: 1,
  },
  {
    slug: "understanding-supplier-offer-structure",
    segment: "SUPPLIER",
    titleAr: "تنظيم عروض الخامات والخدمات لتسريع قرارات الشراء",
    titleEn: "Structuring material and service offers clearly",
    summaryAr: "ما الذي يجعل عرض التوريد واضحاً وقابلاً للمقارنة الفورية.",
    summaryEn: "What makes supplier quotes clear and fast to approve.",
    bodyAr: "تضمين المواصفة الفنية، الوزن (GSM)، الألوان المتاحة، الحد الأدنى، مدة التسليم، ونطاق التغطية الجغرافية يقلل جولات التفاوض ويحسن فرص الاعتماد.",
    bodyEn: "Listing specs, GSM, available colors, MOQs, lead times, and delivery coverage shortens procurement cycles and reduces friction.",
    tags: ["pricing_structure", "availability_fluctuation"],
    sortOrder: 1,
  },
  {
    slug: "understanding-commercial-participation",
    segment: "COMMERCIAL_PARTICIPANT",
    titleAr: "ما هي المشاركة التجارية في أوردرات الإنتاج وكيف تختلف عن الوعود المضمونة؟",
    titleEn: "Understanding commercial participation vs. guaranteed returns",
    summaryAr: "شرح واقعي لهيكل المشاركة التجارية والمسؤوليات ولماذا لا توجد أرباح مضمونة.",
    summaryEn: "An honest overview of commercial order participation and why returns are never guaranteed.",
    bodyAr: "المشاركة التجارية في أوردر إنتاج ملابس تعني المساهمة في تنفيذ طلب تجاري محدد بمواصفات وتكلفة واتفاقية مكتوبة. هي عملية تجارية وصناعية حقيقية تحمل مخاطر تشغيلية وسوقية مثل التأخير أو تغير التكاليف أو تعثر السداد، ولا يُقدَّم لها أي عائد مضمون أو وصف «خالٍ من المخاطر».",
    bodyEn: "Commercial participation supports executing a specific production order under written terms. It is a real commercial activity carrying operational and market risks—never guaranteed or risk-free.",
    tags: ["first_time", "capital_exposure", "profit_calc", "needs_education"],
    sortOrder: 1,
  },
  {
    slug: "production-order-economics",
    segment: "COMMERCIAL_PARTICIPANT",
    titleAr: "كيف تُحسب تكاليف الأوردر والفرق بين الأرقام التقديرية والمؤكدة؟",
    titleEn: "Production order economics: estimated vs. confirmed figures",
    summaryAr: "قراءة بنود الخامة والتشغيل والتغليف والتمييز الواضح بين التقدير والفعل.",
    summaryEn: "Reading fabric, manufacturing, and packaging line items honestly.",
    bodyAr: "قبل أي قرار، يجب الفصل بين: (1) التكاليف التقديرية المحسوبة عند التخطيط، (2) التكاليف المؤكدة بعد التعاقد والفواتير، و(3) المبيعات/الإيرادات المحصلة فعلياً. أي هامش يُعرض قبل اكتمال البيع والتحصيل هو رقم تقديري قابل للتغير.",
    bodyEn: "Always separate estimated planning figures, invoiced/confirmed actual costs, and actually collected revenues. Any pre-settlement margin is strictly an estimate.",
    tags: ["profit_calc", "financial_transparency", "cost_breakdown"],
    sortOrder: 2,
  },
  {
    slug: "operational-risks-and-contract-clarity",
    segment: "COMMERCIAL_PARTICIPANT",
    titleAr: "المخاطر التشغيلية والمسؤوليات التعاقدية قبل اتخاذ القرار",
    titleEn: "Operational risks & contractual clarity before committing",
    summaryAr: "أهم الأسئلة القانونية والتعاقدية حول التأخير أو عدم اكتمال الأوردر أو التسوية.",
    summaryEn: "Key contractual checks around delays, incomplete orders, and settlement.",
    bodyAr: "تحقق دائماً من هوية الطرف المنفّذ، آلية التعامل مع التأخير، حالات القوة القاهرة، شروط عدم اكتمال الأوردر، وآلية التسوية المالية وتسوية النزاعات. يُنصح بالمراجعة القانونية المستقلة قبل توقيع أي اتفاقية مشاركة تجارية.",
    bodyEn: "Review executing-party obligations, delay remedies, incomplete-order handling, settlement mechanics, and dispute processes. Independent legal review is recommended before signing any commercial agreement.",
    tags: ["contract_resp", "exit_settlement", "order_authenticity", "production_delays", "capital_exposure"],
    sortOrder: 3,
  },
  {
    slug: "how-madar-production-monitoring-works",
    segment: "COMMERCIAL_PARTICIPANT",
    titleAr: "كيف تعمل متابعة مراحل الإنتاج داخل غرفة قيادة الأوردر؟",
    titleEn: "How production-stage visibility works in the Control Room",
    summaryAr: "التعرف على المراحل الفعلية المسجلة وتقارير الفحص ومستندات التسليم.",
    summaryEn: "Understanding logged stages, QC reports, and delivery documentation.",
    bodyAr: "داخل منصة مدار يتم تسجيل مراحل التنفيذ الفعلية (استلام خامات، قص، تشغيل، فحص جودة، تعبئة، تسليم) وفق صلاحيات الوصول المسموحة، مع توثيق التحديثات والملاحظات والموافقات في سجل تاريخي واضح.",
    bodyEn: "MADAR logs execution stages (materials, cutting, production, QC, packing, delivery) according to access permissions, keeping notes, photos, and approvals in a traceable timeline.",
    tags: ["production_tracking", "order_authenticity"],
    sortOrder: 4,
  },
];

export const TRANSPARENCY_SECTIONS: Array<{
  num: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
}> = [
  {
    num: "01",
    titleAr: "كيف تعمل المشاركة التجارية في مدار؟",
    titleEn: "How MADAR commercial participation works",
    bodyAr: "تتيح المنصة استعراض فرص المشاركة التجارية المرتبطة بأوردرات إنتاج ملابس محددة. تتم مراجعة كل طلب يدوياً من الإدارة، ولا يُعد إرسال طلب المشاركة موافقة نهائية أو عقداً نافذاً إلا بعد استيفاء التعاقد والمراجعة القانونية والمالية.",
    bodyEn: "MADAR presents participation opportunities tied to specific apparel orders. Every request undergoes manual review and is not binding until formal contracts and legal/financial checks are completed.",
  },
  {
    num: "02",
    titleAr: "كيف يتم اختيار الأوردرات وإدارتها؟",
    titleEn: "How production orders are selected and managed",
    bodyAr: "يُراجع كل أوردر من حيث وضوح المواصفات الفنية والكميات والجدول الزمني وقدرة المصنع. وتُميّز البيانات المؤكدة عن البيانات التقديرية بوضوح داخل ملف الأوردر.",
    bodyEn: "Orders are reviewed for clear technical specs, quantities, timelines, and factory capability, separating confirmed data from planning estimates.",
  },
  {
    num: "03",
    titleAr: "من يقوم بتنفيذ الإنتاج؟",
    titleEn: "Who executes the production",
    bodyAr: "تُنفّذ الأوردرات عبر مصانع وورش مسجلة في شبكة التصنيع، ويُسند لكل أوردر طرف تنفيذي ومسؤول متابعة ضمن صلاحيات محددة داخل المنصة.",
    bodyEn: "Registered factories and workshops execute manufacturing under defined assignments and oversight logged in the platform.",
  },
  {
    num: "04",
    titleAr: "كيف تُوزّع المسؤوليات التجارية؟",
    titleEn: "How commercial responsibilities are allocated",
    bodyAr: "تُحدد التزامات كل طرف (المصنع، العميل، مدار، المشارك التجاري) كتابياً ضمن اتفاقية كل أوردر على حدة قبل أي تنفيذ أو تحويل مالي.",
    bodyEn: "Responsibilities for the factory, buyer, MADAR, and participant are documented in each order's written commercial agreement before execution or fund transfers.",
  },
  {
    num: "05",
    titleAr: "كيف تُحدد مبالغ المشاركة؟",
    titleEn: "How participation amounts are determined",
    bodyAr: "يُحسب إجمالي طلب المشاركة على السيرفر فقط كحاصل ضرب عدد القطع المطلوبة في سعر الوحدة المعلن للأوردر بعملة الجنيه المصري (EGP) بدقة Decimal(18,2).",
    bodyEn: "Requested participation totals are computed server-side only as requested units multiplied by the stated unit price in EGP using exact Decimal(18,2) math.",
  },
  {
    num: "06",
    titleAr: "كيف تُحسب تكاليف الأوردر؟",
    titleEn: "How order costs are calculated",
    bodyAr: "تفصل المنصة بين تكلفة التصنيع، المصروفات المسجلة، سعر البيع، والمبالغ المحصلة فعلياً. تُصنّف الأرقام التقديرية بوضوح حتى يتم توثيق الفواتير الفعلية.",
    bodyEn: "MADAR separates manufacturing costs, logged expenses, selling prices, and collected cash, tagging planning figures as estimates until invoiced.",
  },
  {
    num: "07",
    titleAr: "كيف تُحسب الإيرادات والأرباح عند تحققها؟",
    titleEn: "How revenues and profits are calculated, where applicable",
    bodyAr: "لا يُحتسب أي ربح كربح فعلي إلا بعد اكتمال التسليم والتحصيل المالي وتسوية كافة المصروفات الفعلية. لا توجد أي عوائد مضمونة أو ثابتة.",
    bodyEn: "No profit is treated as realized until delivery, collection, and expense settlement are completed. Returns are never guaranteed or fixed.",
  },
  {
    num: "08",
    titleAr: "كيف تُدار الخسائر المحتملة؟",
    titleEn: "How potential losses are handled",
    bodyAr: "تخضع أي خسائر ناتجة عن فروق تكلفة أو تعثر بيع أو تأخير أو رفض جودة لشروط الاتفاقية الموقعة لكل أوردر وتُفصح بوضوح قبل التعاقد.",
    bodyEn: "Any losses from cost overruns, market shortfalls, delays, or quality rejections are governed by each order's signed agreement and disclosed upfront.",
  },
  {
    num: "09",
    titleAr: "كيف تتم متابعة تقدم الإنتاج؟",
    titleEn: "How production progress is monitored",
    bodyAr: "يتيح نظام متابعة الإنتاج وغرفة قيادة الأوردر الاطلاع على المرحلة الحالية ونسبة الإنجاز الفعلية والتحديثات المسموح بعرضها حسب صلاحيات الحساب.",
    bodyEn: "Production tracking and the Order Control Room surface current stages, actual logged progress, and authorized updates.",
  },
  {
    num: "10",
    titleAr: "كيف تتم التسوية المالية؟",
    titleEn: "How settlement works",
    bodyAr: "تُنفّذ التسوية بعد التحقق من التسليم الفعلي وإغلاق الحسابات وسداد المستحقات وفق الجدول والشروط المتفق عليها في عقد الأوردر. (بوابات الدفع الإلكتروني غير مفعلة حالياً وتتطلب تعاقداً خارجياً مرخصاً).",
    bodyEn: "Settlement occurs after confirmed delivery and account reconciliation per the order agreement. (Automated payment gateways are currently inactive and require licensed external onboarding.)",
  },
  {
    num: "11",
    titleAr: "ماذا يحدث في حال تأخر الإنتاج؟",
    titleEn: "What happens when production is delayed",
    bodyAr: "يُسجّل سبب التأخير في سجل الأوردر وتُرسل إشعارات للأطراف المعنية، وتُطبّق الآليات الزمنية والتعاقدية المحددة في الاتفاقية الخاصة بالأوردر.",
    bodyEn: "Delay reasons are logged with stakeholder notifications, and remedies follow the specific terms of that order's agreement.",
  },
  {
    num: "12",
    titleAr: "ماذا يحدث إذا لم يكتمل الأوردر؟",
    titleEn: "What happens if an order is not completed",
    bodyAr: "تُعلّق العمليات وتُراجع الكميات المنفذة والمصروفات الفعلية الموثقة، وتُعالج التسوية وفق البنود القانونية المنصوص عليها في اتفاقية المشاركة.",
    bodyEn: "Operations pause, actual completed units and documented expenses are audited, and settlement proceeds under the agreement's termination clauses.",
  },
  {
    num: "13",
    titleAr: "ما الحقوق والالتزامات التعاقدية؟",
    titleEn: "What contractual rights and obligations apply",
    bodyAr: "لا تنشأ التزامات مالية نهائية من مجرد ملء استمارة إلكترونية. تُنظم الحقوق والالتزامات بالكامل عبر عقود موثقة بعد مراجعة قانونية وتنظيمية مناسبة.",
    bodyEn: "Submitting a web form creates no final financial obligation. Rights and duties arise only through documented contracts following proper legal/regulatory review.",
  },
  {
    num: "14",
    titleAr: "كيف تُدار الشكاوى والنزاعات؟",
    titleEn: "How complaints and disputes are handled",
    bodyAr: "يُوثّق كل استفسار أو شكوى عبر تذاكر الدعم في غرفة قيادة الأوردر مع سجل تعديلات كامل، وتُحال النزاعات للآليات الودية والقانونية المعتمدة في العقد.",
    bodyEn: "Inquiries and complaints are logged through Order Control Room support tickets with audit trails, escalating per contractual dispute-resolution clauses.",
  },
];

export const CONCERN_LABELS: Record<string, { ar: string; en: string }> = {
  undefined_concept: { ar: "تحتاج تحديد فكرة المنتج الأول بوضوح", en: "First product concept needs clarity" },
  branding_gap: { ar: "الحاجة لبناء هوية بصرية وتغليف متكامل", en: "Visual identity & packaging gap" },
  production_start: { ar: "الاستعداد لبدء العينات والتصنيع", en: "Ready to prepare samples & production" },
  product_selection: { ar: "اختيار أول منتج ومواصفاته الفنية", en: "First product & technical spec selection" },
  high_moq: { ar: "القلق من ارتفاع الحد الأدنى للتصنيع (MOQ)", en: "Concern over high MOQs" },
  cost_clarity: { ar: "الحاجة لفهم تكلفة القطعة والتسعير", en: "Need clarity on unit costing & pricing" },
  moq_uncertainty: { ar: "عدم وضوح حجم الدفعة الأولى المناسبة", en: "Unclear initial batch size" },
  supplier_dependency: { ar: "الاعتماد على مصنع واحد دون بدائل", en: "Single-factory dependency risk" },
  coordination_gap: { ar: "صعوبة تنسيق عدة مصانع في نفس الوقت", en: "Multi-factory coordination friction" },
  production_shift: { ar: "الانتقال من الشراء الجاهز إلى التصنيع الخاص", en: "Transitioning from wholesale to custom runs" },
  production_delays: { ar: "تأخير مواعيد التصنيع والتسليم", en: "Production & delivery delays" },
  quality_control: { ar: "تذبذب الجودة والتشطيب", en: "Quality & finishing inconsistency" },
  cost_pressure: { ar: "ضغط التكاليف وعدم وضوحها", en: "Cost pressure & unclear margins" },
  visibility_gap: { ar: "غياب متابعة واضحة لمراحل الإنتاج", en: "Lack of stage-by-stage visibility" },
  inventory_planning: { ar: "تحديات المخزون وتخطيط الكميات", en: "Inventory & replenishment planning" },
  supplier_reliability: { ar: "عدم التزام الموردين بالمواعيد", en: "Unreliable supplier lead times" },
  price_pressure: { ar: "صعوبة الوصول لأسعار جملة تنافسية", en: "Wholesale pricing competitiveness" },
  quality_mismatch: { ar: "اختلاف الجودة الفعلية عن العينات", en: "Sample-to-bulk quality mismatch" },
  replenishment_gap: { ar: "صعوبة إعادة توريد الموديلات الناجحة", en: "Replenishment difficulty" },
  capacity_planning: { ar: "تنظيم خطة التوسع والطاقة الإنتاجية", en: "Capacity & expansion planning" },
  qc_documentation: { ar: "الحاجة لتوثيق تقارير الجودة رقمياً", en: "Need for structured QC documentation" },
  qc_gap: { ar: "غياب نظام فحص جودة رسمي", en: "No formal QC inspection process" },
  availability_fluctuation: { ar: "تذبذب توافر الخامات موسمياً", en: "Seasonal material availability" },
  pricing_structure: { ar: "الحاجة لتنظيم هيكل الأسعار والعروض", en: "Need structured pricing offers" },
  first_time: { ar: "أول تجربة محتملة — يُفضّل البدء بالفهم والشرح", en: "First-time evaluation — education recommended first" },
  capital_exposure: { ar: "مخاطر رأس المال والتعرض للخسارة", en: "Capital exposure & potential loss" },
  order_authenticity: { ar: "التحقق من حقيقة الأوردر والطلب التجاري", en: "Order authenticity & verified demand" },
  profit_calc: { ar: "آلية احتساب الإيرادات والأرباح المحتملة", en: "Revenue/profit calculation clarity" },
  financial_transparency: { ar: "الشفافية المالية وتفصيل التكاليف", en: "Financial transparency & cost breakdown" },
  production_tracking: { ar: "متابعة مراحل الإنتاج الفعلية", en: "Real-time production tracking" },
  contract_resp: { ar: "المسؤوليات والالتزامات التعاقدية", en: "Contractual rights & obligations" },
  exit_settlement: { ar: "آلية التسوية المالية والخروج", en: "Settlement & exit conditions" },
  needs_education: { ar: "تفضيل قراءة الشرح والمخاطر قبل القرار", en: "Prefers educational review before deciding" },
};

export const DOC_LABELS: Record<string, { ar: string; en: string }> = {
  brand_package_guide: { ar: "ملف باقة تأسيس البراندات ومكوناتها", en: "Brand Building package scope" },
  first_product_guide: { ar: "قائمة اختيار المواصفات الفنية للمنتج الأول", en: "First-product technical spec checklist" },
  moq_guide: { ar: "شرح كميات التصنيع الأولية (MOQ)", en: "Initial MOQ overview" },
  cost_guide: { ar: "تفصيل بنود تكلفة القطعة", en: "Unit cost breakdown guide" },
  order_details: { ar: "تفاصيل الأوردر الكاملة", en: "Complete order details" },
  production_specs: { ar: "المواصفات الفنية والتصنيعية", en: "Production specifications" },
  cost_breakdown: { ar: "تفصيل التكاليف والمصروفات", en: "Itemized cost breakdown" },
  timeline: { ar: "الجدول الزمني المتوقع ومراحل التنفيذ", en: "Expected timeline & milestones" },
  commercial_agreement: { ar: "الاتفاقية التجارية والحقوق والالتزامات", en: "Commercial agreement" },
  risk_disclosure: { ar: "إفصاح المخاطر والسيناريوهات السلبية", en: "Risk disclosure statement" },
  settlement_mechanism: { ar: "آلية التسوية المالية بعد التسليم", en: "Settlement mechanism" },
};
