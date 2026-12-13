// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { generatePublicId } from "@/lib/crypto";
import { getPrisma } from "@/server/db/client";
import { NotFoundError } from "@/server/errors/app-error";
import { getCoursePage } from "@/server/services/public-course-service";
import { getDepartmentPage, getProgramYearPage } from "@/server/services/public-department-service";

const databaseUrl = process.env.DATABASE_URL;
const isTestDatabase = databaseUrl ? new URL(databaseUrl).pathname.endsWith("_test") : false;

const TRUNCATE = `
  TRUNCATE TABLE audit_logs, question_files, questions, course_offerings, courses,
    manager_departments, departments, faculties, programs, exams, sessions, users CASCADE`;

interface Seed {
  departmentSlug: string;
  programSlug: string;
}

async function seedStructure(seed: Seed = { departmentSlug: "economics", programSlug: "honours" }) {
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
  const faculty = await prisma.faculty.create({
    data: { slug: "arts-test", nameBn: "কলা অনুষদ", nameEn: "Faculty of Arts", sortOrder: 1 },
  });
  const department = await prisma.department.create({
    data: {
      facultyId: faculty.id,
      code: "ECO",
      slug: seed.departmentSlug,
      nameBn: "অর্থনীতি",
      nameEn: "Economics",
      sortOrder: 1,
    },
  });
  const program = await prisma.program.create({
    data: {
      level: "honours",
      slug: seed.programSlug,
      nameBn: "অনার্স",
      nameEn: "Honours",
      durationYears: 4,
      sortOrder: 1,
    },
  });
  return { prisma, uploader, faculty, department, program };
}

async function seedCourse(input: {
  code: string;
  courseNameBn: string;
  departmentId: bigint;
  programId: bigint;
  academicYear: number;
  semester?: number;
}) {
  const prisma = getPrisma();
  const course = await prisma.course.create({
    data: { code: input.code, nameBn: input.courseNameBn, nameEn: "Course", credit: 4 },
  });
  await prisma.courseOffering.create({
    data: {
      courseId: course.id,
      departmentId: input.departmentId,
      programId: input.programId,
      academicYear: input.academicYear,
      semester: input.semester ?? null,
    },
  });
  return course;
}

async function seedQuestion(input: {
  courseId: bigint;
  slug: string;
  status: "published" | "draft" | "unpublished";
  examYear: number;
  sessionLabel?: string | null;
  kind?: "regular" | "improvement" | "special";
  deletedAt?: Date | null;
  uploadedBy: bigint;
}) {
  const prisma = getPrisma();
  const exam =
    (await prisma.exam.findFirst({
      where: {
        examYear: input.examYear,
        sessionLabel: input.sessionLabel ?? null,
        kind: input.kind ?? "regular",
        deletedAt: null,
      },
      select: { id: true },
    })) ??
    (await prisma.exam.create({
      data: {
        examYear: input.examYear,
        sessionLabel: input.sessionLabel ?? null,
        kind: input.kind ?? "regular",
      },
    }));
  const question = await prisma.question.create({
    data: {
      courseId: input.courseId,
      examId: exam.id,
      slug: input.slug,
      status: input.status,
      uploadedBy: input.uploadedBy,
      publishedAt: input.status === "published" ? new Date("2026-12-01T00:00:00.000Z") : null,
      deletedAt: input.deletedAt ?? null,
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
      sha256: "c".repeat(64),
      uploadedBy: input.uploadedBy,
    },
  });
  return question;
}

describe.skipIf(!isTestDatabase)("B2 public catalog (published-only)", () => {
  beforeEach(async () => {
    await getPrisma().$executeRawUnsafe(TRUNCATE);
  });

  it("course page lists only published, non-deleted questions", async () => {
    const { department, program, uploader } = await seedStructure();
    const course = await seedCourse({
      code: "ECO 101",
      courseNameBn: "মৌলিক অর্থনীতি",
      departmentId: department.id,
      programId: program.id,
      academicYear: 1,
    });

    await seedQuestion({
      courseId: course.id,
      slug: "eco-101-2024",
      status: "published",
      examYear: 2024,
      uploadedBy: uploader.id,
    });
    await seedQuestion({
      courseId: course.id,
      slug: "eco-101-2023-draft",
      status: "draft",
      examYear: 2023,
      uploadedBy: uploader.id,
    });
    await seedQuestion({
      courseId: course.id,
      slug: "eco-101-2022-unpublished",
      status: "unpublished",
      examYear: 2022,
      uploadedBy: uploader.id,
    });
    await seedQuestion({
      courseId: course.id,
      slug: "eco-101-2021-deleted",
      status: "published",
      examYear: 2021,
      deletedAt: new Date(),
      uploadedBy: uploader.id,
    });

    const page = await getCoursePage("eco-101");
    expect(page.course.code).toBe("ECO 101");
    expect(page.canonicalSlug).toBe("eco-101");
    expect(page.questions.map((q) => q.slug)).toEqual(["eco-101-2024"]);
    expect(page.examYears).toEqual([2024]);
    expect(page.departments.map((d) => d.slug)).toEqual(["economics"]);
    expect(page.context?.departmentSlug).toBe("economics");

    const filtered = await getCoursePage("eco-101", { year: 2023 });
    expect(filtered.questions).toEqual([]);
  });

  it("department counts include only published questions", async () => {
    const { department, program, uploader } = await seedStructure();
    const courseA = await seedCourse({
      code: "ECO 101",
      courseNameBn: "মৌলিক অর্থনীতি",
      departmentId: department.id,
      programId: program.id,
      academicYear: 1,
    });
    const courseB = await seedCourse({
      code: "ECO 102",
      courseNameBn: "অর্থনৈতিক তত্ত্ব",
      departmentId: department.id,
      programId: program.id,
      academicYear: 1,
    });

    await seedQuestion({
      courseId: courseA.id,
      slug: "eco-101-2024",
      status: "published",
      examYear: 2024,
      uploadedBy: uploader.id,
    });
    await seedQuestion({
      courseId: courseA.id,
      slug: "eco-101-2023-draft",
      status: "draft",
      examYear: 2023,
      uploadedBy: uploader.id,
    });
    await seedQuestion({
      courseId: courseB.id,
      slug: "eco-102-2024",
      status: "published",
      examYear: 2024,
      uploadedBy: uploader.id,
    });
    await seedQuestion({
      courseId: courseB.id,
      slug: "eco-102-2022-deleted",
      status: "published",
      examYear: 2022,
      deletedAt: new Date(),
      uploadedBy: uploader.id,
    });

    const page = await getDepartmentPage("economics");
    // Question count: ECO 101 (1 published) + ECO 102 (1 published); draft/
    // deleted never counted. Course count: every offered non-deleted course.
    expect(page.questionCount).toBe(2);
    expect(page.courseCount).toBe(2);
    expect(page.programs.map((p) => p.slug)).toEqual(["honours"]);
    expect(page.activeProgram?.slug).toBe("honours");
    expect(page.years).toEqual([{ year: 1, courseCount: 2, questionCount: 2 }]);
    expect(page.popularCourses.map((c) => c.slug).sort()).toEqual(["eco-101", "eco-102"]);
  });

  it("program-year lists every offered course (0 published questions for draft-only) and filters by semester/search", async () => {
    const { department, program, uploader } = await seedStructure();
    const withSem1 = await seedCourse({
      code: "ECO 101",
      courseNameBn: "মৌলিক অর্থনীতি",
      departmentId: department.id,
      programId: program.id,
      academicYear: 1,
      semester: 1,
    });
    const withSem2 = await seedCourse({
      code: "ECO 102",
      courseNameBn: "অর্থনৈতিক তত্ত্ব",
      departmentId: department.id,
      programId: program.id,
      academicYear: 1,
      semester: 2,
    });
    const draftOnly = await seedCourse({
      code: "ECO 103",
      courseNameBn: "খসড়া কোর্স",
      departmentId: department.id,
      programId: program.id,
      academicYear: 1,
    });

    await seedQuestion({
      courseId: withSem1.id,
      slug: "eco-101-2024",
      status: "published",
      examYear: 2024,
      uploadedBy: uploader.id,
    });
    await seedQuestion({
      courseId: withSem2.id,
      slug: "eco-102-2024",
      status: "published",
      examYear: 2024,
      uploadedBy: uploader.id,
    });
    await seedQuestion({
      courseId: draftOnly.id,
      slug: "eco-103-2024-draft",
      status: "draft",
      examYear: 2024,
      uploadedBy: uploader.id,
    });

    const page = await getProgramYearPage("economics", "honours", 1, {});
    // Draft-only course is listed too (offering-based visibility); its
    // question count stays 0 because only published questions are counted.
    expect(page.total).toBe(3);
    expect(page.courses.map((c) => c.slug).sort()).toEqual(["eco-101", "eco-102", "eco-103"]);
    expect(page.semesters).toEqual([1, 2]);
    expect(page.courses.find((c) => c.slug === "eco-101")?.latestExamYear).toBe(2024);
    expect(page.courses.find((c) => c.slug === "eco-103")?.questionCount).toBe(0);
    expect(page.courses.find((c) => c.slug === "eco-103")?.latestExamYear).toBeNull();

    const sem2 = await getProgramYearPage("economics", "honours", 1, { semester: 2 });
    expect(sem2.courses.map((c) => c.slug)).toEqual(["eco-102"]);

    const searched = await getProgramYearPage("economics", "honours", 1, { q: "eco-102" });
    expect(searched.courses.map((c) => c.slug)).toEqual(["eco-102"]);
  });

  it("throws NotFoundError for missing or inactive department, program and course", async () => {
    const { department } = await seedStructure();
    await getPrisma().department.update({
      where: { id: department.id },
      data: { isActive: false },
    });

    await expect(getDepartmentPage("economics")).rejects.toBeInstanceOf(NotFoundError);
    await expect(getProgramYearPage("economics", "honours", 1, {})).rejects.toBeInstanceOf(
      NotFoundError,
    );
    await expect(getCoursePage("eco-101")).rejects.toBeInstanceOf(NotFoundError);
    await expect(getCoursePage("!!!")).rejects.toBeInstanceOf(NotFoundError);
  });
});
