"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CloudOff,
  Loader2,
  RefreshCw,
  SignalLow,
  Trash2,
  X,
} from "lucide-react";
import {
  applyDataSaverAttribute,
  deleteOfflineDraft,
  detectNetworkQuality,
  getDataSaverEnabled,
  getNetworkConnection,
  listOfflineDrafts,
  onOfflineChange,
  syncOfflineDrafts,
  type NetworkQuality,
  type OfflineDraftItem,
  type OfflineDraftStatus,
} from "@/lib/offline/store";

const STATUS_LABELS: Record<OfflineDraftStatus, { ar: string; en: string }> = {
  saved_local: { ar: "محفوظ على الجهاز", en: "Saved on this device" },
  waiting: { ar: "بانتظار الاتصال", en: "Waiting for connection" },
  syncing: { ar: "جاري المزامنة...", en: "Synchronizing..." },
  synced: { ar: "تمت المزامنة", en: "Successfully synchronized" },
  failed: { ar: "فشلت المزامنة", en: "Synchronization failed" },
  needs_review: { ar: "يتطلب مراجعة", en: "Requires review" },
};

export function NetworkStatusBar({ isAr }: { isAr: boolean }) {
  const [quality, setQuality] = useState<NetworkQuality>("online");
  const [drafts, setDrafts] = useState<OfflineDraftItem[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const refreshDrafts = useCallback(async () => {
    const items = await listOfflineDrafts();
    setDrafts(items);
  }, []);

  const handleSync = useCallback(async () => {
    if (syncing) return;
    setSyncing(true);
    setFeedback(null);
    const result = await syncOfflineDrafts();
    await refreshDrafts();
    setSyncing(false);

    if (result.requiresAuth) {
      setFeedback(
        isAr
          ? "يرجى تسجيل الدخول لإتمام مزامنة المسودات المحفوظة."
          : "Please sign in to synchronize saved drafts.",
      );
      return;
    }
    if (result.synced > 0) {
      setFeedback(
        isAr
          ? `تمت مزامنة ${result.synced} مسودة بنجاح.`
          : `Synchronized ${result.synced} draft(s).`,
      );
    } else if (result.failed > 0 || result.needsReview > 0) {
      setFeedback(
        isAr
          ? `تعذرت مزامنة ${result.failed + result.needsReview} عنصر، يرجى المراجعة.`
          : `${result.failed + result.needsReview} item(s) require attention.`,
      );
    }
  }, [isAr, refreshDrafts, syncing]);

  useEffect(() => {
    applyDataSaverAttribute(getDataSaverEnabled());

    const updateQuality = () => {
      const next = detectNetworkQuality();
      setQuality(next);
      if (next !== "offline") {
        void listOfflineDrafts().then((items) => {
          setDrafts(items);
          const hasPending = items.some(
            (i) => i.status === "saved_local" || i.status === "waiting",
          );
          if (hasPending) {
            void syncOfflineDrafts().then(() => refreshDrafts());
          }
        });
      }
    };

    updateQuality();
    void refreshDrafts();

    window.addEventListener("online", updateQuality);
    window.addEventListener("offline", updateQuality);

    const conn = getNetworkConnection();
    conn?.addEventListener?.("change", updateQuality);

    const unsub = onOfflineChange(() => {
      void refreshDrafts();
    });

    return () => {
      window.removeEventListener("online", updateQuality);
      window.removeEventListener("offline", updateQuality);
      conn?.removeEventListener?.("change", updateQuality);
      unsub();
    };
  }, [refreshDrafts]);

  const unsyncedCount = drafts.filter((d) => d.status !== "synced").length;
  const shouldShow =
    quality !== "online" || unsyncedCount > 0 || syncing || Boolean(feedback);

  if (!shouldShow && !drawerOpen) return null;

  return (
    <>
      <div
        role="status"
        aria-live="polite"
        className="fixed bottom-20 start-4 z-40 flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full border border-navy/15 bg-navy/95 px-3 py-1.5 text-[11px] font-medium text-mist shadow-lg backdrop-blur md:bottom-4 print:hidden"
      >
        {quality === "offline" ? (
          <>
            <CloudOff className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
            <span>{isAr ? "لا يوجد اتصال" : "Offline"}</span>
          </>
        ) : quality === "weak" ? (
          <>
            <SignalLow className="h-3.5 w-3.5 shrink-0 text-lime" aria-hidden="true" />
            <span>{isAr ? "اتصال ضعيف" : "Weak Connection"}</span>
          </>
        ) : syncing ? (
          <>
            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-lime" aria-hidden="true" />
            <span>{isAr ? "جاري المزامنة" : "Synchronizing"}</span>
          </>
        ) : unsyncedCount > 0 ? (
          <>
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
            <span>
              {isAr
                ? `${unsyncedCount} مسودة بانتظار المزامنة`
                : `${unsyncedCount} draft(s) pending`}
            </span>
          </>
        ) : (
          <>
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-lime" aria-hidden="true" />
            <span>{feedback}</span>
          </>
        )}

        {drafts.length > 0 ? (
          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            className="ms-1 rounded-full bg-mist/15 px-2 py-0.5 text-[10px] font-semibold text-mist hover:bg-mist/25"
          >
            {isAr ? "إدارة" : "Manage"}
          </button>
        ) : null}

        {quality !== "offline" && unsyncedCount > 0 ? (
          <button
            type="button"
            disabled={syncing}
            onClick={() => void handleSync()}
            className="inline-flex items-center gap-1 rounded-full bg-lime px-2 py-0.5 text-[10px] font-bold text-navy disabled:opacity-60"
          >
            <RefreshCw className={syncing ? "h-3 w-3 animate-spin" : "h-3 w-3"} aria-hidden="true" />
            <span>{isAr ? "مزامنة" : "Sync"}</span>
          </button>
        ) : null}
      </div>

      {drawerOpen ? (
        <div
          role="dialog"
          aria-modal="false"
          aria-label={isAr ? "قائمة المسودات المحلية" : "Offline Drafts Queue"}
          className="fixed bottom-32 start-4 z-50 w-[min(92vw,360px)] rounded-2xl border border-navy/15 bg-white p-4 text-navy shadow-2xl md:bottom-14 print:hidden"
        >
          <div className="flex items-center justify-between gap-2 border-b border-navy/10 pb-2">
            <div>
              <h2 className="text-sm font-bold">
                {isAr ? "المسودات المحلية" : "Local Draft Queue"}
              </h2>
              <p className="text-[11px] text-muted-foreground">
                {isAr
                  ? "مسودات منخفضة المخاطر فقط — المدفوعات والاعتمادات تتطلب اتصالاً مباشراً."
                  : "Low-risk drafts only. Payments & approvals require live server confirmation."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label={isAr ? "إغلاق" : "Close"}
              className="rounded-lg p-1 text-navy/60 hover:bg-navy/5"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <ul className="mt-3 max-h-60 space-y-2 overflow-y-auto">
            {drafts.map((item) => {
              const label = STATUS_LABELS[item.status];
              return (
                <li
                  key={item.id}
                  className="rounded-xl border border-navy/10 bg-mist/40 p-2.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-navy">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {isAr ? label.ar : label.en}
                        {item.serverRef ? ` · ${item.serverRef}` : ""}
                      </p>
                      {item.lastError ? (
                        <p className="mt-0.5 text-[10px] text-red-600">
                          {item.lastError}
                        </p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteOfflineDraft(item.id)}
                      aria-label={isAr ? "حذف المسودة" : "Delete draft"}
                      className="rounded-lg p-1 text-navy/50 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          {feedback ? (
            <p className="mt-2 rounded-lg bg-navy/5 px-2.5 py-1.5 text-[11px] text-navy">
              {feedback}
            </p>
          ) : null}

          <div className="mt-3 flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={syncing || quality === "offline" || unsyncedCount === 0}
              onClick={() => void handleSync()}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-navy px-3 text-xs font-semibold text-lime disabled:opacity-50"
            >
              <RefreshCw
                className={syncing ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"}
                aria-hidden="true"
              />
              <span>{isAr ? "مزامنة الآن" : "Sync Now"}</span>
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
