"use client";

import { useEffect, useState } from "react";
import { Download, RefreshCw, X } from "lucide-react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISS_KEY = "madar-pwa-install-dismissed";

export function PwaRegister() {
  const [installEvent, setInstallEvent] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      setDismissed(sessionStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      setDismissed(false);
    }

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as { standalone?: boolean }).standalone === true;

    const onBeforeInstall = (e: Event) => {
      if (isStandalone) return;
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);

    if ("serviceWorker" in navigator) {
      let refreshing = false;
      const onControllerChange = () => {
        if (refreshing) return;
        refreshing = true;
        window.location.reload();
      };
      navigator.serviceWorker.addEventListener(
        "controllerchange",
        onControllerChange,
      );

      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then((reg) => {
          if (reg.waiting && navigator.serviceWorker.controller) {
            setWaitingWorker(reg.waiting);
          }
          reg.addEventListener("updatefound", () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener("statechange", () => {
              if (
                installing.state === "installed" &&
                navigator.serviceWorker.controller
              ) {
                setWaitingWorker(installing);
              }
            });
          });
        })
        .catch(() => {
          // Silent fallback when service workers are blocked or unsupported.
        });

      return () => {
        window.removeEventListener("beforeinstallprompt", onBeforeInstall);
        navigator.serviceWorker.removeEventListener(
          "controllerchange",
          onControllerChange,
        );
      };
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
    };
  }, []);

  const handleInstall = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === "accepted") {
      setInstallEvent(null);
    }
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore storage errors
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore storage errors
    }
  };

  const handleUpdate = () => {
    if (!waitingWorker) return;
    waitingWorker.postMessage({ type: "SKIP_WAITING" });
  };

  return (
    <>
      {waitingWorker ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-4 bottom-20 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-lime bg-navy px-4 py-3 text-xs text-mist shadow-xl md:bottom-5 print:hidden"
        >
          <span className="font-medium">يتوفر تحديث جديد لتطبيق مدار</span>
          <button
            type="button"
            onClick={handleUpdate}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl bg-lime px-3 font-bold text-navy hover:opacity-90"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>تحديث الآن</span>
          </button>
        </div>
      ) : null}

      {installEvent && !dismissed && !waitingWorker ? (
        <div
          role="region"
          aria-label="تثبيت تطبيق مدار"
          className="fixed inset-x-4 bottom-20 z-40 mx-auto flex max-w-md items-center justify-between gap-2 rounded-2xl border border-navy/15 bg-white px-3.5 py-2.5 shadow-xl md:bottom-5 print:hidden"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/madar_app_icon_192.png"
              alt="مدار"
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 rounded-lg"
            />
            <div className="min-w-0 text-xs">
              <p className="truncate font-bold text-navy">ثبّت تطبيق مدار</p>
              <p className="truncate text-[11px] text-muted-foreground">
                وصول أسرع وتجربة تطبيق كاملة
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => void handleInstall()}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-lime px-3 text-xs font-bold text-navy"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>تثبيت</span>
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="إغلاق"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-navy/60 hover:bg-navy/5"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
