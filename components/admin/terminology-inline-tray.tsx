"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Plus, Sparkles, X } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import { suggestTermsForContext, type BusinessTerm } from "@/lib/terminology";

export function TerminologyInlineTray({
  text,
  locale,
  onInsert,
}: {
  text: string;
  locale: Locale;
  onInsert: (term: BusinessTerm) => void;
}) {
  const isAr = locale === "ar";
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const suggestions = useMemo(() => {
    const raw = suggestTermsForContext(text, 4);
    return raw.filter((item) => !dismissedIds.includes(item.term.id));
  }, [text, dismissedIds]);

  if (suggestions.length === 0) {
    return null;
  }

  async function handleCopy(term: BusinessTerm) {
    try {
      await navigator.clipboard.writeText(`${term.termEn} — ${term.termAr}`);
      setCopiedId(term.id);
      setTimeout(() => setCopiedId((prev) => (prev === term.id ? null : prev)), 2000);
    } catch {
      setCopiedId(null);
    }
  }

  return (
    <div
      role="region"
      aria-label={isAr ? "اقتراحات المصطلحات الذكية" : "Smart terminology suggestions"}
      className="mt-2 space-y-2 rounded-xl border border-navy/15 bg-mist/60 p-3"
    >
      <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-navy">
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-navy" aria-hidden="true" />
          <span>
            {isAr
              ? "اقتراحات مصطلحات مناسبة للسياق (CEO فقط)"
              : "Contextual term suggestions (CEO only)"}
          </span>
        </span>
        <span className="font-normal text-muted-foreground">
          {isAr ? "لا يتم الاستبدال تلقائياً" : "No auto-replace"}
        </span>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {suggestions.map(({ term, reasonAr, reasonEn }) => (
          <div
            key={term.id}
            className="flex flex-col justify-between gap-2 rounded-lg border border-navy/10 bg-white p-2.5 text-xs"
          >
            <div className="space-y-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-bold text-navy" dir="ltr">
                    {term.termEn}
                  </p>
                  <p className="font-semibold text-navy/80">{term.termAr}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDismissedIds((prev) => [...prev, term.id])}
                  aria-label={isAr ? "تجاهل الاقتراح" : "Dismiss suggestion"}
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-navy/5 hover:text-navy"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <p className="line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
                {isAr ? term.definitionAr : term.definitionEn}
              </p>
              <p className="rounded bg-lime/25 px-2 py-1 text-[10px] font-medium text-navy">
                {isAr ? `سبب الاقتراح: ${reasonAr}` : `Why suggested: ${reasonEn}`}
              </p>
            </div>

            <div className="flex items-center gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={() => onInsert(term)}
                className="inline-flex min-h-[32px] flex-1 items-center justify-center gap-1 rounded-md bg-navy px-2.5 text-[11px] font-semibold text-lime transition-colors hover:bg-navy/90"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                <span>{isAr ? "إدراج" : "Insert"}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopy(term)}
                className="inline-flex min-h-[32px] items-center justify-center gap-1 rounded-md border border-navy/15 px-2.5 text-[11px] font-medium text-navy hover:bg-navy/5"
              >
                {copiedId === term.id ? (
                  <>
                    <Check className="h-3 w-3" aria-hidden="true" />
                    <span>{isAr ? "نُسخ" : "Copied"}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>{isAr ? "نسخ" : "Copy"}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
