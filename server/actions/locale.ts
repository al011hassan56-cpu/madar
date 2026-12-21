"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { LOCALE_COOKIE } from "@/lib/i18n/config";

const setLocaleSchema = z.object({
  locale: z.enum(["ar", "en"]),
});

export type SetLocaleResult = { ok: true } | { ok: false; error: string };

export async function setLocaleAction(input: unknown): Promise<SetLocaleResult> {
  const parsed = setLocaleSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "اللغة المطلوبة غير مدعومة" };
  }

  const store = await cookies();
  store.set(LOCALE_COOKIE, parsed.data.locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    httpOnly: false,
  });

  revalidatePath("/", "layout");
  return { ok: true };
}
