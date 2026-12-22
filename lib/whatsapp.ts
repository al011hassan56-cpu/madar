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
