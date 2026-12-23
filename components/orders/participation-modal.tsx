"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Layers,
  Loader2,
  MessageCircle,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n/config";
import {
  createParticipationAction,
  markParticipationWhatsappRedirectAction,
  type FormActionState,
} from "@/server/actions/orders";

export type ParticipationModalOrderProps = {
  id: string;
  code: string;
  productName: string;
  imageUrl: string | null;
  unitPrice: string;
  targetQuantity: number;
  availableQuantity: number;
  minimumQuantity: number | null;
  isClosed: boolean;
  closedReason?: string;
};

const INITIAL: FormActionState = { ok: false };

function parseMinor(raw: string): bigint {
  const m = /^(0|[1-9]\d{0,15})(?:\.(\d{1,2}))?$/.exec(raw.trim());
  if (!m) return BigInt(0);
  return BigInt(m[1] ?? "0") * BigInt(100) + BigInt((m[2] ?? "").padEnd(2, "0"));
}

function formatMinor(minor: bigint, locale: Locale): string {
  const whole = (minor / BigInt(100))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const frac = (minor % BigInt(100)).toString().padStart(2, "0");
  return locale === "ar" ? `${whole}.${frac} ج.م` : `EGP ${whole}.${frac}`;
}

function makeKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function ParticipationModal({
  order,
  locale,
  isLoggedIn,
}: {
  order: ParticipationModalOrderProps;
  locale: Locale;
  isLoggedIn: boolean;
}) {
  const isAr = locale === "ar";
  const [open, setOpen] = useState(false);
  const [quantity, setQuantity] = useState(
    String(
      order.minimumQuantity && order.minimumQuantity > 0
        ? Math.min(order.minimumQuantity, Math.max(1, order.availableQuantity))
        : 1,
    ),
  );
  const [notes, setNotes] = useState("");
  const [clientError, setClientError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState<string>("");
  const redirectedIdRef = useRef<string | null>(null);

  const [state, action, pending] = useActionState(
    createParticipationAction,
    INITIAL,
  );

  useEffect(() => {
    if (open && !idempotencyKey) {
      setIdempotencyKey(makeKey());
    }
  }, [open, idempotencyKey]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Open WhatsApp automatically ONLY after DB save succeeds, once per request.
  useEffect(() => {
    const receipt = state.receipt;
    if (!state.ok || !receipt) return;
    if (redirectedIdRef.current === receipt.id) return;
    redirectedIdRef.current = receipt.id;

    void markParticipationWhatsappRedirectAction(receipt.id);
    window.open(receipt.whatsappUrl, "_blank", "noopener,noreferrer");
  }, [state]);

  const parsedQty = parseInt(quantity, 10);
  const validQty = Number.isInteger(parsedQty) && parsedQty > 0 ? parsedQty : 0;
  const totalMinor = parseMinor(order.unitPrice) * BigInt(validQty);
  const unitMinor = parseMinor(order.unitPrice);

  function handleValidateSubmit(e: React.FormEvent<HTMLFormElement>) {
    setClientError(null);
    if (!Number.isInteger(parsedQty) || parsedQty <= 0) {
      e.preventDefault();
      setClientError(
        isAr
          ? "أدخل عدد قطع صحيح أكبر من صفر."
          : "Enter a whole quantity greater than zero.",
      );
      return;
    }
    if (parsedQty > order.availableQuantity) {
      e.preventDefault();
      setClientError(
        isAr
          ? `الكمية المطلوبة تتجاوز المتاح حالياً (${order.availableQuantity} قطعة).`
          : `Requested quantity exceeds available stock (${order.availableQuantity}).`,
      );
      return;
    }
    if (
      order.minimumQuantity &&
      order.minimumQuantity > 0 &&
      parsedQty < order.minimumQuantity &&
      order.availableQuantity >= order.minimumQuantity
    ) {
      e.preventDefault();
      setClientError(
        isAr
          ? `الحد الأدنى للمشاركة في هذا الأوردر هو ${order.minimumQuantity} قطعة.`
          : `Minimum request quantity is ${order.minimumQuantity} units.`,
      );
    }
  }

  async function handleCopy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  const cannotOpenRequest = order.isClosed || order.availableQuantity <= 0;

  return (
    <div className="space-y-3">
      {isLoggedIn ? (
        <>
          <Button
            type="button"
            variant="primary"
            size="lg"
            className="min-h-[48px] w-full"
            disabled={cannotOpenRequest}
            onClick={() => {
              setClientError(null);
              setOpen(true);
            }}
          >
            <Layers className="h-4 w-4" aria-hidden="true" />
            <span>
              {order.isClosed
                ? isAr
                  ? "الأوردر مغلق حالياً"
                  : "Order closed"
                : order.availableQuantity <= 0
                  ? isAr
                    ? "اكتملت الكمية المتاحة"
                    : "Fully subscribed"
                  : isAr
                    ? "طلب المشاركة"
                    : "Request Participation"}
            </span>
          </Button>
          {order.isClosed && order.closedReason ? (
            <p className="text-center text-xs text-muted-foreground">
              {order.closedReason}
            </p>
          ) : (
            <p className="text-center text-xs text-muted-foreground">
              {isAr
                ? `المتاح حالياً: ${order.availableQuantity.toLocaleString("en-US")} قطعة`
                : `Available: ${order.availableQuantity.toLocaleString("en-US")} units`}
            </p>
          )}
        </>
      ) : (
        <div className="space-y-3 rounded-xl bg-mist p-4 text-xs text-navy/85">
          <p>
            {isAr
              ? "سجّل الدخول لإرسال طلب مشاركة ومتابعة حالته والتواصل عبر واتساب."
              : "Sign in to submit a participation request and continue via WhatsApp."}
          </p>
          <Link
            href={`/auth/login?next=${encodeURIComponent(`/orders/${order.id}#participate`)}`}
            className="block"
          >
            <Button variant="primary" size="md" className="min-h-[44px] w-full">
              {isAr ? "تسجيل الدخول للمشاركة" : "Sign in to Participate"}
            </Button>
          </Link>
        </div>
      )}

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? "طلب المشاركة" : "Participation Request"}
        >
          <div
            className="absolute inset-0 bg-navy/60 backdrop-blur-xs"
            onClick={() => setOpen(false)}
          />

          <div className="relative z-10 max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl pb-safe">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-navy/10 bg-white px-5 py-4">
              <div>
                <h3 className="text-base font-bold text-navy">
                  {isAr ? "طلب المشاركة في الأوردر" : "Order Participation Request"}
                </h3>
                <p className="font-mono text-xs text-muted-foreground" dir="ltr">
                  {order.code}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={isAr ? "إغلاق" : "Close"}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-navy/70 hover:bg-navy/5"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              {/* Product Summary */}
              <div className="flex items-center gap-3 rounded-xl border border-navy/10 bg-mist/40 p-3">
                {order.imageUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={order.imageUrl}
                    alt={order.productName}
                    className="h-16 w-16 shrink-0 rounded-lg border border-navy/10 object-cover"
                  />
                ) : null}
                <div className="min-w-0 flex-1 text-xs">
                  <p className="truncate text-sm font-bold text-navy">
                    {order.productName}
                  </p>
                  <p className="mt-0.5 font-semibold text-navy" dir="ltr">
                    {formatMinor(unitMinor, locale)} / {isAr ? "قطعة" : "unit"}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-3 text-muted-foreground">
                    <span>
                      {isAr ? "المستهدف: " : "Target: "}
                      <strong className="text-navy" dir="ltr">
                        {order.targetQuantity.toLocaleString("en-US")}
                      </strong>
                    </span>
                    <span>
                      {isAr ? "المتاح: " : "Available: "}
                      <strong className="text-navy" dir="ltr">
                        {order.availableQuantity.toLocaleString("en-US")}
                      </strong>
                    </span>
                    {order.minimumQuantity && order.minimumQuantity > 0 ? (
                      <span>
                        {isAr ? "الحد الأدنى: " : "Min: "}
                        <strong className="text-navy" dir="ltr">
                          {order.minimumQuantity}
                        </strong>
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              {state.ok && state.receipt ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-lime bg-lime/20 p-4 text-center">
                    <CheckCircle2 className="mx-auto h-8 w-8 text-navy" aria-hidden="true" />
                    <h4 className="mt-2 text-base font-bold text-navy">
                      تم تسجيل طلبك بنجاح
                    </h4>
                    <p className="mt-1 text-xs text-navy/80">
                      {isAr
                        ? "تم حفظ طلبك في قاعدة البيانات وتجهيز رسالة واتساب لإرسالها لفريق مدار."
                        : "Your request is saved and ready to share on WhatsApp."}
                    </p>
                  </div>

                  <dl className="grid grid-cols-2 gap-3 rounded-xl border border-navy/10 bg-mist/40 p-4 text-xs">
                    <div>
                      <dt className="text-muted-foreground">{isAr ? "رقم الطلب" : "Request ID"}</dt>
                      <dd className="font-mono font-bold text-navy" dir="ltr">{state.receipt.requestCode}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">{isAr ? "كود الأوردر" : "Order Code"}</dt>
                      <dd className="font-mono font-bold text-navy" dir="ltr">{state.receipt.orderCode}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">{isAr ? "عدد القطع" : "Quantity"}</dt>
                      <dd className="font-bold text-navy" dir="ltr">{state.receipt.quantity.toLocaleString("en-US")}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">{isAr ? "الإجمالي" : "Total"}</dt>
                      <dd className="font-bold text-navy" dir="ltr">{state.receipt.totalAmountFormatted}</dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-muted-foreground">{isAr ? "الحالة" : "Status"}</dt>
                      <dd className="font-semibold text-navy">
                        {isAr ? "بانتظار المراجعة (Pending Review)" : "Pending Review"}
                      </dd>
                    </div>
                  </dl>

                  <div className="grid gap-2 sm:grid-cols-2">
                    <a
                      href={state.receipt.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        void markParticipationWhatsappRedirectAction(state.receipt!.id)
                      }
                      className="block"
                    >
                      <Button variant="accent" size="md" className="min-h-[46px] w-full font-bold">
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        <span>{isAr ? "فتح واتساب الآن" : "Open WhatsApp"}</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </a>
                    <Button
                      type="button"
                      variant="outline"
                      size="md"
                      className="min-h-[46px] w-full"
                      onClick={() => void handleCopy(state.receipt!.whatsappMessage)}
                    >
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {copied
                          ? isAr
                            ? "تم النسخ ✓"
                            : "Copied ✓"
                          : isAr
                            ? "نسخ الرسالة"
                            : "Copy Message"}
                      </span>
                    </Button>
                  </div>

                  <div className="rounded-lg bg-mist/60 p-3 text-xs text-muted-foreground whitespace-pre-line">
                    {state.receipt.whatsappMessage}
                  </div>

                  <Link href="/dashboard" className="block">
                    <Button variant="primary" size="sm" className="min-h-[42px] w-full">
                      {isAr ? "متابعة طلباتي في لوحة التحكم" : "Track in Dashboard"}
                    </Button>
                  </Link>
                </div>
              ) : (
                <form action={action} onSubmit={handleValidateSubmit} className="space-y-4">
                  <input type="hidden" name="orderId" value={order.id} />
                  <input type="hidden" name="idempotencyKey" value={idempotencyKey} />

                  <div className="space-y-1.5">
                    <label
                      htmlFor="modal-part-qty"
                      className="block text-sm font-semibold text-navy"
                    >
                      {isAr ? "عدد القطع المطلوبة *" : "Requested Quantity *"}
                    </label>
                    <input
                      id="modal-part-qty"
                      name="quantity"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={order.availableQuantity}
                      step={1}
                      required
                      value={quantity}
                      onChange={(e) => {
                        setQuantity(e.target.value);
                        setClientError(null);
                      }}
                      disabled={pending}
                      className="min-h-[46px] w-full rounded-xl border border-navy/20 bg-white px-3.5 text-base font-semibold text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-navy px-4 py-3 text-mist">
                    <span className="text-xs text-mist/75">
                      {isAr ? "القيمة الإجمالية المحسوبة تلقائياً" : "Calculated Total"}
                    </span>
                    <span className="text-lg font-bold text-lime" dir="ltr">
                      {formatMinor(totalMinor, locale)}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="modal-part-notes"
                      className="block text-sm font-semibold text-navy"
                    >
                      {isAr ? "ملاحظات إضافية (اختياري)" : "Additional Notes (optional)"}
                    </label>
                    <textarea
                      id="modal-part-notes"
                      name="notes"
                      rows={3}
                      maxLength={500}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      disabled={pending}
                      className="w-full rounded-xl border border-navy/20 bg-white px-3.5 py-2.5 text-base text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime sm:text-sm"
                    />
                  </div>

                  {(clientError || state.error) ? (
                    <p
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                    >
                      {clientError ?? state.error}
                    </p>
                  ) : null}

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="min-h-[48px] w-full font-bold"
                    disabled={pending}
                  >
                    {pending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>{isAr ? "جاري تسجيل الطلب..." : "Submitting..."}</span>
                      </>
                    ) : (
                      <>
                        <Layers className="h-4 w-4" aria-hidden="true" />
                        <span>{isAr ? "إرسال طلب المشاركة" : "Submit Participation Request"}</span>
                      </>
                    )}
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
