// @vitest-environment node
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/client";
import { importDepartments } from "@/server/services/department-import-service";

const databaseUrl = process.env.DATABASE_URL;
const isTestDatabase = databaseUrl ? new URL(databaseUrl).pathname.endsWith("_test") : false;

describe.skipIf(!isTestDatabase)("department seed", () => {
  it("is idempotent and loads 36 departments", async () => {
    const prisma = getPrisma();
    await prisma.$executeRaw(Prisma.sql`TRUNCATE TABLE departments, faculties CASCADE`);
    const csv = await readFile("db/seed/36_departments.csv", "utf8");
    const first = await importDepartments(csv);
    const second = await importDepartments(csv);

    expect(first.failedRows).toBe(0);
    expect(second.failedRows).toBe(0);
    expect(second.okRows).toBe(36);

    expect(await prisma.department.count({ where: { deletedAt: null } })).toBe(36);
    expect(await prisma.faculty.count({ where: { deletedAt: null } })).toBe(5);
  });
});
