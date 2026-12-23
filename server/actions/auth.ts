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
import { loginSchema, registerSchema } from "@/lib/validation";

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
