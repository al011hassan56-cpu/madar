import { ShieldAlert } from "lucide-react";
import { CreateUserAdminForm } from "@/components/admin/order-operations-forms";
import { Button } from "@/components/ui/button";
import { PERMISSION_LABELS } from "@/lib/admin-labels";
import { requireUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";
import {
  ALL_PERMISSION_KEYS,
  ASSIGNABLE_ROLES,
  getEffectivePermissions,
  getRoleLabel,
} from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import {
  updateRolePermissionsAction,
  updateUserRoleAction,
} from "@/server/actions/enterprise";
import { assignFactoryToUserAction } from "@/server/actions/tracking";

export const dynamic = "force-dynamic";

const EDITABLE_MATRIX_ROLES = [
  "OPERATIONS_MANAGER",
  "ORDER_MANAGER",
  "FACTORY_MANAGER",
  "QUALITY_CONTROL",
  "ACCOUNTANT",
  "VIEWER",
] as const;

export default async function AdminUsersPage() {
  const [user, { locale }] = await Promise.all([requireUser(), getDictionary()]);
  const isAr = locale === "ar";
  const perms = await getEffectivePermissions(user.role);

  if (!perms.canManageUser) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-navy/10 bg-white p-10 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-navy" aria-hidden="true" />
        <h1 className="mt-3 text-lg font-bold text-navy">
          {isAr ? "غير مصرح بإدارة المستخدمين" : "User management restricted"}
        </h1>
      </div>
    );
  }

  const [users, factories, rolePermPairs] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        role: true,
        isActive: true,
        assignedFactoryId: true,
        createdAt: true,
      },
    }),
    prisma.factory.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, city: true },
    }),
    Promise.all(
      EDITABLE_MATRIX_ROLES.map(async (r) => ({
        role: r,
        perms: await getEffectivePermissions(r),
      })),
    ),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy">
          {isAr ? "المستخدمون والأدوار والصلاحيات" : "Users, Roles & Permissions"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {isAr
            ? "كل الصلاحيات تُفرض على مستوى السيرفر والـ API وليس الواجهة فقط."
            : "Every permission is enforced on the server and API layer, never UI-only."}
        </p>
      </div>

      <section className="rounded-xl border border-navy/10 bg-white p-6 space-y-3">
        <h2 className="text-base font-bold text-navy">
          {isAr ? "إضافة مستخدم جديد" : "Create New User"}
        </h2>
        <CreateUserAdminForm locale={locale} />
      </section>

      <section className="overflow-hidden rounded-xl border border-navy/10 bg-white">
        <div className="border-b border-navy/10 px-6 py-4">
          <h2 className="text-base font-bold text-navy">
            {isAr ? "حسابات النظام" : "System Accounts"}
          </h2>
        </div>
        <div className="divide-y divide-navy/10">
          {users.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 text-xs">
              <div>
                <p className="font-bold text-navy">
                  {u.name}{" "}
                  {u.username ? (
                    <span className="font-mono font-normal text-muted-foreground" dir="ltr">
                      (@{u.username})
                    </span>
                  ) : null}
                </p>
                <p className="text-muted-foreground" dir="ltr">{u.email}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <form action={updateUserRoleAction} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="userId" value={u.id} />
                  <select name="role" defaultValue={u.role} className="rounded-lg border border-navy/20 bg-white px-2.5 py-1.5 text-xs text-navy">
                    {ASSIGNABLE_ROLES.map((r) => (
                      <option key={r} value={r}>{getRoleLabel(r, locale)}</option>
                    ))}
                  </select>
                  <select name="isActive" defaultValue={u.isActive ? "true" : "false"} className="rounded-lg border border-navy/20 bg-white px-2.5 py-1.5 text-xs text-navy">
                    <option value="true">{isAr ? "نشط" : "Active"}</option>
                    <option value="false">{isAr ? "موقوف" : "Disabled"}</option>
                  </select>
                  <Button type="submit" variant="outline" size="sm">
                    {isAr ? "حفظ" : "Save"}
                  </Button>
                </form>
                {factories.length > 0 ? (
                  <form action={assignFactoryToUserAction} className="flex items-center gap-2">
                    <input type="hidden" name="userId" value={u.id} />
                    <select
                      name="assignedFactoryId"
                      defaultValue={u.assignedFactoryId ?? ""}
                      aria-label={isAr ? "المصنع المسند" : "Assigned factory"}
                      className="rounded-lg border border-navy/20 bg-white px-2.5 py-1.5 text-xs text-navy"
                    >
                      <option value="">{isAr ? "بدون مصنع محدد" : "No factory"}</option>
                      {factories.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name} ({f.city})
                        </option>
                      ))}
                    </select>
                    <Button type="submit" variant="ghost" size="sm">
                      {isAr ? "ربط المصنع" : "Assign"}
                    </Button>
                  </form>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-navy/10 bg-white p-6 space-y-4">
        <h2 className="text-base font-bold text-navy">
          {isAr ? "مصفوفة صلاحيات الأدوار" : "Role Permission Matrix"}
        </h2>
        <div className="space-y-4">
          {rolePermPairs.map(({ role, perms: rPerms }) => (
            <form
              key={role}
              action={updateRolePermissionsAction}
              className="rounded-lg border border-navy/10 p-4 space-y-3"
            >
              <input type="hidden" name="role" value={role} />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-navy">
                  {getRoleLabel(role, locale)}
                </h3>
                <Button type="submit" variant="primary" size="sm">
                  {isAr ? "حفظ الصلاحيات" : "Save Permissions"}
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3 lg:grid-cols-5">
                {ALL_PERMISSION_KEYS.map((key) => (
                  <label key={key} className="inline-flex items-center gap-2 rounded bg-mist/50 px-2.5 py-1.5 text-navy">
                    <input
                      type="checkbox"
                      name={key}
                      defaultChecked={rPerms[key]}
                    />
                    <span>{PERMISSION_LABELS[key][locale]}</span>
                  </label>
                ))}
              </div>
            </form>
          ))}
        </div>
      </section>
    </div>
  );
}
