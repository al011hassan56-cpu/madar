export type ManufacturingStagePreset = {
  sortOrder: number;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
};

export const TWELVE_APPAREL_STAGES: readonly ManufacturingStagePreset[] = [
  {
    sortOrder: 1,
    titleAr: "تجهيز الخامات",
    titleEn: "Materials Preparation",
    descriptionAr: "تأكيد وتجهيز الأقمشة والإكسسوارات الأساسية المطلوبة للأوردر.",
    descriptionEn: "Prepare and verify core fabrics and required accessories.",
  },
  {
    sortOrder: 2,
    titleAr: "استلام الخامات بالمصنع",
    titleEn: "Factory Materials Receipt",
    descriptionAr: "استلام الخامات وفحص مطابقتها للكميات والمواصفات داخل المصنع.",
    descriptionEn: "Receive materials at the factory and verify quantities and specs.",
  },
  {
    sortOrder: 3,
    titleAr: "تجهيز الباترون والعينات",
    titleEn: "Pattern & Sampling",
    descriptionAr: "إعداد الباترون النهائي وتصنيع عينة التشغيل الأولى.",
    descriptionEn: "Prepare final patterns and produce the pre-production sample.",
  },
  {
    sortOrder: 4,
    titleAr: "اعتماد العينة",
    titleEn: "Sample Approval",
    descriptionAr: "مراجعة واعتماد العينة النهائية قبل بدء القص والتشغيل.",
    descriptionEn: "Review and approve the final sample before cutting begins.",
  },
  {
    sortOrder: 5,
    titleAr: "بدء القص",
    titleEn: "Cutting Start",
    descriptionAr: "قص الأقمشة وفق توزيع المقاسات والألوان المعتمد.",
    descriptionEn: "Cut fabrics according to the approved size and color distribution.",
  },
  {
    sortOrder: 6,
    titleAr: "بدء التشغيل",
    titleEn: "Production Start",
    descriptionAr: "توزيع القصات على خطوط الإنتاج وبدء التشغيل الفعلي.",
    descriptionEn: "Assign cut bundles to production lines and begin active run.",
  },
  {
    sortOrder: 7,
    titleAr: "مرحلة الخياطة والتجميع",
    titleEn: "Sewing & Assembly",
    descriptionAr: "تنفيذ عمليات الخياطة والتجميع وتركيب الإكسسوارات.",
    descriptionEn: "Execute sewing, assembly, and trim attachment.",
  },
  {
    sortOrder: 8,
    titleAr: "التشطيب",
    titleEn: "Finishing",
    descriptionAr: "الكي والتشطيب النهائي وتنظيف الخيوط ومراجعة الشكل العام.",
    descriptionEn: "Ironing, trimming, and final visual finishing.",
  },
  {
    sortOrder: 9,
    titleAr: "فحص الجودة",
    titleEn: "Quality Control",
    descriptionAr: "فحص دقيق لكل القطع واعتماد المطابق منها للمواصفات.",
    descriptionEn: "Inspect finished units and approve units meeting specs.",
  },
  {
    sortOrder: 10,
    titleAr: "التعبئة والتغليف",
    titleEn: "Packing & Packaging",
    descriptionAr: "الفرز حسب المقاس واللون وتغليف القطع للتسليم.",
    descriptionEn: "Sort by size/color and pack goods for delivery.",
  },
  {
    sortOrder: 11,
    titleAr: "جاهز للتسليم",
    titleEn: "Ready for Delivery",
    descriptionAr: "تجهيز الشحنة كاملة واعتماد مستندات التسليم.",
    descriptionEn: "Stage completed shipment and finalize delivery documents.",
  },
  {
    sortOrder: 12,
    titleAr: "تم التسليم",
    titleEn: "Delivered",
    descriptionAr: "إتمام التسليم الفعلي للمستلم وتوثيق إثبات التسليم.",
    descriptionEn: "Complete physical handover and record proof of delivery.",
  },
] as const;
