"use client";

import { RefreshCw, WifiOff } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-navy px-6 py-12 text-center text-mist">
      <Logo surface="dark" className="max-h-12" priority />
      <div className="mt-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-mist/10 text-lime">
        <WifiOff className="h-7 w-7" aria-hidden="true" />
      </div>
      <h1 className="mt-5 text-2xl font-bold">لا يوجد اتصال بالإنترنت</h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-mist/75">
        تحقق من الاتصال ثم أعد المحاولة. لا يتم تخزين البيانات الخاصة أو صفحات الإدارة دون اتصال لحماية أمان حسابك، بينما تُحفظ المسودات منخفضة المخاطر محلياً وتُزامن فور عودة الاتصال.
      </p>
      <p className="mt-1 text-xs text-mist/55" dir="ltr">
        You are currently offline. Private and admin data are never cached offline.
      </p>
      <Button
        type="button"
        variant="accent"
        size="lg"
        className="mt-7 min-h-[44px]"
        onClick={() => window.location.reload()}
      >
        <RefreshCw className="h-4 w-4" aria-hidden="true" />
        <span>إعادة المحاولة / Retry</span>
      </Button>
    </main>
  );
}
