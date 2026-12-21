"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Languages } from "lucide-react";
import { setLocaleAction } from "@/server/actions/locale";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n/config";

type LocaleSwitcherProps = {
  current: Locale;
  label: string;
};

export function LocaleSwitcher({ current, label }: LocaleSwitcherProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const next: Locale = current === "ar" ? "en" : "ar";

  function handleSwitch() {
    startTransition(async () => {
      const result = await setLocaleAction({ locale: next });
      if (result.ok) router.refresh();
    });
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleSwitch}
      disabled={pending}
      aria-label={label}
    >
      <Languages className="h-4 w-4" aria-hidden="true" />
      <span>{label}</span>
    </Button>
  );
}
