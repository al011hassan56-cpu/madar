"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import type { DiagnosticSegment } from "@prisma/client";
import type { DiagnosticOption } from "@/lib/diagnostic/catalog";
import {
  completeDiagnosticAction,
  recordDiagnosticVisitAction,
  resumeDiagnosticSessionAction,
  saveDiagnosticProgressAction,
  startDiagnosticSessionAction,
} from "@/server/actions/diagnostic";
import { cn } from "@/lib/utils";

export type WizardQuestion = {
  id: string;
  code: string;
  segment: DiagnosticSegment | null;
  orderIndex: number;
  titleAr: string;
  titleEn: string;
  helperAr: string | null;
  helperEn: string | null;
  inputType: "SINGLE" | "MULTI" | "TEXT";
  isRequired: boolean;
  options: DiagnosticOption[];
};

const STORAGE_KEY = "madar-diagnostic-session-token";

export function DiagnosticWizard({
  allQuestions,
  initialSegment,
  locale,
}: {
  allQuestions: WizardQuestion[];
  initialSegment: DiagnosticSegment | null;
  locale: "ar" | "en";
}) {
  const isAr = locale === "ar";
  const router = useRouter();
  const NextIcon = isAr ? ArrowLeft : ArrowRight;
  const PrevIcon = isAr ? ArrowRight : ArrowLeft;

  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [segment, setSegment] = useState<DiagnosticSegment | null>(initialSegment);
  const [answers, setAnswers] = useState<Record<string, string | string[]>>(
    initialSegment ? { Q1_SEGMENT: initialSegment } : {},
  );
  const [step, setStep] = useState<number>(initialSegment ? 1 : 0);
  const [busy, setBusy] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const visibleQuestions = useMemo(() => {
    const q1 = allQuestions.filter((q) => q.segment === null);
    if (!segment) return q1;
    const segQs = allQuestions.filter((q) => q.segment === segment);
    return [...q1, ...segQs].sort((a, b) => a.orderIndex - b.orderIndex);
  }, [allQuestions, segment]);

  const totalSteps = segment ? visibleQuestions.length : 5;
  const safeStep = Math.min(step, Math.max(visibleQuestions.length - 1, 0));
  const currentQ = visibleQuestions[safeStep];
  const isLastStep = Boolean(segment) && safeStep === visibleQuestions.length - 1;

  useEffect(() => {
    let active = true;
    const boot = async () => {
      try {
        void recordDiagnosticVisitAction(initialSegment ?? undefined);
        const savedToken = window.localStorage.getItem(STORAGE_KEY);
        if (savedToken && !initialSegment) {
          const resumed = await resumeDiagnosticSessionAction(savedToken);
          if (active && resumed.ok && resumed.session.status === "STARTED") {
            setSessionToken(resumed.session.sessionToken);
            if (resumed.session.segment) setSegment(resumed.session.segment);
            setAnswers(resumed.session.answers);
            setStep(Math.max(0, resumed.session.currentStep));
            setInitializing(false);
            return;
          }
        }
        const started = await startDiagnosticSessionAction({
          initialSegment: initialSegment ?? undefined,
          source: initialSegment === "COMMERCIAL_PARTICIPANT" ? "participation_quiz" : "diagnostic",
        });
        if (active && started.ok && started.sessionToken) {
          setSessionToken(started.sessionToken);
          try {
            window.localStorage.setItem(STORAGE_KEY, started.sessionToken);
          } catch {
            // ignore storage errors
          }
        }
      } finally {
        if (active) setInitializing(false);
      }
    };
    void boot();
    return () => {
      active = false;
    };
  }, [initialSegment]);

  const resetJourney = useCallback(async () => {
    setError(null);
    setBusy(true);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    const started = await startDiagnosticSessionAction({ source: "diagnostic_restart" });
    if (started.ok && started.sessionToken) {
      setSessionToken(started.sessionToken);
      try {
        window.localStorage.setItem(STORAGE_KEY, started.sessionToken);
      } catch {
        // ignore
      }
    }
    setSegment(null);
    setAnswers({});
    setStep(0);
    setBusy(false);
  }, []);

  const currentVal = currentQ ? answers[currentQ.code] : undefined;

  const toggleSingle = (qCode: string, value: string) => {
    setError(null);
    setAnswers((prev) => ({ ...prev, [qCode]: value }));
    if (qCode === "Q1_SEGMENT") {
      setSegment(value as DiagnosticSegment);
    }
  };

  const toggleMulti = (qCode: string, value: string) => {
    setError(null);
    setAnswers((prev) => {
      const existing = Array.isArray(prev[qCode]) ? (prev[qCode] as string[]) : [];
      const next = existing.includes(value)
        ? existing.filter((v) => v !== value)
        : [...existing, value];
      return { ...prev, [qCode]: next };
    });
  };

  const isAnswered = useMemo(() => {
    if (!currentQ) return false;
    if (!currentQ.isRequired) return true;
    if (Array.isArray(currentVal)) return currentVal.length > 0;
    return typeof currentVal === "string" && currentVal.trim().length > 0;
  }, [currentQ, currentVal]);

  const handleNext = async () => {
    if (!currentQ) return;
    if (!isAnswered) {
      setError(
        isAr
          ? "يرجى اختيار إجابة واحدة على الأقل للمتابعة."
          : "Please select an option to continue.",
      );
      return;
    }

    setError(null);
    setBusy(true);

    let activeToken = sessionToken;
    if (!activeToken) {
      const started = await startDiagnosticSessionAction({
        initialSegment: segment ?? undefined,
      });
      if (started.ok && started.sessionToken) {
        activeToken = started.sessionToken;
        setSessionToken(activeToken);
      }
    }

    if (isLastStep && segment && activeToken) {
      const result = await completeDiagnosticAction({
        sessionToken: activeToken,
        segment,
        answers,
      });
      setBusy(false);
      if (result.ok && result.shareToken) {
        try {
          window.localStorage.removeItem(STORAGE_KEY);
        } catch {
          // ignore
        }
        router.push(`/diagnose/report/${result.shareToken}`);
        return;
      }
      setError(result.error ?? (isAr ? "تعذر إنشاء التقرير." : "Failed to generate report."));
      return;
    }

    const nextStep = safeStep + 1;
    if (activeToken) {
      void saveDiagnosticProgressAction({
        sessionToken: activeToken,
        segment,
        currentStep: nextStep,
        answers,
        questionCode: currentQ.code,
      });
    }
    setStep(nextStep);
    setBusy(false);
  };

  if (initializing) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center justify-center rounded-3xl border border-navy/10 bg-white p-10 text-center shadow-sm">
        <Loader2 className="h-7 w-7 animate-spin text-navy" aria-hidden="true" />
        <p className="mt-3 text-sm text-muted-foreground">
          {isAr ? "جاري تجهيز التشخيص المخصص..." : "Preparing your diagnostic..."}
        </p>
      </div>
    );
  }

  if (!currentQ) {
    return null;
  }

  const progressPct = Math.min(100, Math.round(((safeStep + 1) / Math.max(totalSteps, 1)) * 100));

  return (
    <div className="mx-auto w-full max-w-2xl">
      {/* Progress */}
      <div className="mb-5 flex items-center justify-between gap-3 text-xs font-medium text-navy/70">
        <span>
          {isAr
            ? `السؤال ${safeStep + 1} من ${totalSteps}`
            : `Question ${safeStep + 1} of ${totalSteps}`}
        </span>
        <div className="flex items-center gap-3">
          <span>{progressPct}%</span>
          {safeStep > 0 ? (
            <button
              type="button"
              onClick={() => void resetJourney()}
              disabled={busy}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-navy/60 hover:text-navy"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>{isAr ? "إعادة البدء" : "Restart"}</span>
            </button>
          ) : null}
        </div>
      </div>

      <div className="mb-6 h-2 w-full overflow-hidden rounded-full bg-navy/10">
        <div
          className="h-full rounded-full bg-lime transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Card */}
      <section className="rounded-3xl border border-navy/10 bg-white p-5 shadow-sm sm:p-8">
        <h2 className="text-xl font-bold leading-snug text-navy sm:text-2xl">
          {isAr ? currentQ.titleAr : currentQ.titleEn}
        </h2>
        {(isAr ? currentQ.helperAr : currentQ.helperEn) ? (
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {isAr ? currentQ.helperAr : currentQ.helperEn}
          </p>
        ) : null}

        {currentQ.inputType === "TEXT" ? (
          <textarea
            value={typeof currentVal === "string" ? currentVal : ""}
            onChange={(e) => toggleSingle(currentQ.code, e.target.value)}
            rows={4}
            placeholder={isAr ? "اكتب إجابتك هنا..." : "Type your answer here..."}
            className="mt-5 w-full rounded-2xl border border-navy/15 bg-mist/30 p-4 text-sm text-navy outline-none focus:border-navy"
          />
        ) : (
          <div className="mt-6 grid gap-3">
            {currentQ.options.map((opt) => {
              const selected =
                currentQ.inputType === "MULTI"
                  ? Array.isArray(currentVal) && currentVal.includes(opt.value)
                  : currentVal === opt.value;

              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    currentQ.inputType === "MULTI"
                      ? toggleMulti(currentQ.code, opt.value)
                      : toggleSingle(currentQ.code, opt.value)
                  }
                  aria-pressed={selected}
                  className={cn(
                    "flex min-h-[54px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-start text-sm font-medium transition-colors",
                    selected
                      ? "border-navy bg-navy text-mist"
                      : "border-navy/15 bg-white text-navy hover:border-navy/40 hover:bg-mist/40",
                  )}
                >
                  <span className="leading-snug">
                    {isAr ? opt.labelAr : opt.labelEn}
                  </span>
                  <span
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border",
                      selected
                        ? "border-lime bg-lime text-navy"
                        : "border-navy/20 bg-transparent",
                    )}
                    aria-hidden="true"
                  >
                    {selected ? <Check className="h-3.5 w-3.5" /> : null}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {error ? (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            {error}
          </p>
        ) : null}

        <div className="mt-7 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={safeStep === 0 || busy}
            onClick={() => {
              setError(null);
              setStep((s) => Math.max(0, s - 1));
            }}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-navy/15 px-4 text-sm font-semibold text-navy disabled:opacity-40"
          >
            <PrevIcon className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? "السابق" : "Previous"}</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleNext()}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-lime px-6 text-sm font-bold text-navy shadow-sm hover:opacity-95 disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : null}
            <span>
              {isLastStep
                ? isAr
                  ? "إنشاء تقريري المخصص"
                  : "Generate My Report"
                : isAr
                  ? "التالي"
                  : "Next"}
            </span>
            {!busy ? <NextIcon className="h-4 w-4" aria-hidden="true" /> : null}
          </button>
        </div>

        <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-navy/60" aria-hidden="true" />
          <span>
            {isAr
              ? "لا يتطلب تسجيل حساب للحصول على التقرير الأولي، ويمكنك استكمال الجلسة لاحقاً."
              : "No account required to view your initial report. Progress saves automatically."}
          </span>
        </p>
      </section>
    </div>
  );
}
