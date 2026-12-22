import type { PaymentStatus } from "@prisma/client";

/**
 * Payment Gateway Integration Architecture (SCAFFOLD ONLY).
 *
 * COMPLIANCE NOTICE:
 * Live payment collection, manual transfers, and transfer-receipt uploads
 * are intentionally disabled until a licensed payment gateway is approved
 * following independent legal and regulatory review.
 */

export type PaymentInitiationInput = {
  reference: string;
  participationId: string;
  orderId: string;
  amountEgp: string;
  currency: "EGP";
  customerEmail: string;
  returnUrl: string;
};

export type PaymentInitiationResult = {
  provider: string;
  externalRef: string;
  checkoutUrl: string;
  status: PaymentStatus;
};

export type WebhookVerificationResult = {
  valid: boolean;
  externalRef?: string;
  status?: PaymentStatus;
  rawPayload?: string;
  reason?: string;
};

export interface PaymentGateway {
  readonly providerName: string;
  initiatePayment(input: PaymentInitiationInput): Promise<PaymentInitiationResult>;
  verifyWebhook(rawBody: string, signatureHeader: string | null): Promise<WebhookVerificationResult>;
  verifyTransactionServerSide(externalRef: string): Promise<{
    verified: boolean;
    status: PaymentStatus;
    amountEgp?: string;
  }>;
}

export class UnconfiguredPaymentGateway implements PaymentGateway {
  readonly providerName = "UNCONFIGURED";

  async initiatePayment(): Promise<PaymentInitiationResult> {
    throw new Error(
      "Payment gateway is not enabled pending legal and regulatory approval.",
    );
  }

  async verifyWebhook(): Promise<WebhookVerificationResult> {
    return {
      valid: false,
      reason: "Payment gateway is not enabled.",
    };
  }

  async verifyTransactionServerSide(): Promise<{
    verified: boolean;
    status: PaymentStatus;
  }> {
    return {
      verified: false,
      status: "NOT_INITIATED",
    };
  }
}

export function getPaymentGateway(): PaymentGateway {
  return new UnconfiguredPaymentGateway();
}
