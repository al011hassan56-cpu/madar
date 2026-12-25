"use client";

import { useEffect, useState } from "react";
import { Gauge } from "lucide-react";
import {
  applyDataSaverAttribute,
  getDataSaverEnabled,
  onOfflineChange,
  setDataSaverEnabled,
} from "@/lib/offline/store";

export function DataSaverToggle({ isAr }: { isAr: boolean }) {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const initial = getDataSaverEnabled();
    setEnabled(initial);
    applyDataSaverAttribute(initial);
    return onOfflineChange(() => {
      setEnabled(getDataSaverEnabled());
    });
  }, []);

  const toggle = () => {
    const next = !enabled;
    setEnabled(next);
    setDataSaverEnabled(next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={enabled}
      className={
        enabled
          ? "inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-lime/60 bg-lime/15 px-3 text-[11px] font-semibold text-lime transition-colors"
          : "inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-mist/20 bg-mist/5 px-3 text-[11px] font-medium text-mist/80 transition-colors hover:bg-mist/10 hover:text-mist"
      }
    >
      <Gauge className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>
        {isAr
          ? enabled
            ? "توفير الإنترنت: مفعّل"
            : "توفير الإنترنت: إيقاف"
          : enabled
            ? "Data Saver: On"
            : "Data Saver: Off"}
      </span>
    </button>
  );
}
