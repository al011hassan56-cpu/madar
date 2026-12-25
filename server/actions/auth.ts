"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  createSession,
  destroySession,
  hashPassword,
  isAdminRole,
  verifyPassword,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sanitizeNextPath } from "@/lib/safe-redirect";
import { checkRateLimit, getRequestIp } from "@/lib/security/rate-limit";
import { loginSchema, registerSchema } from "@/lib/validation";
import { logActivity } from "@/server/services/audit.service";

export type AuthActionState = {
  ok: boolean;
  error?: string;
};

export async function loginAction(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة",
    };
  }

  const ip = await getRequestIp();
  const rl = checkRateLimit(
    `login:${ip}:${parsed.data.email.toLowerCase()}`,
    8,
    15 * 60 * 1000,
  );
  if (!rl.allowed) {
    await logActivity({
      userId: null,
      action: "AUTH_RATE_LIMITED",
      entityType: "Auth",
      entityId: ip,
      newValue: { endpoint: "login", retryAfterSec: rl.retryAfterSec },
    });
    return {
      ok: false,
      error: `تم تجاوز عدد المحاولات المسموحة. يرجى الانتظار ${rl.retryAfterSec} ثانية.`,
    };
  }

  const nextTarget = sanitizeNextPath(formData.get("next"));
  let destination = nextTarget ?? "/dashboard";

  try {
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: parsed.data.email },
          { username: parsed.data.email },
        ],
      },
      select: {
        id: true,
        passwordHash: true,
        role: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive || !verifyPassword(parsed.data.password, user.passwordHash)) {
      await logActivity({
        userId: user?.id ?? null,
        action: "AUTH_LOGIN_FAILED",
        entityType: "Auth",
        entityId: ip,
        newValue: { reason: user ? (user.isActive ? "bad_password" : "disabled") : "not_found" },
      });
      return {
        ok: false,
        error: "البريد الإلكتروني أو كلمة المرور غير صحيحة",
      };
    }

    await createSession(user.id);
    if (!nextTarget && isAdminRole(user.role)) {
      destination = "/admin";
    }
  } catch {
    return {
      ok: false,
      error: "تعذر الاتصال بقاعدة البيانات حالياً",
    };
  }

  revalidatePath("/", "layout");
  redirect(destination);
}

export async function registerAction(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة",
    };
  }

  const ip = await getRequestIp();
  const rl = checkRateLimit(`register:${ip}`, 5, 60 * 60 * 1000);
  if (!rl.allowed) {
    return {
      ok: false,
      error: "تم تجاوز الحد المسموح لإنشاء الحسابات مؤقتاً. حاول لاحقاً.",
    };
  }

  try {
    const existing = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true },
    });

    if (existing) {
      return {
        ok: false,
        error: "هذا البريد الإلكتروني مسجّل بالفعل",
      };
    }

    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone,
        passwordHash: hashPassword(parsed.data.password),
        role: "USER",
      },
      select: { id: true },
    });

    await createSession(user.id);
  } catch {
    return {
      ok: false,
      error: "تعذر إنشاء الحساب حالياً",
    };
  }

  const nextTarget = sanitizeNextPath(formData.get("next"));
  revalidatePath("/", "layout");
  redirect(nextTarget ?? "/dashboard");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  revalidatePath("/", "layout");
  redirect("/");
}
