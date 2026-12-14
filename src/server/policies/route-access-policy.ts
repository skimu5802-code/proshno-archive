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
export const ADMIN_ROLES = ["content_manager", "super_admin"] as const;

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
  { method: "GET", path: "/api/v1/auth/2fa/status", roles: AUTHENTICATED_ROLES },
  { method: "POST", path: "/api/v1/auth/2fa/recovery-codes", roles: AUTHENTICATED_ROLES },
  { method: "GET", path: "/api/v1/admin/status", roles: SUPER_ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/departments", roles: SUPER_ADMIN_ROLES },
  { method: "POST", path: "/api/v1/admin/departments", roles: SUPER_ADMIN_ROLES },
  { method: "PATCH", path: "/api/v1/admin/departments/[id]", roles: SUPER_ADMIN_ROLES },
  { method: "DELETE", path: "/api/v1/admin/departments/[id]", roles: SUPER_ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/departments/[id]/impact", roles: SUPER_ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/faculties", roles: SUPER_ADMIN_ROLES },
  { method: "POST", path: "/api/v1/admin/faculties", roles: SUPER_ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/courses", roles: ADMIN_ROLES },
  { method: "POST", path: "/api/v1/admin/courses", roles: SUPER_ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/courses/[id]", roles: SUPER_ADMIN_ROLES },
  { method: "PATCH", path: "/api/v1/admin/courses/[id]", roles: SUPER_ADMIN_ROLES },
  { method: "DELETE", path: "/api/v1/admin/courses/[id]", roles: SUPER_ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/courses/by-code", roles: SUPER_ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/courses/[id]/offerings", roles: SUPER_ADMIN_ROLES },
  { method: "POST", path: "/api/v1/admin/courses/[id]/offerings", roles: SUPER_ADMIN_ROLES },
  {
    method: "POST",
    path: "/api/v1/admin/courses/[id]/offerings/all-departments",
    roles: SUPER_ADMIN_ROLES,
  },
  { method: "PATCH", path: "/api/v1/admin/offerings/[id]", roles: SUPER_ADMIN_ROLES },
  { method: "DELETE", path: "/api/v1/admin/offerings/[id]", roles: SUPER_ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/offerings", roles: SUPER_ADMIN_ROLES },
  { method: "POST", path: "/api/v1/admin/offerings", roles: SUPER_ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/imports", roles: SUPER_ADMIN_ROLES },
  { method: "POST", path: "/api/v1/admin/imports", roles: SUPER_ADMIN_ROLES },
  { method: "POST", path: "/api/v1/admin/imports/preview", roles: SUPER_ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/review", roles: SUPER_ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/review/[id]", roles: SUPER_ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/review/[id]/preview", roles: SUPER_ADMIN_ROLES },
  { method: "POST", path: "/api/v1/admin/review/[id]/approve", roles: SUPER_ADMIN_ROLES },
  { method: "POST", path: "/api/v1/admin/review/[id]/reject", roles: SUPER_ADMIN_ROLES },
  { method: "POST", path: "/api/v1/admin/review/[id]/unpublish", roles: SUPER_ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/users", roles: SUPER_ADMIN_ROLES },
  { method: "POST", path: "/api/v1/admin/users", roles: SUPER_ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/users/[id]", roles: SUPER_ADMIN_ROLES },
  { method: "PATCH", path: "/api/v1/admin/users/[id]/active", roles: SUPER_ADMIN_ROLES },
  { method: "PATCH", path: "/api/v1/admin/users/[id]/role", roles: SUPER_ADMIN_ROLES },
  { method: "POST", path: "/api/v1/admin/users/[id]/revoke-sessions", roles: SUPER_ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/managers", roles: SUPER_ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/managers/[id]", roles: SUPER_ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/managers/departments", roles: SUPER_ADMIN_ROLES },
  { method: "PUT", path: "/api/v1/admin/managers/[id]/departments", roles: SUPER_ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/settings", roles: SUPER_ADMIN_ROLES },
  { method: "PATCH", path: "/api/v1/admin/settings/general", roles: SUPER_ADMIN_ROLES },
  { method: "PATCH", path: "/api/v1/admin/settings/download", roles: SUPER_ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/audit", roles: SUPER_ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/audit/filters", roles: SUPER_ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/takedown-requests", roles: SUPER_ADMIN_ROLES },
  { method: "POST", path: "/api/v1/admin/takedown-requests/[id]/resolve", roles: SUPER_ADMIN_ROLES },
  { method: "POST", path: "/api/v1/admin/takedown-requests/[id]/reject", roles: SUPER_ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/programs", roles: ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/active-departments", roles: ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/questions", roles: ADMIN_ROLES },
  { method: "POST", path: "/api/v1/admin/questions/bulk", roles: ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/questions/[id]", roles: ADMIN_ROLES },
  { method: "POST", path: "/api/v1/admin/questions/[id]/replace-file", roles: SUPER_ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/questions/upload-courses", roles: ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/questions/upload-exams", roles: ADMIN_ROLES },
  { method: "POST", path: "/api/v1/admin/questions/upload-check", roles: ADMIN_ROLES },
  { method: "POST", path: "/api/v1/admin/questions/drafts", roles: ADMIN_ROLES },
  { method: "GET", path: "/api/v1/admin/questions/drafts/[id]", roles: ADMIN_ROLES },
  { method: "PATCH", path: "/api/v1/admin/questions/drafts/[id]", roles: ADMIN_ROLES },
  { method: "POST", path: "/api/v1/admin/questions/drafts/[id]/files", roles: ADMIN_ROLES },
  {
    method: "DELETE",
    path: "/api/v1/admin/questions/drafts/[id]/files/[format]",
    roles: ADMIN_ROLES,
  },
  { method: "POST", path: "/api/v1/admin/questions/drafts/[id]/submit", roles: ADMIN_ROLES },
  { method: "GET", path: "/api/v1/account/profile", roles: AUTHENTICATED_ROLES },
  { method: "PATCH", path: "/api/v1/account/profile", roles: AUTHENTICATED_ROLES },
  { method: "POST", path: "/api/v1/account/change-password", roles: AUTHENTICATED_ROLES },
  { method: "GET", path: "/api/v1/account/sessions", roles: AUTHENTICATED_ROLES },
  { method: "DELETE", path: "/api/v1/account/sessions/[id]", roles: AUTHENTICATED_ROLES },
  { method: "POST", path: "/api/v1/account/logout-all", roles: AUTHENTICATED_ROLES },
  { method: "GET", path: "/api/v1/account/downloads", roles: AUTHENTICATED_ROLES },
  { method: "GET", path: "/api/v1/account/departments", roles: AUTHENTICATED_ROLES },
  { method: "POST", path: "/api/v1/questions/[slug]/download", roles: AUTHENTICATED_ROLES },
  { method: "GET", path: "/api/v1/downloads/[token]", roles: AUTHENTICATED_ROLES },
  { method: "GET", path: "/api/v1/search/suggestions", roles: PUBLIC_ROLES },
  { method: "POST", path: "/api/v1/contact", roles: PUBLIC_ROLES },
  { method: "POST", path: "/api/v1/takedown", roles: PUBLIC_ROLES },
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

/**
 * Page routes under /admin. Kept separate from ROUTE_RULES because the API
 * matrix test derives ROUTE_RULES from route files on disk; page routes have
 * no route.ts handlers. Fail-closed like the API policy.
 */
export interface AdminPageRule {
  path: string;
  roles: readonly AccessRole[];
}

export const SUPER_ADMIN_PAGE_ROLES = ["super_admin"] as const;

export const ADMIN_PAGE_RULES: readonly AdminPageRule[] = [
  { path: "/admin", roles: ADMIN_ROLES },
  { path: "/admin/questions", roles: ADMIN_ROLES },
  { path: "/admin/questions/[id]", roles: ADMIN_ROLES },
  { path: "/admin/questions/new", roles: ADMIN_ROLES },
  { path: "/admin/review", roles: SUPER_ADMIN_PAGE_ROLES },
  { path: "/admin/review/[id]", roles: SUPER_ADMIN_PAGE_ROLES },
  { path: "/admin/courses", roles: ADMIN_ROLES },
  { path: "/admin/departments", roles: SUPER_ADMIN_PAGE_ROLES },
  { path: "/admin/offerings", roles: SUPER_ADMIN_PAGE_ROLES },
  { path: "/admin/imports", roles: SUPER_ADMIN_PAGE_ROLES },
  { path: "/admin/users", roles: SUPER_ADMIN_PAGE_ROLES },
  { path: "/admin/managers", roles: SUPER_ADMIN_PAGE_ROLES },
  { path: "/admin/settings", roles: SUPER_ADMIN_PAGE_ROLES },
  { path: "/admin/audit", roles: SUPER_ADMIN_PAGE_ROLES },
  { path: "/admin/takedowns", roles: SUPER_ADMIN_PAGE_ROLES },
];

export function findAdminPageRule(path: string): AdminPageRule | undefined {
  const normalized = path.replace(/\/+$/, "") || "/";
  return ADMIN_PAGE_RULES.find((rule) => rule.path === normalized);
}

/** Pure policy: an unregistered admin page is always denied. */
export function canAccessAdminPage(role: AccessRole, path: string): boolean {
  const rule = findAdminPageRule(path);
  return rule ? hasRole(role, rule.roles) : false;
}
