"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Loader2,
  Printer,
  Send,
} from "lucide-react";
import type { RecommendationItem } from "@/lib/diagnostic/engine";
import {
  recordReportCtaAction,
  saveLeadContactAction,
} from "@/server/actions/diagnostic";
import { cn } from "@/lib/utils";

export function ReportRecommendations({
  shareToken,
  recommendations,
  isAr,
}: {
  shareToken: string;
  recommendations: RecommendationItem[];
  isAr: boolean;
}) {
  const ArrowIcon = isAr ? ArrowLeft : ArrowRight;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {recommendations.map((rec) => (
        <div
          key={rec.key}
          className={cn(
            "flex flex-col justify-between rounded-2xl border p-5",
            rec.priority === "PRIMARY"
              ? "border-navy bg-navy text-mist"
              : "border-navy/15 bg-white text-navy",
          )}
        >
          <div>
            <span
              className={cn(
                "inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                rec.priority === "PRIMARY"
                  ? "bg-lime text-navy"
                  : rec.priority === "EDUCATION"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-navy/10 text-navy",
              )}
            >
              {rec.priority === "PRIMARY"
                ? isAr
                  ? "المسار الأساسي المقترح"
                  : "Primary Recommendation"
                : rec.priority === "EDUCATION"
                  ? isAr
                    ? "مسار توضيحي أولاً"
                    : "Education First"
                  : isAr
                    ? "خيار داعم"
                    : "Secondary Option"}
            </span>
            <h3 className="mt-3 text-base font-bold">
              {isAr ? rec.titleAr : rec.titleEn}
            </h3>
            <p
              className={cn(
                "mt-2 text-xs leading-relaxed",
                rec.priority === "PRIMARY" ? "text-mist/80" : "text-muted-foreground",
              )}
            >
              {isAr ? rec.reasonAr : rec.reasonEn}
            </p>
          </div>
          <Link
            href={rec.href}
            onClick={() => {
              void recordReportCtaAction({
                shareToken,
                ctaKey: rec.key,
                href: rec.href,
              });
            }}
            className={cn(
              "mt-5 inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold transition-opacity hover:opacity-90",
              rec.priority === "PRIMARY"
                ? "bg-lime text-navy"
                : "bg-navy text-lime",
            )}
          >
            <span>{isAr ? rec.ctaAr : rec.ctaEn}</span>
            <ArrowIcon className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ))}
    </div>
  );
}

export function ReportToolbar({ isAr }: { isAr: boolean }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      <button
        type="button"
        onClick={() => void handleCopy()}
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-mist/30 bg-mist/10 px-3.5 text-xs font-semibold text-mist hover:bg-mist/20"
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-lime" aria-hidden="true" />
        ) : (
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        <span>
          {copied
            ? isAr
              ? "تم نسخ الرابط"
              : "Link Copied"
            : isAr
              ? "نسخ رابط التقرير"
              : "Copy Report Link"}
        </span>
      </button>
      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-lime px-3.5 text-xs font-bold text-navy hover:opacity-95"
      >
        <Printer className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{isAr ? "طباعة / حفظ PDF" : "Print / Save PDF"}</span>
      </button>
    </div>
  );
}

export function ReportFollowUpForm({
  shareToken,
  isParticipant,
  isAr,
}: {
  shareToken: string;
  isParticipant: boolean;
  isAr: boolean;
}) {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await saveLeadContactAction({
      shareToken,
      fullName,
      phone,
      email,
      companyName,
      consentFollowUp: consent,
    });
    setBusy(false);
    if (res.ok) {
      setDone(true);
    } else {
      setError(res.error ?? (isAr ? "تعذر حفظ البيانات." : "Could not save contact."));
    }
  };

  if (done) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
        <p className="font-bold">
          {isAr
            ? "تم تسجيل طلب المتابعة بنجاح."
            : "Follow-up request saved successfully."}
        </p>
        <p className="mt-1 text-xs leading-relaxed">
          {isAr
            ? "سيراجع فريق مدار تقريرك ويتواصل معك فقط وفقاً لموافقتك الصريحة لتوضيح التفاصيل والمستندات."
            : "Our team will review your report and contact you per your explicit consent."}
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="rounded-2xl border border-navy/15 bg-white p-5 shadow-sm print:hidden sm:p-6"
    >
      <h3 className="text-base font-bold text-navy">
        {isParticipant
          ? isAr
            ? "اختياري: اطلب شرحاً وتوضيحاً للمستندات بدون أي التزام"
            : "Optional: Request a walkthrough of documents (no commitment)"
          : isAr
            ? "اختياري: هل ترغب في متابعة استشارية حول هذا التقرير؟"
            : "Optional: Request a consultative follow-up"}
      </h3>
      <p className="mt-1 text-xs text-muted-foreground">
        {isAr
          ? "لا نرسل رسائل ترويجية دون إذنك. بياناتك تُستخدم فقط للرد على طلبك المحدد."
          : "We never send unsolicited promotions. Data is used strictly for this request."}
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <input
          type="text"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder={isAr ? "الاسم الكامل *" : "Full Name *"}
          className="min-h-[44px] rounded-xl border border-navy/15 px-3.5 text-sm text-navy outline-none focus:border-navy"
        />
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder={isAr ? "رقم الهاتف / واتساب" : "Phone / WhatsApp"}
          className="min-h-[44px] rounded-xl border border-navy/15 px-3.5 text-sm text-navy outline-none focus:border-navy"
        />
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={isAr ? "البريد الإلكتروني" : "Email address"}
          className="min-h-[44px] rounded-xl border border-navy/15 px-3.5 text-sm text-navy outline-none focus:border-navy"
        />
        <input
          type="text"
          value={companyName}
          onChange={(e) => setCompanyName(e.target.value)}
          placeholder={isAr ? "اسم البراند / الشركة / المصنع (اختياري)" : "Brand / Company (optional)"}
          className="min-h-[44px] rounded-xl border border-navy/15 px-3.5 text-sm text-navy outline-none focus:border-navy"
        />
      </div>

      <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-xs text-navy/80">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-navy/30"
        />
        <span>
          {isAr
            ? "أوافق صراحةً على تواصل فريق مدار معي لمناقشة نتائج هذا التقرير والمعلومات المطلوبة."
            : "I explicitly consent to MADAR contacting me regarding this report."}
        </span>
      </label>

      {error ? (
        <p className="mt-3 text-xs font-medium text-red-600">{error}</p>
      ) : null}

      <button
        type="submit"
        disabled={busy}
        className="mt-4 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-navy px-5 text-xs font-bold text-lime hover:opacity-95 disabled:opacity-60"
      >
        {busy ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        <span>{isAr ? "طلب متابعة توضيحية" : "Request Follow-Up"}</span>
      </button>
    </form>
  );
}
