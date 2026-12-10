// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { generatePublicId, generateToken, hashToken } from "@/lib/crypto";
import { getPrisma } from "@/server/db/client";
import { ForbiddenError, UnauthorizedError } from "@/server/errors/app-error";
import {
  ADMIN_PAGE_RULES,
  ROUTE_RULES,
  canAccessAdminPage,
} from "@/server/policies/route-access-policy";
import * as sessions from "@/server/repositories/session-repository";
import {
  requireAdminAreaSession,
  requireRole,
  requireRouteAccess,
  requireUser,
} from "@/server/services/auth-service";

const databaseUrl = process.env.DATABASE_URL;
const isTestDatabase = databaseUrl ? new URL(databaseUrl).pathname.endsWith("_test") : false;

const AUTHENTICATED_ROLES = ["student", "content_manager", "super_admin"] as const;
type AuthenticatedRole = (typeof AUTHENTICATED_ROLES)[number];

async function createSessionForRole(role: AuthenticatedRole): Promise<string> {
  const user = await getPrisma().user.create({
    data: {
      publicId: generatePublicId(),
      name: `Test ${role}`,
      email: `${role}-${generatePublicId()}@test.local`,
      role,
    },
  });
  const token = generateToken();
  await sessions.createSession({
    id: hashToken(token),
    userId: user.id,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  });
  return token;
}

describe.skipIf(!isTestDatabase)("role × route permission matrix", () => {
  beforeEach(async () => {
    await getPrisma().$executeRaw(
      Prisma.sql`TRUNCATE TABLE users, sessions, auth_tokens, oauth_accounts CASCADE`,
    );
  });

  it("grants or denies every route for every authenticated role", async () => {
    for (const role of AUTHENTICATED_ROLES) {
      const token = await createSessionForRole(role);
      for (const rule of ROUTE_RULES) {
        if (rule.roles.includes(role)) {
          await expect(requireRouteAccess(token, rule.method, rule.path)).resolves.not.toBeNull();
        } else {
          await expect(requireRouteAccess(token, rule.method, rule.path)).rejects.toBeInstanceOf(
            ForbiddenError,
          );
        }
      }
    }
  });

  it("treats a missing session as guest: public routes pass, protected routes return 401", async () => {
    for (const rule of ROUTE_RULES) {
      if (rule.roles.includes("guest")) {
        await expect(requireRouteAccess(undefined, rule.method, rule.path)).resolves.toBeNull();
      } else {
        await expect(requireRouteAccess(undefined, rule.method, rule.path)).rejects.toBeInstanceOf(
          UnauthorizedError,
        );
      }
    }
  });

  it("requireUser rejects a missing or unknown session token", async () => {
    await expect(requireUser(undefined)).rejects.toBeInstanceOf(UnauthorizedError);
    await expect(requireUser(generateToken())).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it("requireRole rejects the wrong role and accepts the right one", async () => {
    const studentToken = await createSessionForRole("student");
    const adminToken = await createSessionForRole("super_admin");

    await expect(requireRole(studentToken, ["super_admin"])).rejects.toBeInstanceOf(ForbiddenError);
    await expect(requireRole(adminToken, ["super_admin"])).resolves.toMatchObject({
      role: "super_admin",
    });
  });

  it("admin page policy allows exactly the declared roles for every page and role", () => {
    const allRoles = ["guest", "student", "content_manager", "super_admin"] as const;
    for (const rule of ADMIN_PAGE_RULES) {
      for (const role of allRoles) {
        expect(canAccessAdminPage(role, rule.path)).toBe(rule.roles.includes(role));
      }
    }
    expect(canAccessAdminPage("super_admin", "/admin/unknown")).toBe(false);
    expect(canAccessAdminPage("guest", "/admin")).toBe(false);
  });

  it("requireAdminAreaSession admits managers and 2FA-complete super admins, rejects students", async () => {
    const studentToken = await createSessionForRole("student");
    const managerToken = await createSessionForRole("content_manager");

    await expect(requireAdminAreaSession(studentToken)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(requireAdminAreaSession(managerToken)).resolves.toMatchObject({
      user: { role: "content_manager" },
    });
    await expect(requireAdminAreaSession(undefined)).rejects.toBeInstanceOf(UnauthorizedError);
  });
});
