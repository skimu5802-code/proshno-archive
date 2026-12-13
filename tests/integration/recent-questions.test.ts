// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { generatePublicId } from "@/lib/crypto";
import { getPrisma } from "@/server/db/client";
import { getRecentQuestions } from "@/server/services/public-recent-question-service";

const databaseUrl = process.env.DATABASE_URL;
const isTestDatabase = databaseUrl ? new URL(databaseUrl).pathname.endsWith("_test") : false;

async function seedPublishedQuestion(input: {
  code: string;
  slug: string;
  publishedAt: Date;
  programSlug: string;
  programNameBn: string;
  status?: "published" | "draft";
}) {
  const prisma = getPrisma();
  const user = await prisma.user.create({
    data: {
      publicId: generatePublicId(),
      name: "Uploader",
      email: `${generatePublicId()}@test.local`,
      role: "content_manager",
      emailVerifiedAt: new Date(),
    },
  });
  const program = await prisma.program.create({
    data: {
      level: "honours",
      slug: input.programSlug,
      nameBn: input.programNameBn,
      nameEn: input.programNameBn,
      durationYears: 4,
    },
  });
  const department = await prisma.department.create({
    data: {
      code: input.slug.split("-")[0].toUpperCase(),
      slug: `${input.programSlug}-dept`,
      nameBn: "বিভাগ",
      nameEn: "Department",
      sortOrder: 1,
    },
  });
  const course = await prisma.course.create({
    data: { code: input.code, nameBn: "কোর্স", nameEn: "Course" },
  });
  await prisma.courseOffering.create({
    data: {
      courseId: course.id,
      departmentId: department.id,
      programId: program.id,
      academicYear: 1,
    },
  });
  const exam =
    (await prisma.exam.findFirst({
      where: { examYear: 2024, sessionLabel: null, kind: "regular", deletedAt: null },
      select: { id: true },
    })) ?? (await prisma.exam.create({ data: { examYear: 2024, kind: "regular" } }));
  const question = await prisma.question.create({
    data: {
      courseId: course.id,
      examId: exam.id,
      slug: input.slug,
      status: input.status ?? "published",
      uploadedBy: user.id,
      publishedAt: input.publishedAt,
    },
  });
  await prisma.questionFile.create({
    data: {
      questionId: question.id,
      format: "pdf",
      storageKey: `2026/${input.slug}.pdf`,
      originalName: `${input.slug}.pdf`,
      mimeType: "application/pdf",
      sizeBytes: 2048,
      sha256: "b".repeat(64),
      uploadedBy: user.id,
    },
  });
  return { program, question };
}

describe.skipIf(!isTestDatabase)("A7 recent questions", () => {
  beforeEach(async () => {
    await getPrisma().$executeRaw`
      TRUNCATE TABLE audit_logs, question_files, questions, course_offerings, courses,
        manager_departments, departments, faculties, programs, exams, sessions, users CASCADE`;
  });

  it("lists published questions newest first and paginates", async () => {
    await seedPublishedQuestion({
      code: "ECO 101",
      slug: "eco-101-2024",
      publishedAt: new Date("2026-12-01T00:00:00.000Z"),
      programSlug: "honours-a",
      programNameBn: "অনার্স",
    });
    await seedPublishedQuestion({
      code: "ACC 101",
      slug: "acc-101-2024",
      publishedAt: new Date("2026-12-05T00:00:00.000Z"),
      programSlug: "honours-b",
      programNameBn: "অনার্স",
    });
    await seedPublishedQuestion({
      code: "MGT 101",
      slug: "mgt-101-2024",
      publishedAt: new Date("2026-11-01T00:00:00.000Z"),
      programSlug: "honours-c",
      programNameBn: "অনার্স",
      status: "draft",
    });

    const result = await getRecentQuestions({ page: 1 });
    expect(result.total).toBe(2);
    expect(result.items.map((item) => item.slug)).toEqual(["acc-101-2024", "eco-101-2024"]);
    expect(result.items[0].formats).toContain("pdf");
    expect(result.items[0].pdfSizeBytes).toBe("2048");
  });

  it("filters by program slug", async () => {
    const honours = await seedPublishedQuestion({
      code: "ECO 101",
      slug: "eco-101-2024",
      publishedAt: new Date("2026-12-01T00:00:00.000Z"),
      programSlug: "honours-a",
      programNameBn: "অনার্স",
    });
    await seedPublishedQuestion({
      code: "ACC 101",
      slug: "acc-101-2024",
      publishedAt: new Date("2026-12-05T00:00:00.000Z"),
      programSlug: "degree-a",
      programNameBn: "ডিগ্রি (পাস)",
    });

    const filtered = await getRecentQuestions({ program: honours.program.slug, page: 1 });
    expect(filtered.total).toBe(1);
    expect(filtered.items[0].slug).toBe("eco-101-2024");
    expect(filtered.program?.slug).toBe(honours.program.slug);

    const missing = await getRecentQuestions({ program: "no-such-program", page: 1 });
    expect(missing.total).toBe(0);
    expect(missing.items).toEqual([]);
    expect(missing.program).toBeNull();
  });
});
