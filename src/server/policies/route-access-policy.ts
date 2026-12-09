import type { UserRole } from "@/generated/prisma/client";

/** Guest is the absence of a session; the other roles mirror the DB enum exactly. */
export type AccessRole = UserRole | "guest";
export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface RouteRule {
  method: HttpMethod;
  path: string;
  roles: readonly AccessRole[];
}

export const PUBLIC_ROLES = ["guest", "student", "content_manager", "super_admin"] as const;
export const AUTHENTICATED_ROLES = ["student", "content_manager", "super_admin"] as const;
export const SUPER_ADMIN_ROLES = ["super_admin"] as const;

/**
 * Single source of truth for API authorization. Every /api/v1 route must be
 * registered here; the permission matrix test keeps the two in sync.
 */
export const ROUTE_RULES: readonly RouteRule[] = [
  { method: "POST", path: "/api/v1/auth/signup", roles: PUBLIC_ROLES },
  { method: "POST", path: "/api/v1/auth/login", roles: PUBLIC_ROLES },
  { method: "POST", path: "/api/v1/auth/logout", roles: AUTHENTICATED_ROLES },
  { method: "GET", path: "/api/v1/auth/me", roles: AUTHENTICATED_ROLES },
  { method: "GET", path: "/api/v1/auth/verify-email", roles: PUBLIC_ROLES },
  { method: "POST", path: "/api/v1/auth/password-reset/request", roles: PUBLIC_ROLES },
  { method: "POST", path: "/api/v1/auth/password-reset/confirm", roles: PUBLIC_ROLES },
  { method: "GET", path: "/api/v1/auth/google", roles: PUBLIC_ROLES },
  { method: "GET", path: "/api/v1/auth/google/callback", roles: PUBLIC_ROLES },
  { method: "POST", path: "/api/v1/auth/2fa/setup", roles: AUTHENTICATED_ROLES },
  { method: "POST", path: "/api/v1/auth/2fa/confirm", roles: AUTHENTICATED_ROLES },
  { method: "POST", path: "/api/v1/auth/2fa/verify", roles: AUTHENTICATED_ROLES },
  { method: "GET", path: "/api/v1/admin/status", roles: SUPER_ADMIN_ROLES },
  { method: "POST", path: "/api/v1/auth/resend-verification", roles: PUBLIC_ROLES },
  { method: "GET", path: "/api/v1/dev/mail", roles: PUBLIC_ROLES },
];

export function findRouteRule(method: HttpMethod, path: string): RouteRule | undefined {
  const normalized = path.replace(/\/+$/, "") || "/";
  return ROUTE_RULES.find((rule) => rule.method === method && rule.path === normalized);
}

export function hasRole(role: AccessRole, roles: readonly AccessRole[]): boolean {
  return roles.includes(role);
}

/** Pure policy: an unregistered route or method is always denied. */
export function canAccessRoute(role: AccessRole, method: HttpMethod, path: string): boolean {
  const rule = findRouteRule(method, path);
  return rule ? hasRole(role, rule.roles) : false;
}
