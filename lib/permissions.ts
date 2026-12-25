import type { OrderStatus, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type PermissionKey =
  | "canView"
  | "canCreate"
  | "canEdit"
  | "canDelete"
  | "canApprove"
  | "canExport"
  | "canViewMoney"
  | "canManageUser"
  | "canChangeStat";

export type PermissionSet = Record<PermissionKey, boolean>;

export const ALL_PERMISSION_KEYS: readonly PermissionKey[] = [
  "canView",
  "canCreate",
  "canEdit",
  "canDelete",
  "canApprove",
  "canExport",
  "canViewMoney",
  "canManageUser",
  "canChangeStat",
] as const;

export const STAFF_ROLES: readonly Role[] = [
  "SUPER_ADMIN",
  "ADMIN",
  "OPERATIONS_MANAGER",
  "ORDER_MANAGER",
  "FACTORY_MANAGER",
  "QUALITY_CONTROL",
  "ACCOUNTANT",
  "VIEWER",
  "TRADE_MANAGER",
  "SALES",
  "PRODUCTION_MANAGER",
  "PRODUCTION_SUPERVISOR",
] as const;

export const ASSIGNABLE_ROLES: readonly Role[] = [
  "SUPER_ADMIN",
  "TRADE_MANAGER",
  "SALES",
  "PRODUCTION_MANAGER",
  "PRODUCTION_SUPERVISOR",
  "OPERATIONS_MANAGER",
  "ORDER_MANAGER",
  "FACTORY_MANAGER",
  "QUALITY_CONTROL",
  "ACCOUNTANT",
  "VIEWER",
  "USER",
] as const;

export const DEFAULT_ROLE_PERMISSIONS: Record<Role, PermissionSet> = {
  SUPER_ADMIN: {
    canView: true,
    canCreate: true,
    canEdit: true,
    canDelete: true,
    canApprove: true,
    canExport: true,
    canViewMoney: true,
    canManageUser: true,
    canChangeStat: true,
  },
  ADMIN: {
    canView: true,
    canCreate: true,
    canEdit: true,
    canDelete: true,
    canApprove: true,
    canExport: true,
    canViewMoney: true,
    canManageUser: true,
    canChangeStat: true,
  },
  OPERATIONS_MANAGER: {
    canView: true,
    canCreate: true,
    canEdit: true,
    canDelete: false,
    canApprove: true,
    canExport: true,
    canViewMoney: true,
    canManageUser: false,
    canChangeStat: true,
  },
  ORDER_MANAGER: {
    canView: true,
    canCreate: true,
    canEdit: true,
    canDelete: false,
    canApprove: false,
    canExport: true,
    canViewMoney: false,
    canManageUser: false,
    canChangeStat: true,
  },
  FACTORY_MANAGER: {
    canView: true,
    canCreate: false,
    canEdit: true,
    canDelete: false,
    canApprove: false,
    canExport: false,
    canViewMoney: false,
    canManageUser: false,
    canChangeStat: true,
  },
  QUALITY_CONTROL: {
    canView: true,
    canCreate: true,
    canEdit: true,
    canDelete: false,
    canApprove: true,
    canExport: true,
    canViewMoney: false,
    canManageUser: false,
    canChangeStat: true,
  },
  ACCOUNTANT: {
    canView: true,
    canCreate: true,
    canEdit: true,
    canDelete: false,
    canApprove: false,
    canExport: true,
    canViewMoney: true,
    canManageUser: false,
    canChangeStat: false,
  },
  VIEWER: {
    canView: true,
    canCreate: false,
    canEdit: false,
    canDelete: false,
    canApprove: false,
    canExport: false,
    canViewMoney: false,
    canManageUser: false,
    canChangeStat: false,
  },
  USER: {
    canView: false,
    canCreate: false,
    canEdit: false,
    canDelete: false,
    canApprove: false,
    canExport: false,
    canViewMoney: false,
    canManageUser: false,
    canChangeStat: false,
  },
  TRADE_MANAGER: {
    canView: true,
    canCreate: true,
    canEdit: true,
    canDelete: false,
    canApprove: true,
    canExport: true,
    canViewMoney: true,
    canManageUser: false,
    canChangeStat: true,
  },
  SALES: {
    canView: true,
    canCreate: true,
    canEdit: true,
    canDelete: false,
    canApprove: false,
    canExport: false,
    canViewMoney: false,
    canManageUser: false,
    canChangeStat: false,
  },
  PRODUCTION_MANAGER: {
    canView: true,
    canCreate: true,
    canEdit: true,
    canDelete: false,
    canApprove: true,
    canExport: true,
    canViewMoney: false,
    canManageUser: false,
    canChangeStat: true,
  },
  PRODUCTION_SUPERVISOR: {
    canView: true,
    canCreate: false,
    canEdit: true,
    canDelete: false,
    canApprove: false,
    canExport: false,
    canViewMoney: false,
    canManageUser: false,
    canChangeStat: true,
  },
};

export function isStaffRole(role: Role): boolean {
  return STAFF_ROLES.includes(role);
}

export async function getEffectivePermissions(
  role: Role,
): Promise<PermissionSet> {
  const defaults = DEFAULT_ROLE_PERMISSIONS[role];
  if (role === "SUPER_ADMIN") {
    return { ...defaults };
  }

  try {
    const override = await prisma.rolePermission.findUnique({
      where: { role },
    });
    if (!override) {
      return { ...defaults };
    }
    return {
      canView: override.canView,
      canCreate: override.canCreate,
      canEdit: override.canEdit,
      canDelete: override.canDelete,
      canApprove: override.canApprove,
      canExport: override.canExport,
      canViewMoney: override.canViewMoney,
      canManageUser: override.canManageUser,
      canChangeStat: override.canChangeStat,
    };
  } catch {
    return { ...defaults };
  }
}

export async function roleHasPermission(
  role: Role,
  permission: PermissionKey,
): Promise<boolean> {
  const perms = await getEffectivePermissions(role);
  return perms[permission];
}

export const WORKFLOW_ORDER_STATUSES: readonly OrderStatus[] = [
  "DRAFT",
  "PENDING_REVIEW",
  "APPROVED",
  "PRODUCTION_PLANNING",
  "RAW_MATERIALS_PREPARATION",
  "IN_PRODUCTION",
  "QUALITY_CONTROL",
  "READY_FOR_DELIVERY",
  "DELIVERED",
  "COMPLETED",
  "ON_HOLD",
  "CANCELLED",
] as const;

export const ALLOWED_STATUS_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  DRAFT: ["PENDING_REVIEW", "ON_HOLD", "CANCELLED"],
  PENDING_REVIEW: ["APPROVED", "DRAFT", "ON_HOLD", "CANCELLED"],
  APPROVED: ["PRODUCTION_PLANNING", "OPEN", "ON_HOLD", "CANCELLED"],
  OPEN: ["PRODUCTION_PLANNING", "RAW_MATERIALS_PREPARATION", "IN_PRODUCTION", "ON_HOLD", "CANCELLED"],
  PRODUCTION_PLANNING: ["RAW_MATERIALS_PREPARATION", "IN_PRODUCTION", "ON_HOLD", "CANCELLED"],
  RAW_MATERIALS_PREPARATION: ["IN_PRODUCTION", "ON_HOLD", "CANCELLED"],
  IN_PRODUCTION: ["QUALITY_CONTROL", "QUALITY_CHECK", "ON_HOLD", "CANCELLED"],
  QUALITY_CHECK: ["QUALITY_CONTROL", "READY_FOR_DELIVERY", "READY", "IN_PRODUCTION", "ON_HOLD", "CANCELLED"],
  QUALITY_CONTROL: ["READY_FOR_DELIVERY", "IN_PRODUCTION", "ON_HOLD", "CANCELLED"],
  READY: ["DELIVERED", "READY_FOR_DELIVERY", "ON_HOLD", "CANCELLED"],
  READY_FOR_DELIVERY: ["DELIVERED", "ON_HOLD", "CANCELLED"],
  DELIVERED: ["COMPLETED", "ON_HOLD"],
  COMPLETED: [],
  ON_HOLD: [
    "DRAFT",
    "PENDING_REVIEW",
    "APPROVED",
    "PRODUCTION_PLANNING",
    "RAW_MATERIALS_PREPARATION",
    "IN_PRODUCTION",
    "QUALITY_CONTROL",
    "READY_FOR_DELIVERY",
    "DELIVERED",
    "CANCELLED",
  ],
  CANCELLED: [],
};

export function canTransitionOrderStatus(
  fromStatus: OrderStatus,
  toStatus: OrderStatus,
  role: Role,
): boolean {
  if (fromStatus === toStatus) {
    return true;
  }
  if (role === "SUPER_ADMIN") {
    return true;
  }
  const allowed = ALLOWED_STATUS_TRANSITIONS[fromStatus] ?? [];
  if (!allowed.includes(toStatus)) {
    return false;
  }
  if (toStatus === "APPROVED" || toStatus === "CANCELLED") {
    return role === "ADMIN" || role === "OPERATIONS_MANAGER" || role === "QUALITY_CONTROL";
  }
  return true;
}

export function getRoleLabel(role: Role, locale: "ar" | "en"): string {
  const map: Record<Role, { ar: string; en: string }> = {
    SUPER_ADMIN: { ar: "مدير النظام الأعلى", en: "Super Admin" },
    ADMIN: { ar: "مدير النظام", en: "Admin" },
    OPERATIONS_MANAGER: { ar: "مدير العمليات", en: "Operations Manager" },
    ORDER_MANAGER: { ar: "مدير الأوردرات", en: "Order Manager" },
    FACTORY_MANAGER: { ar: "مدير المصنع", en: "Factory Manager" },
    QUALITY_CONTROL: { ar: "مراقبة الجودة", en: "Quality Control" },
    ACCOUNTANT: { ar: "محاسب", en: "Accountant" },
    VIEWER: { ar: "مشاهد فقط", en: "Viewer" },
    USER: { ar: "مستخدم", en: "User" },
    TRADE_MANAGER: { ar: "مدير التجارة والمبيعات", en: "Trade Manager" },
    SALES: { ar: "مبيعات", en: "Sales" },
    PRODUCTION_MANAGER: { ar: "مدير الإنتاج", en: "Production Manager" },
    PRODUCTION_SUPERVISOR: { ar: "مشرف إنتاج", en: "Production Supervisor" },
  };
  return map[role][locale];
}
