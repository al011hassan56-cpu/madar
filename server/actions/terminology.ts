"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MADAR_BUSINESS_TERMS } from "@/lib/terminology";

const toggleFavoriteSchema = z.object({
  termId: z.string().trim().min(1),
});

export async function toggleTerminologyFavoriteAction(
  termId: string,
): Promise<{ ok: boolean; favorited?: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user || user.role !== "SUPER_ADMIN") {
    return { ok: false, error: "Unauthorized" };
  }

  const parsed = toggleFavoriteSchema.safeParse({ termId });
  if (!parsed.success) {
    return { ok: false, error: "Invalid term id" };
  }

  const valid = MADAR_BUSINESS_TERMS.some((t) => t.id === parsed.data.termId);
  if (!valid) {
    return { ok: false, error: "Unknown term" };
  }

  try {
    const existing = await prisma.terminologyFavorite.findUnique({
      where: {
        userId_termId: {
          userId: user.id,
          termId: parsed.data.termId,
        },
      },
      select: { id: true },
    });

    if (existing) {
      await prisma.terminologyFavorite.delete({ where: { id: existing.id } });
      revalidatePath("/admin/terminology");
      return { ok: true, favorited: false };
    }

    await prisma.terminologyFavorite.create({
      data: {
        userId: user.id,
        termId: parsed.data.termId,
      },
    });
    revalidatePath("/admin/terminology");
    return { ok: true, favorited: true };
  } catch {
    return { ok: false, error: "Database error" };
  }
}
