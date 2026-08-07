/**
 * Central RBAC permission map for Quix CRM.
 * Every server action / API route must call can() before performing
 * a sensitive operation — never trust the client to hide a button.
 *
 * Valid Role values: SUPER_ADMIN, ADMIN, SALES_MANAGER, LEAD_GENERATOR
 */
export const ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  ADMIN: "ADMIN",
  SALES_MANAGER: "SALES_MANAGER",
  LEAD_GENERATOR: "LEAD_GENERATOR",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const PERMISSIONS = {
  LEAD_CREATE: ["SUPER_ADMIN", "ADMIN", "SALES_MANAGER", "LEAD_GENERATOR"],
  LEAD_VIEW_OWN: ["SUPER_ADMIN", "ADMIN", "SALES_MANAGER", "LEAD_GENERATOR"],
  LEAD_VIEW_ALL: ["SUPER_ADMIN", "ADMIN"],
  LEAD_EDIT_OWN: ["SUPER_ADMIN", "ADMIN", "SALES_MANAGER", "LEAD_GENERATOR"],
  LEAD_REASSIGN: ["SUPER_ADMIN", "ADMIN", "SALES_MANAGER"],
  LEAD_BULK_ACTIONS: ["SUPER_ADMIN", "ADMIN"],
  LEAD_SOFT_DELETE: ["SUPER_ADMIN", "ADMIN"],

  HANDOVER_REQUEST: ["SUPER_ADMIN", "ADMIN", "SALES_MANAGER", "LEAD_GENERATOR"],
  HANDOVER_DECIDE: ["SUPER_ADMIN", "ADMIN", "SALES_MANAGER"],

  PIPELINE_MANAGE: ["SUPER_ADMIN", "ADMIN", "SALES_MANAGER"],

  USER_MANAGE: ["SUPER_ADMIN", "ADMIN"],
  SERVICES_MANAGE: ["SUPER_ADMIN", "ADMIN"],
  TERRITORY_MANAGE: ["SUPER_ADMIN", "ADMIN"],
  ANALYTICS_VIEW_ALL: ["SUPER_ADMIN", "ADMIN"],
  AUDIT_LOG_VIEW: ["SUPER_ADMIN", "ADMIN"],
  SETTINGS_MANAGE: ["SUPER_ADMIN"],
} as const;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: Role | string | undefined | null, permission: Permission): boolean {
  if (!role) return false;
  return (PERMISSIONS[permission] as readonly string[]).includes(role);
}

/** Routes restricted by role prefix, enforced again in middleware.ts */
export const ROUTE_ACCESS: { prefix: string; roles: Role[] }[] = [
  { prefix: "/admin", roles: ["SUPER_ADMIN", "ADMIN"] },
  {
    prefix: "/sales",
    roles: ["SUPER_ADMIN", "ADMIN", "SALES_MANAGER"],
  },
];

export function canAccessRoute(role: Role | string, pathname: string): boolean {
  const rule = ROUTE_ACCESS.find((r) => pathname.startsWith(r.prefix));
  if (!rule) return true; // no restriction defined -> allowed (still checked per-action)
  return rule.roles.includes(role as Role);
}