import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ROUTE_RULES,
  canAccessRoute,
  findRouteRule,
  type AccessRole,
} from "@/server/policies/route-access-policy";

const ALL_ROLES: readonly AccessRole[] = ["guest", "student", "content_manager", "super_admin"];
const API_DIR = join(process.cwd(), "src/app/api/v1");

function listRouteFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      return listRouteFiles(fullPath);
    }
    return entry.name === "route.ts" ? [fullPath] : [];
  });
}

/** Derives "METHOD /api/v1/path" from every route file so a new route cannot bypass the policy. */
function routesOnDisk(): string[] {
  return listRouteFiles(API_DIR).flatMap((file) => {
    const routePath = relative(API_DIR, file)
      .replace(/\\/g, "/")
      .replace(/\/route\.ts$/, "");
    const source = readFileSync(file, "utf8");
    return [...source.matchAll(/export async function (GET|POST|PUT|PATCH|DELETE)\s*\(/g)].map(
      (match) => `${match[1]} /api/v1/${routePath}`,
    );
  });
}

describe("route access policy", () => {
  it("registers every API route on disk", () => {
    expect(ROUTE_RULES.map((rule) => `${rule.method} ${rule.path}`).sort()).toEqual(
      routesOnDisk().sort(),
    );
  });

  it("allows exactly the declared roles for every route and every role", () => {
    for (const rule of ROUTE_RULES) {
      for (const role of ALL_ROLES) {
        expect(canAccessRoute(role, rule.method, rule.path)).toBe(rule.roles.includes(role));
      }
    }
  });

  it("denies unknown routes and methods (fail closed)", () => {
    expect(canAccessRoute("super_admin", "GET", "/api/v1/unknown")).toBe(false);
    expect(canAccessRoute("super_admin", "DELETE", "/api/v1/auth/me")).toBe(false);
  });

  it("requires a session for the authenticated-only routes", () => {
    const me = findRouteRule("GET", "/api/v1/auth/me");
    const logout = findRouteRule("POST", "/api/v1/auth/logout");
    expect(me?.roles).toEqual(["student", "content_manager", "super_admin"]);
    expect(logout?.roles).toEqual(["student", "content_manager", "super_admin"]);
  });
});
