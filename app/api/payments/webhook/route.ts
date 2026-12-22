import { NextResponse } from "next/server";
import { getPaymentGateway } from "@/lib/payments/gateway";

export const dynamic = "force-dynamic";

/**
 * Payment Webhook Endpoint Architecture.
 * Strictly fails closed (503) until a licensed payment gateway is approved
 * and configured with server-side signature verification.
 */
export async function POST(request: Request) {
  const gateway = getPaymentGateway();
  if (gateway.providerName === "UNCONFIGURED") {
    return NextResponse.json(
      {
        ok: false,
        error: "Payment gateway integration is not enabled yet.",
      },
      { status: 503 },
    );
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-payment-signature");
  const verification = await gateway.verifyWebhook(rawBody, signature);

  if (!verification.valid) {
    return NextResponse.json(
      { ok: false, error: verification.reason ?? "Invalid signature" },
      { status: 400 },
    );
  }

  return NextResponse.json({ ok: true });
}
