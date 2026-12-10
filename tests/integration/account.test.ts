// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { hash } from "@node-rs/argon2";
import { generatePublicId, generateToken, hashToken } from "@/lib/crypto";
import { getPrisma } from "@/server/db/client";
import { ValidationError } from "@/server/errors/app-error";
import {
  changeAccountPassword,
  getAccountProfile,
  getDownloadHistory,
  listAccountSessions,
  revokeAccountSession,
  revokeAllAccountSessions,
  updateAccountProfile,
} from "@/server/services/account-service";

const databaseUrl = process.env.DATABASE_URL;
const isTestDatabase = databaseUrl ? new URL(databaseUrl).pathname.endsWith("_test") : false;

async function seedUser() {
  const prisma = getPrisma();
  const passwordHash = await hash("password123");
  const user = await prisma.user.create({
    data: {
      publicId: generatePublicId(),
      name: "Test Student",
      email: `student-${generatePublicId()}@test.local`,
      passwordHash,
      role: "student",
      emailVerifiedAt: new Date(),
    },
  });
  const rawToken = generateToken();
  const session = await prisma.session.create({
    data: {
      id: hashToken(rawToken),
      userId: user.id,
      expiresAt: new Date(Date.now() + 3_600_000),
    },
  });
  return { user, rawToken, session };
}

describe.skipIf(!isTestDatabase)("B2 account service", () => {
  beforeEach(async () => {
    await getPrisma().$executeRaw`
      TRUNCATE TABLE downloads, question_files, questions, course_offerings, courses,
        exams, departments, sessions, users CASCADE`;
  });

  it("updates profile fields and validates department", async () => {
    const { user, rawToken } = await seedUser();
    const department = await getPrisma().department.create({
      data: {
        code: "ECO",
        slug: "economics",
        nameBn: "অর্থনীতি",
        nameEn: "Economics",
        sortOrder: 1,
      },
    });

    const updated = await updateAccountProfile(rawToken, {
      name: "New Name",
      phone: "01712345678",
      departmentId: department.id.toString(),
      academicYear: 2,
      collegeName: "Test College",
    });
    expect(updated.name).toBe("New Name");
    expect(updated.departmentId).toBe(department.id.toString());
    expect(updated.academicYear).toBe(2);

    const stored = await getPrisma().user.findUniqueOrThrow({ where: { id: user.id } });
    expect(stored.collegeName).toBe("Test College");

    await expect(
      updateAccountProfile(rawToken, { name: "X", departmentId: "999999" }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("changes password only with the correct current password", async () => {
    const { user, rawToken } = await seedUser();

    await expect(
      changeAccountPassword(rawToken, {
        currentPassword: "wrong-password",
        newPassword: "newpassword123",
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await changeAccountPassword(rawToken, {
      currentPassword: "password123",
      newPassword: "newpassword123",
    });

    const stored = await getPrisma().user.findUniqueOrThrow({ where: { id: user.id } });
    expect(stored.passwordHash).not.toBeNull();
    expect(stored.passwordHash).not.toBe("newpassword123");
  });

  it("lists sessions, revokes one, and revokes all", async () => {
    const { user, rawToken, session } = await seedUser();
    const otherRaw = generateToken();
    const other = await getPrisma().session.create({
      data: {
        id: hashToken(otherRaw),
        userId: user.id,
        expiresAt: new Date(Date.now() + 3_600_000),
      },
    });

    const listed = await listAccountSessions(rawToken);
    expect(listed.length).toBe(2);
    expect(listed.find((row) => row.id === session.id)?.isCurrent).toBe(true);

    await revokeAccountSession(rawToken, other.id);
    const afterRevoke = await listAccountSessions(rawToken);
    expect(afterRevoke.length).toBe(1);

    await revokeAllAccountSessions(rawToken);
    const afterAll = await listAccountSessions(rawToken);
    expect(afterAll.length).toBe(0);
  });

  it("returns an empty download history with meter data", async () => {
    const { rawToken } = await seedUser();
    const history = await getDownloadHistory(rawToken, { page: 1 });
    expect(history.items).toEqual([]);
    expect(history.total).toBe(0);
    expect(history.todayCount).toBe(0);
  });

  it("returns the profile for the session user", async () => {
    const { rawToken } = await seedUser();
    const profile = await getAccountProfile(rawToken);
    expect(profile.name).toBe("Test Student");
    expect(profile.role).toBe("student");
  });
});
