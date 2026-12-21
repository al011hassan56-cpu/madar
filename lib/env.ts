import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().url("DATABASE_URL لازم يكون رابط صحيح"),
  APP_URL: z.string().url("APP_URL لازم يكون رابط صحيح"),
  SESSION_SECRET: z
    .string()
    .min(32, "SESSION_SECRET لازم يكون 32 حرف على الأقل"),
  DEFAULT_LOCALE: z.enum(["ar", "en"]).default("ar"),
});

function loadEnv() {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `- ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`متغيرات البيئة غير صحيحة:\n${details}`);
  }
  return parsed.data;
}

export const env = loadEnv();
