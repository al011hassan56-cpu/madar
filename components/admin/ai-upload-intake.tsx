"use client";

import { useActionState, useRef, useState } from "react";
import {
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Loader2,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import {
  analyzeAiOrderAction,
  type AiActionState,
} from "@/server/actions/ai-orders";

const INITIAL: AiActionState = { ok: false };
const MAX_FILES = 6;
const ACCEPT_EXT = ".pdf,.xlsx,.docx,.jpg,.jpeg,.png,.webp";

function fileIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.endsWith(".xlsx")) return FileSpreadsheet;
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".png") || lower.endsWith(".webp")) {
    return ImageIcon;
  }
  return FileText;
}

export function AiUploadIntake({
  locale,
  hasLlmKey,
  activeEngineName,
}: {
  locale: Locale;
  hasLlmKey: boolean;
  activeEngineName: string;
}) {
  const isAr = locale === "ar";
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [promptNote, setPromptNote] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [state, action, pending] = useActionState(analyzeAiOrderAction, INITIAL);

  const syncInputFiles = (next: File[]) => {
    setFiles(next);
    if (inputRef.current && typeof DataTransfer !== "undefined") {
      const dt = new DataTransfer();
      next.forEach((f) => dt.items.add(f));
      inputRef.current.files = dt.files;
    }
  };

  const addFiles = (incoming: FileList | null) => {
    if (!incoming) return;
    setLocalError(null);
    const merged = [...files];
    for (const f of Array.from(incoming)) {
      if (merged.length >= MAX_FILES) {
        setLocalError(
          isAr
            ? `الحد الأقصى ${MAX_FILES} ملفات لكل عملية تحليل.`
            : `Maximum ${MAX_FILES} files per intake.`,
        );
        break;
      }
      if (f.size > 4 * 1024 * 1024) {
        setLocalError(
          isAr
            ? `الملف "${f.name}" أكبر من 4 ميجابايت.`
            : `File "${f.name}" exceeds 4 MB.`,
        );
        continue;
      }
      if (!merged.some((m) => m.name === f.name && m.size === f.size)) {
        merged.push(f);
      }
    }
    syncInputFiles(merged);
  };

  const removeFile = (idx: number) => {
    const next = files.filter((_, i) => i !== idx);
    syncInputFiles(next);
  };

  return (
    <form action={action} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-navy/10 bg-mist/50 px-4 py-2.5 text-xs">
        <span className="inline-flex items-center gap-2 font-semibold text-navy">
          <Sparkles className="h-4 w-4 text-navy" aria-hidden="true" />
          {isAr ? `المحرك النشط: ${activeEngineName}` : `Active Engine: ${activeEngineName}`}
        </span>
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 font-semibold",
            hasLlmKey
              ? "bg-lime text-navy"
              : "bg-amber-100 text-amber-900",
          )}
        >
          {hasLlmKey
            ? isAr
              ? "استخراج ذكي متعدد الوسائط مفعّل"
              : "Multimodal AI Active"
            : isAr
              ? "محلل محلي للملفات النصية (بدون مفتاح AI)"
              : "Local text parser (no LLM key)"}
        </span>
      </div>

      {/* Drag & Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={cn(
          "cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition-colors sm:p-8",
          dragging
            ? "border-lime bg-lime/15"
            : "border-navy/20 bg-mist/30 hover:border-navy/40 hover:bg-mist/60",
        )}
      >
        <input
          ref={inputRef}
          name="files"
          type="file"
          multiple
          accept={ACCEPT_EXT}
          onChange={(e) => addFiles(e.target.files)}
          className="sr-only"
          disabled={pending}
        />
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-navy text-lime">
          <UploadCloud className="h-6 w-6" aria-hidden="true" />
        </span>
        <h3 className="mt-3 text-sm font-bold text-navy sm:text-base">
          {isAr
            ? "اسحب وأفلت ملفات الأوردر هنا أو اضغط للاختيار"
            : "Drag & drop order files here, or click to browse"}
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          PDF · Excel (XLSX) · Word (DOCX) · Images (JPG / PNG / WebP) —{" "}
          {isAr ? `حتى ${MAX_FILES} ملفات (4MB للملف)` : `up to ${MAX_FILES} files (4MB each)`}
        </p>
      </div>

      {/* Selected Files List */}
      {files.length > 0 ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {files.map((file, idx) => {
            const Icon = fileIcon(file.name);
            return (
              <li
                key={`${file.name}-${idx}`}
                className="flex items-center justify-between gap-2 rounded-xl border border-navy/10 bg-white px-3 py-2.5 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0 text-navy" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-navy">{file.name}</p>
                    <p className="text-[11px] text-muted-foreground" dir="ltr">
                      {Math.max(1, Math.round(file.size / 1024))} KB
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => removeFile(idx)}
                  aria-label={isAr ? "إزالة الملف" : "Remove file"}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-navy/60 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}

      {/* Extra Description / Prompt */}
      <div className="space-y-1.5">
        <label
          htmlFor="ai-prompt-note"
          className="block text-sm font-semibold text-navy"
        >
          {isAr
            ? "وصف إضافي أو توجيه للذكاء الاصطناعي"
            : "Additional description or AI instruction"}
        </label>
        <textarea
          id="ai-prompt-note"
          name="promptNote"
          rows={4}
          maxLength={4000}
          value={promptNote}
          onChange={(e) => setPromptNote(e.target.value)}
          disabled={pending}
          placeholder={
            isAr
              ? 'مثال: استخرج بيانات الأوردر من الملفات المرفقة، وجهزه للإضافة على منصة MADAR.\nيمكنك أيضاً لصق نص عرض السعر هنا مباشرةً.'
              : "Example: Extract all order details from the attached files and prepare it for MADAR."
          }
          className="w-full rounded-xl border border-navy/20 bg-white px-3.5 py-2.5 text-sm text-navy outline-none focus:border-navy focus:ring-2 focus:ring-lime"
        />
      </div>

      {(localError || state.error) ? (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
        >
          {localError ?? state.error}
        </p>
      ) : null}

      {pending ? (
        <div className="flex items-center gap-3 rounded-xl border border-lime bg-navy px-4 py-3 text-xs text-mist">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-lime" aria-hidden="true" />
          <p className="font-medium">
            {isAr
              ? "جارٍ فحص الملفات ← استخراج النصوص ← تحليل البيانات بواسطة MADAR AI ← تجهيز المراجعة الذكية..."
              : "Scanning files → extracting content → analyzing via MADAR AI → preparing review..."}
          </p>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          type="submit"
          variant="accent"
          size="lg"
          disabled={pending}
          className="min-h-[48px] w-full font-bold sm:w-auto"
        >
          {pending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>{isAr ? "جارٍ التحليل..." : "Analyzing..."}</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>
                {isAr ? "تحليل وتجهيز الأوردر بالذكاء الاصطناعي" : "Analyze with MADAR AI"}
              </span>
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
