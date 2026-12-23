"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import {
  BookOpenText,
  Check,
  Copy,
  Plus,
  Search,
  ShieldCheck,
  Star,
} from "lucide-react";
import { TerminologyInlineTray } from "@/components/admin/terminology-inline-tray";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n/config";
import {
  filterTermsByQuery,
  suggestTermsForContext,
  type BusinessTerm,
} from "@/lib/terminology";
import { cn } from "@/lib/utils";
import { toggleTerminologyFavoriteAction } from "@/server/actions/terminology";

export function TerminologyAssistant({
  locale,
  initialFavoriteIds,
}: {
  locale: Locale;
  initialFavoriteIds: string[];
}) {
  const isAr = locale === "ar";
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState("");
  const [editorDir, setEditorDir] = useState<"rtl" | "ltr">(
    isAr ? "rtl" : "ltr",
  );
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"all" | "suggested" | "favorites">("all");
  const [favoriteIds, setFavoriteIds] = useState<string[]>(initialFavoriteIds);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [insertedId, setInsertedId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const suggestions = useMemo(() => suggestTermsForContext(draft, 10), [draft]);

  const displayedTerms = useMemo(() => {
    const base =
      tab === "suggested"
        ? suggestions.map((s) => s.term)
        : tab === "favorites"
          ? filterTermsByQuery(search).filter((t) => favoriteIds.includes(t.id))
          : filterTermsByQuery(search);

    if (tab === "suggested" && search.trim().length > 0) {
      const q = search.trim().toLowerCase();
      return base.filter(
        (t) =>
          t.termEn.toLowerCase().includes(q) ||
          t.termAr.includes(search.trim()) ||
          t.definitionAr.includes(search.trim()) ||
          t.definitionEn.toLowerCase().includes(q),
      );
    }
    return base;
  }, [tab, search, suggestions, favoriteIds]);

  function handleInsert(term: BusinessTerm) {
    const snippet = editorDir === "ltr" ? term.termEn : `${term.termAr} (${term.termEn})`;
    const el = editorRef.current;

    if (!el) {
      setDraft((prev) => (prev.trim().length === 0 ? snippet : `${prev} ${snippet}`));
      return;
    }

    const start = el.selectionStart ?? draft.length;
    const end = el.selectionEnd ?? draft.length;
    const before = draft.slice(0, start);
    const after = draft.slice(end);
    const needsLeadingSpace = before.length > 0 && !/\s$/.test(before);
    const needsTrailingSpace = after.length > 0 && !/^\s/.test(after);
    const inserted = `${needsLeadingSpace ? " " : ""}${snippet}${needsTrailingSpace ? " " : ""}`;
    const next = before + inserted + after;

    setDraft(next);
    setInsertedId(term.id);
    setTimeout(() => setInsertedId((prev) => (prev === term.id ? null : prev)), 1500);

    requestAnimationFrame(() => {
      el.focus();
      const cursor = before.length + inserted.length;
      el.setSelectionRange(cursor, cursor);
    });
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

  function handleToggleFavorite(termId: string) {
    const wasFav = favoriteIds.includes(termId);
    setFavoriteIds((prev) =>
      wasFav ? prev.filter((id) => id !== termId) : [...prev, termId],
    );
    startTransition(async () => {
      const res = await toggleTerminologyFavoriteAction(termId);
      if (!res.ok) {
        setFavoriteIds((prev) =>
          wasFav ? [...prev, termId] : prev.filter((id) => id !== termId),
        );
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl bg-navy p-5 text-mist sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-lime/40 bg-lime/10 px-3 py-1 text-[11px] font-bold text-lime">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>CEO Only · SUPER_ADMIN</span>
            </div>
            <h1 className="text-2xl font-bold sm:text-3xl">
              Business Terminology Assistant
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-mist/80 sm:text-sm">
              {isAr
                ? "مساعد ذكي لمطابقة المصطلحات العلمية والتجارية لنموذج عمل مدار أثناء الكتابة. يعمل محلياً بالكامل دون إرسال أي نص لخدمات خارجية."
                : "Smart local terminology assistant for MADAR's business model. Runs 100% locally without sending any text to external services."}
            </p>
          </div>
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-mist/10 text-lime">
            <BookOpenText className="h-6 w-6" aria-hidden="true" />
          </span>
        </div>
      </div>

      {/* Live Strategic Writing Editor */}
      <section className="space-y-3 rounded-2xl border border-navy/10 bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="ceo-editor" className="text-sm font-bold text-navy">
            {isAr
              ? "محرر المحتوى الاستراتيجي (اقتراحات فورية أثناء الكتابة)"
              : "Strategic Content Editor (Live Contextual Suggestions)"}
          </label>
          <div className="flex items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setEditorDir("rtl")}
              className={cn(
                "rounded-md px-2.5 py-1 font-semibold",
                editorDir === "rtl"
                  ? "bg-navy text-lime"
                  : "border border-navy/15 text-navy",
              )}
            >
              RTL
            </button>
            <button
              type="button"
              onClick={() => setEditorDir("ltr")}
              className={cn(
                "rounded-md px-2.5 py-1 font-semibold",
                editorDir === "ltr"
                  ? "bg-navy text-lime"
                  : "border border-navy/15 text-navy",
              )}
            >
              LTR
            </button>
          </div>
        </div>

        <textarea
          ref={editorRef}
          id="ceo-editor"
          rows={5}
          dir={editorDir}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            isAr
              ? "اكتب وصفاً استراتيجياً أو منشوراً أو عرضاً للمصانع والبراندات... ستظهر الاقتراحات المرتبطة بالسياق أسفل المحرر تلقائياً."
              : "Write a strategic brief, pitch, or announcement... Contextually matched terms will appear below automatically."
          }
          className="w-full rounded-xl border border-navy/20 bg-white p-3.5 text-base leading-relaxed text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime sm:text-sm"
        />

        <TerminologyInlineTray
          text={draft}
          locale={locale}
          onInsert={handleInsert}
        />
      </section>

      {/* Search & Filter Tabs */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-md">
            <Search
              className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isAr ? "ابحث في قاموس المصطلحات..." : "Search terminology..."
              }
              aria-label="Search Terminology"
              className="min-h-[44px] w-full rounded-xl border border-navy/20 bg-white py-2 pe-3 ps-9 text-base text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime sm:text-sm"
            />
          </div>

          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {(
              [
                { key: "all", label: isAr ? "الكل (10)" : "All (10)" },
                {
                  key: "suggested",
                  label: isAr
                    ? `المقترحة (${suggestions.length})`
                    : `Suggested (${suggestions.length})`,
                },
                {
                  key: "favorites",
                  label: isAr
                    ? `المفضلة (${favoriteIds.length})`
                    : `Favorites (${favoriteIds.length})`,
                },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={cn(
                  "min-h-[40px] shrink-0 rounded-full px-4 text-xs font-semibold transition-colors",
                  tab === item.key
                    ? "bg-navy text-lime"
                    : "border border-navy/15 bg-white text-navy hover:bg-navy/5",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Terms Grid */}
        {displayedTerms.length === 0 ? (
          <div className="rounded-xl border border-dashed border-navy/20 bg-white p-10 text-center text-sm text-muted-foreground">
            {tab === "suggested"
              ? isAr
                ? "اكتب في المحرر أعلاه للحصول على اقتراحات مرتبطة بالسياق."
                : "Start typing in the editor above to receive contextual suggestions."
              : tab === "favorites"
                ? isAr
                  ? "لا توجد مصطلحات مفضلة بعد. اضغط على النجمة لحفظ أي مصطلح."
                  : "No favorite terms yet. Tap the star icon on any term to save it."
                : isAr
                  ? "لا توجد مصطلحات مطابقة للبحث."
                  : "No matching terms found."}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {displayedTerms.map((term) => {
              const isFav = favoriteIds.includes(term.id);
              const isCopied = copiedId === term.id;
              const isInserted = insertedId === term.id;

              return (
                <article
                  key={term.id}
                  className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-navy/10 bg-white p-5 transition-shadow hover:shadow-md"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="text-base font-bold text-navy" dir="ltr">
                          {term.termEn}
                        </h2>
                        <p className="mt-0.5 text-sm font-semibold text-navy/85">
                          {term.termAr}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleFavorite(term.id)}
                        aria-label={
                          isFav
                            ? isAr
                              ? "إزالة من المفضلة"
                              : "Remove from favorites"
                            : isAr
                              ? "إضافة للمفضلة"
                              : "Add to favorites"
                        }
                        className={cn(
                          "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors",
                          isFav
                            ? "border-lime bg-lime text-navy"
                            : "border-navy/15 text-muted-foreground hover:bg-navy/5 hover:text-navy",
                        )}
                      >
                        <Star
                          className={cn("h-4 w-4", isFav && "fill-current")}
                          aria-hidden="true"
                        />
                      </button>
                    </div>

                    <div className="space-y-2 rounded-xl bg-mist/50 p-3 text-xs leading-relaxed">
                      <p className="text-navy" dir="rtl">
                        <span className="font-bold">التعريف: </span>
                        {term.definitionAr}
                      </p>
                      <p className="border-t border-navy/10 pt-2 text-muted-foreground" dir="ltr">
                        <span className="font-semibold text-navy">EN: </span>
                        {term.definitionEn}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      className="min-h-[42px] text-xs"
                      onClick={() => handleInsert(term)}
                    >
                      {isInserted ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isAr ? "تم الإدراج" : "Inserted"}</span>
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isAr ? "إدراج في المحرر" : "Insert into Editor"}</span>
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-[42px] text-xs"
                      onClick={() => void handleCopy(term)}
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isAr ? "تم النسخ ✓" : "Copied ✓"}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isAr ? "نسخ المصطلح" : "Copy Term"}</span>
                        </>
                      )}
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
