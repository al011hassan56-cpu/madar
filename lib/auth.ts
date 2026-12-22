import crypto from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { env } from "@/lib/env";
import {
  isStaffRole,
  roleHasPermission,
  type PermissionKey,
} from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export const SESSION_COOKIE_NAME = "madar_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7;

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
};

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  const salt = parts[0];
  const expectedHex = parts[1];
  if (!salt || !expectedHex) {
    return false;
  }
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (actual.length !== expected.length) {
    return false;
  }
  return crypto.timingSafeEqual(actual, expected);
}

function hashSessionToken(rawToken: string): string {
  return crypto
    .createHmac("sha256", env.SESSION_SECRET)
    .update(rawToken)
    .digest("hex");
}

export async function createSession(userId: string): Promise<void> {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await prisma.session.create({
    data: {
      tokenHash,
      userId,
      expiresAt,
    },
  });

  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    expires: expiresAt,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const rawToken = store.get(SESSION_COOKIE_NAME)?.value;

  if (rawToken) {
    const tokenHash = hashSessionToken(rawToken);
    try {
      await prisma.session.deleteMany({ where: { tokenHash } });
    } catch {
      // Ignore cleanup errors if DB is momentarily unavailable.
    }
  }

  store.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const rawToken = store.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) {
    return null;
  }

  const tokenHash = hashSessionToken(rawToken);

  try {
    const session = await prisma.session.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            role: true,
            isActive: true,
          },
        },
      },
    });

    if (!session || session.expiresAt.getTime() <= Date.now()) {
      return null;
    }

    if (!session.user.isActive) {
      return null;
    }

    return {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      phone: session.user.phone,
      role: session.user.role,
    };
  } catch {
    return null;
  }
}

export function isAdminRole(role: Role): boolean {
  return isStaffRole(role);
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/auth/login");
  }
  return user;
}

export async function requireStaffWithPermission(
  permission: PermissionKey,
): Promise<{ user: SessionUser; allowed: boolean }> {
  const user = await requireUser();
  if (!isStaffRole(user.role)) {
    return { user, allowed: false };
  }
  const allowed = await roleHasPermission(user.role, permission);
  return { user, allowed };
}

export async function authorizeAction(
  permission: PermissionKey,
): Promise<SessionUser | null> {
  const user = await getCurrentUser();
  if (!user || !isStaffRole(user.role)) {
    return null;
  }
  const allowed = await roleHasPermission(user.role, permission);
  return allowed ? user : null;
}
