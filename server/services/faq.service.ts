import { prisma } from "@/lib/prisma";

export type FaqEntry = {
  id: string;
  category: string;
  questionAr: string;
  questionEn: string;
  answerAr: string;
  answerEn: string;
};

const PLATFORM_DOCS_FAQ: FaqEntry[] = [
  {
    id: "doc-currency",
    category: "finance",
    questionAr: "ما العملة والدقة المستخدمة في حسابات مدار؟",
    questionEn: "What currency and precision does MADAR use?",
    answerAr:
      "تعتمد مدار على الجنيه المصري (EGP) كعملة أساسية، وتُحفظ وتُحسب جميع المبالغ بدقة Decimal(18,2) دون استخدام Float.",
    answerEn:
      "MADAR uses EGP as its base currency. Every amount is persisted and calculated with Decimal(18,2) precision without floating-point math.",
  },
  {
    id: "doc-roadmap",
    category: "orders",
    questionAr: "كيف تعمل خارطة مراحل الأوردر (Order Roadmap)؟",
    questionEn: "How does the Order Roadmap work?",
    answerAr:
      "كل أوردر يحتوي على مراحل تشغيل متتابعة تبدأ من مراجعة المواصفات وحتى التسليم. تُحدَّث حالة كل مرحلة على السيرفر من لوحة الإدارة وتظهر فوراً في صفحة الأوردر.",
    answerEn:
      "Each order tracks sequential stages from specification review through delivery. Stage statuses are updated server-side by admins and reflected immediately on the order page.",
  },
  {
    id: "doc-attendance",
    category: "attendance",
    questionAr: "كيف أطلب حضور فحص أو متابعة في المصنع؟",
    questionEn: "How do I request factory attendance for an order?",
    answerAr:
      "بعد تسجيل الدخول، افتح صفحة تفاصيل الأوردر واضغط على زر طلب حضور ثم حدد التاريخ المقترح وعدد الحاضرين والغرض. يمكنك متابعة الموافقة من صفحة طلبات الحضور في لوحة التحكم.",
    answerEn:
      "After signing in, open the order detail page, submit the Request Attendance form with your preferred date, headcount, and purpose, and track approval from your dashboard attendance page.",
  },
  {
    id: "doc-numbers",
    category: "data",
    questionAr: "هل الأرقام المعروضة في المنصة حقيقية؟",
    questionEn: "Are the figures shown on MADAR real?",
    answerAr:
      "نعم. لا تعرض مدار أي أرقام تجريبية أو بيانات وهمية؛ كل رقم وإجمالي وحالة يُستخرج مباشرة من قاعدة بيانات PostgreSQL.",
    answerEn:
      "Yes. MADAR displays zero mock or placeholder metrics; every figure, total, and status is queried directly from PostgreSQL.",
  },
  {
    id: "doc-roles",
    category: "security",
    questionAr: "من يمكنه تعديل حالات الأوردرات أو اعتماد المشاركات؟",
    questionEn: "Who can update order stages or approve participations?",
    answerAr:
      "يتم كل تغيير حالة أو اعتماد مالي على السيرفر فقط داخل معاملات ذرية، ومحصور على حسابات الإدارة بعد التحقق من الصلاحية.",
    answerEn:
      "All state transitions and financial approvals execute strictly on the server inside atomic transactions and are restricted to authorized admin accounts.",
  },
];

export async function listPublishedFaqs(): Promise<{
  items: FaqEntry[];
  source: "database" | "platform_docs";
}> {
  try {
    const dbItems = await prisma.faqItem.findMany({
      where: { isPublished: true },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true,
        category: true,
        questionAr: true,
        questionEn: true,
        answerAr: true,
        answerEn: true,
      },
    });

    if (dbItems.length > 0) {
      return { items: dbItems, source: "database" };
    }
    return { items: PLATFORM_DOCS_FAQ, source: "platform_docs" };
  } catch {
    return { items: PLATFORM_DOCS_FAQ, source: "platform_docs" };
  }
}
