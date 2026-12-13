import { getPrisma } from "@/server/db/client";

/**
 * Sitemap data (B6): only published, non-deleted, active content appears —
 * the same visibility rules as every public page.
 */

export function listSitemapDepartments() {
  return getPrisma().department.findMany({
    where: { deletedAt: null, isActive: true },
    orderBy: [{ sortOrder: "asc" }, { nameBn: "asc" }],
    select: { slug: true, updatedAt: true },
  });
}

export function listSitemapProgramYears() {
  return getPrisma().courseOffering.findMany({
    where: {
      deletedAt: null,
      departments: { deletedAt: null, isActive: true },
      programs: { deletedAt: null },
      courses: {
        deletedAt: null,
        questions: { some: { status: "published", deletedAt: null } },
      },
    },
    distinct: ["departmentId", "programId", "academicYear"],
    orderBy: [{ departmentId: "asc" }, { programId: "asc" }, { academicYear: "asc" }],
    select: {
      academicYear: true,
      updatedAt: true,
      departments: { select: { slug: true } },
      programs: { select: { slug: true } },
    },
  });
}

export function listSitemapCourses() {
  return getPrisma().course.findMany({
    where: {
      deletedAt: null,
      questions: { some: { status: "published", deletedAt: null } },
    },
    orderBy: [{ code: "asc" }],
    select: { code: true, updatedAt: true },
  });
}

export function listSitemapQuestions() {
  return getPrisma().question.findMany({
    where: {
      status: "published",
      deletedAt: null,
      publishedAt: { not: null },
      courses: { deletedAt: null },
      exams: { deletedAt: null },
    },
    orderBy: [{ publishedAt: "desc" }],
    select: { slug: true, updatedAt: true },
  });
}
