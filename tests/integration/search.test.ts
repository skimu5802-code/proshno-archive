// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { generatePublicId } from "@/lib/crypto";
import { getPrisma } from "@/server/db/client";
import { getSearchPage, getSearchSuggestions } from "@/server/services/search-service";

const databaseUrl = process.env.DATABASE_URL;
const isTestDatabase = databaseUrl ? new URL(databaseUrl).pathname.endsWith("_test") : false;

const TRUNCATE = `
  TRUNCATE TABLE download_tokens, downloads, audit_logs, question_files, questions,
    course_offerings, courses, manager_departments, departments, faculties,
    programs, exams, sessions, users CASCADE`;

async function seedSearchData() {
  const prisma = getPrisma();
  const uploader = await prisma.user.create({
    data: {
      publicId: generatePublicId(),
      name: "Uploader",
      email: `${generatePublicId()}@test.local`,
      role: "content_manager",
      emailVerifiedAt: new Date(),
    },
  });
  const department = await prisma.department.create({
    data: { code: "ECO", slug: "economics", nameBn: "অর্থনীতি", nameEn: "Economics", sortOrder: 1 },
  });
  const program = await prisma.program.create({
    data: {
      level: "honours",
      slug: "honours",
      nameBn: "অনার্স",
      nameEn: "Honours",
      durationYears: 4,
      sortOrder: 1,
    },
  });
  const course = await prisma.course.create({
    data: {
      code: "ECO 101",
      nameBn: "মৌলিক অর্থনীতি",
      nameEn: "Principles of Economics",
      credit: 4,
    },
  });
  await prisma.courseOffering.create({
    data: {
      courseId: course.id,
      departmentId: department.id,
      programId: program.id,
      academicYear: 1,
      semester: 1,
    },
  });

  async function seedQuestion(input: {
    slug: string;
    status: "published" | "draft" | "unpublished";
    examYear: number;
    kind?: "regular" | "improvement" | "special";
    deletedAt?: Date | null;
    publishedAt?: Date | null;
    downloadCount?: number;
    formats?: ("pdf" | "docx" | "md")[];
  }) {
    const exam =
      (await prisma.exam.findFirst({
        where: {
          examYear: input.examYear,
          sessionLabel: null,
          kind: input.kind ?? "regular",
          deletedAt: null,
        },
        select: { id: true },
      })) ??
      (await prisma.exam.create({
        data: { examYear: input.examYear, kind: input.kind ?? "regular" },
      }));
    const question = await prisma.question.create({
      data: {
        courseId: course.id,
        examId: exam.id,
        slug: input.slug,
        status: input.status,
        uploadedBy: uploader.id,
        publishedAt:
          input.publishedAt ??
          (input.status === "published" ? new Date("2026-12-01T00:00:00.000Z") : null),
        downloadCount: input.downloadCount ?? 0,
        deletedAt: input.deletedAt ?? null,
      },
    });
    for (const format of input.formats ?? ["pdf"]) {
      await prisma.questionFile.create({
        data: {
          questionId: question.id,
          format,
          storageKey: `2026/${input.slug}.${format}`,
          originalName: `${input.slug}.${format}`,
          mimeType: format === "pdf" ? "application/pdf" : "text/plain",
          sizeBytes: 2048,
          sha256: "e".repeat(64),
          uploadedBy: uploader.id,
        },
      });
    }
    return question;
  }

  await seedQuestion({
    slug: "eco-101-2024",
    status: "published",
    examYear: 2024,
    downloadCount: 120,
  });
  await seedQuestion({
    slug: "eco-101-2023",
    status: "published",
    examYear: 2023,
    publishedAt: new Date("2026-12-05T00:00:00.000Z"),
    downloadCount: 30,
    formats: ["pdf", "docx"],
  });
  await seedQuestion({ slug: "eco-101-2022-draft", status: "draft", examYear: 2022 });
  await seedQuestion({ slug: "eco-101-2021-unpublished", status: "unpublished", examYear: 2021 });
  await seedQuestion({
    slug: "eco-101-2020-deleted",
    status: "published",
    examYear: 2020,
    deletedAt: new Date(),
  });

  return { department, program, course };
}

describe.skipIf(!isTestDatabase)("B4 search (published-only)", () => {
  beforeEach(async () => {
    await getPrisma().$executeRawUnsafe(TRUNCATE);
  });

  it("suggestions return only published data and exact code match is first in courses", async () => {
    await seedSearchData();

    const byCode = await getSearchSuggestions({ q: "eco-101" });
    expect(byCode.courses[0]?.code).toBe("ECO 101");
    expect(byCode.questions.map((q) => q.slug).sort()).toEqual(
      expect.arrayContaining(["eco-101-2023", "eco-101-2024"]),
    );
    expect(byCode.questions.some((q) => q.slug.includes("draft"))).toBe(false);
    expect(byCode.questions.some((q) => q.slug.includes("deleted"))).toBe(false);

    const byName = await getSearchSuggestions({ q: "অর্থনীতি" });
    expect(byName.departments.map((d) => d.slug)).toContain("economics");
    expect(byName.courses.length).toBeGreaterThan(0);

    const bengaliDigits = await getSearchSuggestions({ q: "eco ১০১" });
    expect(bengaliDigits.courses[0]?.code).toBe("ECO 101");
  });

  it("results page lists only published questions with an exact course card", async () => {
    await seedSearchData();

    const page = await getSearchPage({ q: "ECO 101", page: 1 });
    expect(page.total).toBe(2);
    expect(page.items.map((item) => item.slug).sort()).toEqual(["eco-101-2023", "eco-101-2024"]);
    expect(page.exactCourse?.code).toBe("ECO 101");
    expect(page.exactCourse?.questionCount).toBe(2);
    expect(page.items[0].formats.length).toBeGreaterThan(0);
  });

  it("filters by department, program, academic year, exam year and format", async () => {
    const { department, program } = await seedSearchData();

    const byDept = await getSearchPage({
      q: "ECO",
      dept: department.slug,
      page: 1,
    });
    expect(byDept.total).toBe(2);

    const byProgram = await getSearchPage({ q: "ECO", program: program.slug, page: 1 });
    expect(byProgram.total).toBe(2);

    const wrongDept = await getSearchPage({ q: "ECO", dept: "no-such-dept", page: 1 });
    // Unknown dept slug resolves to no department filter (page still works).
    expect(wrongDept.activeDepartment).toBeNull();

    const byYear = await getSearchPage({ q: "ECO", year: 1, page: 1 });
    expect(byYear.total).toBe(2);
    const wrongYear = await getSearchPage({ q: "ECO", year: 2, page: 1 });
    expect(wrongYear.total).toBe(0);

    const byExam = await getSearchPage({ q: "ECO", exam: 2024, page: 1 });
    expect(byExam.items.map((item) => item.slug)).toEqual(["eco-101-2024"]);

    const byFormat = await getSearchPage({ q: "ECO", format: "docx", page: 1 });
    expect(byFormat.items.map((item) => item.slug)).toEqual(["eco-101-2023"]);
  });

  it("sorts by newest and by downloads server-side", async () => {
    await seedSearchData();

    const newest = await getSearchPage({ q: "ECO", sort: "new", page: 1 });
    expect(newest.items[0].slug).toBe("eco-101-2023");

    const downloads = await getSearchPage({ q: "ECO", sort: "downloads", page: 1 });
    expect(downloads.items[0].slug).toBe("eco-101-2024");
  });

  it("unpublished and soft-deleted questions never leak into suggestions or results", async () => {
    await seedSearchData();

    const suggestions = await getSearchSuggestions({ q: "eco" });
    const slugs = suggestions.questions.map((q) => q.slug);
    expect(slugs).not.toContain("eco-101-2022-draft");
    expect(slugs).not.toContain("eco-101-2021-unpublished");
    expect(slugs).not.toContain("eco-101-2020-deleted");

    const page = await getSearchPage({ q: "eco", page: 1 });
    const resultSlugs = page.items.map((item) => item.slug);
    expect(resultSlugs).not.toContain("eco-101-2022-draft");
    expect(resultSlugs).not.toContain("eco-101-2021-unpublished");
    expect(resultSlugs).not.toContain("eco-101-2020-deleted");
  });
});
