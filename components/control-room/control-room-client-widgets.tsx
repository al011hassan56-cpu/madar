"use client";

import { useActionState, useState, useTransition } from "react";
import { Bot, Loader2, Printer, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n/config";
import {
  askOrderControlRoomAiAction,
  createSupportTicketAction,
  respondDecisionRequestAction,
  type CrActionState,
  type OrderAiAnswer,
} from "@/server/actions/control-room";

const INIT: CrActionState = { ok: false };

export function ClientDecisionActions({
  decisionId,
  orderId,
  locale,
}: {
  decisionId: string;
  orderId: string;
  locale: Locale;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(respondDecisionRequestAction, INIT);

  return (
    <form action={action} className="space-y-2 border-t border-navy/10 pt-3 text-xs">
      <input type="hidden" name="decisionId" value={decisionId} />
      <input type="hidden" name="orderId" value={orderId} />
      <input
        name="clientNote"
        placeholder={isAr ? "ملاحظة أو استفسار (اختياري)" : "Note or question (optional)"}
        className="h-9 w-full rounded-lg border border-navy/20 bg-white px-3 text-navy"
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" name="status" value="APPROVED" variant="accent" size="sm" className="font-bold" disabled={pending}>
          {isAr ? "موافقة" : "Approve"}
        </Button>
        <Button type="submit" name="status" value="CLARIFICATION_REQUESTED" variant="outline" size="sm" disabled={pending}>
          {isAr ? "طلب توضيح" : "Request Clarification"}
        </Button>
        <Button type="submit" name="status" value="REJECTED" variant="ghost" size="sm" className="text-red-700" disabled={pending}>
          {isAr ? "رفض" : "Reject"}
        </Button>
      </div>
      {state.error ? <p className="font-medium text-red-700">{state.error}</p> : null}
      {state.success ? <p className="font-semibold text-emerald-800">{state.success}</p> : null}
    </form>
  );
}

export function ClientSupportTicketForm({
  orderId,
  locale,
}: {
  orderId: string;
  locale: Locale;
}) {
  const isAr = locale === "ar";
  const [state, action, pending] = useActionState(createSupportTicketAction, INIT);

  return (
    <form action={action} className="grid gap-2.5 text-xs sm:grid-cols-3">
      <input type="hidden" name="orderId" value={orderId} />
      <input name="subject" required placeholder={isAr ? "موضوع التذكرة أو الاستفسار *" : "Subject *"} className="h-9 rounded-lg border border-navy/20 bg-white px-3 sm:col-span-2" />
      <select name="priority" defaultValue="NORMAL" className="h-9 rounded-lg border border-navy/20 bg-white px-3">
        <option value="NORMAL">{isAr ? "عادي" : "Normal"}</option>
        <option value="HIGH">{isAr ? "أولوية عالية" : "High"}</option>
        <option value="URGENT">{isAr ? "تصعيد عاجل للإدارة" : "Urgent Escalation"}</option>
      </select>
      <textarea name="message" required rows={2} placeholder={isAr ? "اكتب تفاصيل الاستفسار أو المشكلة *" : "Details *"} className="rounded-lg border border-navy/20 bg-white px-3 py-2 sm:col-span-3" />
      <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-3">
        <div>
          {state.error ? <p className="font-medium text-red-700">{state.error}</p> : null}
          {state.success ? <p className="font-semibold text-emerald-800">{state.success}</p> : null}
        </div>
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          <span>{isAr ? "إرسال تذكرة دعم" : "Submit Ticket"}</span>
        </Button>
      </div>
    </form>
  );
}

const AI_PROMPTS_AR = [
  "أوردري وصل لفين؟",
  "الخامات وصلت؟",
  "كام قطعة اتنفذت؟",
  "إيه اللي MADAR عملته في الأوردر؟",
  "هل فيه مشكلة في التصنيع؟",
  "إيه القرارات المطلوبة مني؟",
  "كام التكلفة الفعلية حتى الآن؟",
];

export function AskMadarOrderAi({
  orderId,
  locale,
}: {
  orderId: string;
  locale: Locale;
}) {
  const isAr = locale === "ar";
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<OrderAiAnswer | null>(null);
  const [pending, start] = useTransition();

  const ask = (q: string) => {
    if (!q.trim()) return;
    setQuestion(q);
    start(async () => {
      setAnswer(await askOrderControlRoomAiAction(orderId, q, locale));
    });
  };

  return (
    <section className="space-y-4 rounded-2xl bg-navy p-5 text-mist print:hidden">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime text-navy">
          <Bot className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-bold">Ask MADAR AI</h2>
          <p className="text-xs text-mist/75">
            {isAr
              ? "إجابات مباشرة من سجل الأوردر الفعلي فقط — لا يخترع بيانات ولا يعدّل الأوردر."
              : "Answers strictly from real order records — never invents data."}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {AI_PROMPTS_AR.map((p) => (
          <button
            key={p}
            type="button"
            disabled={pending}
            onClick={() => ask(p)}
            className="rounded-full border border-mist/25 bg-mist/10 px-3 py-1 text-[11px] font-medium text-mist hover:border-lime hover:text-lime"
          >
            {p}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(question);
        }}
        className="flex gap-2"
      >
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={isAr ? "اسأل عن أوردرك..." : "Ask about your order..."}
          className="h-10 flex-1 rounded-xl bg-white px-3 text-xs text-navy"
        />
        <Button type="submit" variant="accent" size="sm" disabled={pending || !question.trim()}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
        </Button>
      </form>

      {answer ? (
        answer.ok ? (
          <div className="rounded-xl bg-white p-4 text-xs text-navy space-y-1">
            <p className="text-sm font-semibold">{answer.answer}</p>
            <p className="font-mono text-[10px] text-muted-foreground" dir="ltr">
              Source: {answer.sourceNote}
            </p>
          </div>
        ) : (
          <p className="rounded-lg bg-red-50 p-3 text-xs text-red-800">{answer.error}</p>
        )
      ) : null}
    </section>
  );
}

export function ValueReportPrintButton({ label }: { label: string }) {
  return (
    <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
      <Printer className="h-4 w-4" aria-hidden="true" />
      <span>{label}</span>
    </Button>
  );
}
