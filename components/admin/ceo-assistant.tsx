"use client";

import { useState, useTransition } from "react";
import { AlertCircle, Bot, Database, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n/config";
import type { BiFilters } from "@/server/services/bi.service";
import {
  askCeoAssistantAction,
  type CeoAssistantResponse,
} from "@/server/actions/bi";

const QUICK_QUESTIONS_AR = [
  "ما الأوردرات المعرضة للتأخير؟",
  "ما المنتجات الأكثر طلباً؟",
  "ما المصانع الأفضل أداءً؟",
  "ما أسباب انخفاض معدل إكمال الأوردرات؟",
  "ما القنوات التي تجلب عملاء أكثر؟",
  "ما المؤشرات التي تحتاج تدخلاً إدارياً؟",
];

const QUICK_QUESTIONS_EN = [
  "Which orders are at risk of delay?",
  "What are the most demanded products?",
  "Which factories perform best?",
  "Why is the completion rate low?",
  "Which channels bring the most customers?",
  "Which metrics need executive attention?",
];

export function CeoAssistantPanel({
  locale,
  filters,
}: {
  locale: Locale;
  filters: BiFilters;
}) {
  const isAr = locale === "ar";
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<CeoAssistantResponse | null>(null);
  const [isPending, startTransition] = useTransition();

  const submit = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setQuestion(trimmed);
    startTransition(async () => {
      const res = await askCeoAssistantAction(trimmed, filters, locale);
      setResult(res);
    });
  };

  const quick = isAr ? QUICK_QUESTIONS_AR : QUICK_QUESTIONS_EN;

  return (
    <section className="space-y-4 rounded-2xl border border-navy/15 bg-navy p-5 text-mist sm:p-6 print:hidden">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime text-navy">
            <Bot className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-bold sm:text-lg">
              {isAr ? "المساعد التحليلي للـ CEO (Smart CEO Assistant)" : "Smart CEO Assistant"}
            </h2>
            <p className="text-xs text-mist/75">
              {isAr
                ? "إجابات محلية فورية مبنية 100% على قاعدة بيانات مدار الفعلية — بدون أي إرسال لبيانات خارج المنصة."
                : "Instant local answers grounded 100% in MADAR's live PostgreSQL database — no external AI data sharing."}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {quick.map((item) => (
          <button
            key={item}
            type="button"
            disabled={isPending}
            onClick={() => submit(item)}
            className="rounded-full border border-mist/25 bg-mist/10 px-3 py-1.5 text-xs font-medium text-mist transition-colors hover:border-lime hover:text-lime disabled:opacity-50"
          >
            {item}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(question);
        }}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={
            isAr
              ? "اكتب سؤالك حول الأوردرات، المبيعات، المصانع، التأخير، أو التسويق..."
              : "Ask about orders, sales, factories, delays, or marketing..."
          }
          maxLength={500}
          className="h-11 flex-1 rounded-xl border border-mist/25 bg-white px-4 text-sm text-navy placeholder:text-navy/45 focus:border-lime focus:outline-none"
        />
        <Button
          type="submit"
          variant="accent"
          size="md"
          disabled={isPending || !question.trim()}
          className="h-11 shrink-0"
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{isAr ? "تحليل" : "Analyze"}</span>
        </Button>
      </form>

      {result ? (
        result.ok ? (
          <div className="space-y-3 rounded-xl border border-mist/20 bg-white p-4 text-navy">
            <p className="text-sm font-semibold leading-relaxed">{result.answer}</p>

            {result.evidence.length > 0 ? (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {result.evidence.map((ev, idx) => (
                  <div
                    key={`${ev.label}-${idx}`}
                    className="rounded-lg border border-navy/10 bg-mist/50 p-3 text-xs"
                  >
                    <p className="text-[11px] font-medium text-muted-foreground">
                      {ev.label}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-navy">{ev.value}</p>
                    <p className="mt-1 inline-flex items-center gap-1 font-mono text-[10px] text-navy/60" dir="ltr">
                      <Database className="h-3 w-3 shrink-0" aria-hidden="true" />
                      {ev.source}
                    </p>
                  </div>
                ))}
              </div>
            ) : null}

            {result.limitation ? (
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>{result.limitation}</p>
              </div>
            ) : null}

            <div className="flex flex-wrap justify-between gap-2 border-t border-navy/10 pt-2 text-[11px] text-muted-foreground">
              <span>
                {isAr ? "الفترة: " : "Period: "}
                <strong>{result.periodLabel}</strong>
              </span>
              <span dir="ltr">
                {new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-GB", {
                  dateStyle: "short",
                  timeStyle: "short",
                }).format(new Date(result.generatedAt))}
              </span>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-xs font-medium text-red-900">
            {result.error}
          </div>
        )
      ) : null}
    </section>
  );
}
