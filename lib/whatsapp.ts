export const MADAR_WHATSAPP_NUMBER = "201067851686" as const;

export type ParticipationWhatsAppPayload = {
  requestCode: string;
  orderCode: string;
  productName: string;
  quantity: number;
  unitPriceFormatted: string;
  totalAmountFormatted: string;
};

export function buildParticipationWhatsAppMessage(
  payload: ParticipationWhatsAppPayload,
): string {
  return [
    "مرحبًا، قدمت طلب مشاركة على منصة MADAR by TEXLINK.",
    "",
    `رقم الطلب: ${payload.requestCode}`,
    `كود الأوردر: ${payload.orderCode}`,
    `اسم المنتج: ${payload.productName}`,
    `عدد القطع: ${payload.quantity}`,
    `سعر الوحدة: ${payload.unitPriceFormatted}`,
    `إجمالي القيمة: ${payload.totalAmountFormatted}`,
    "",
    "أرغب في مراجعة الطلب وتأكيد التفاصيل والخطوات التالية.",
  ].join("\n");
}

export function buildParticipationWhatsAppUrl(
  payload: ParticipationWhatsAppPayload,
): string {
  const message = buildParticipationWhatsAppMessage(payload);
  return `https://wa.me/${MADAR_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export const BRAND_BUILDING_START_MESSAGE =
  "مرحباً MADAR، أنا مهتم بخدمة تأسيس البراندات بباقة 5,000 جنيه، وعايز أعرف تفاصيل البدء.";

export const BRAND_BUILDING_CONSULT_MESSAGE =
  "مرحباً MADAR، أرغب في حجز استشارة بخصوص تأسيس براند ملابس جديد.";

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${MADAR_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
