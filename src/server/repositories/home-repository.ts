import { getPrisma } from "@/server/db/client";

/** Published-only counts for the home stat strip (real numbers, never fabricated). */
export function countPublishedQuestions() {
  return getPrisma().question.count({
    where: { status: "published", deletedAt: null, courses: { deletedAt: null } },
  });
}

export function countActiveDepartments() {
  return getPrisma().department.count({ where: { deletedAt: null, isActive: true } });
}

export function countCoursesWithPublishedQuestions() {
  return getPrisma().course.count({
    where: {
      deletedAt: null,
      questions: { some: { status: "published", deletedAt: null } },
    },
  });
}

const homeDepartmentSelect = {
  id: true,
  code: true,
  slug: true,
  nameBn: true,
  nameEn: true,
  faculties: { select: { sortOrder: true } },
  _count: {
    select: {
      courseOfferings: {
        where: {
          deletedAt: null,
          courses: {
            deletedAt: null,
            questions: { some: { status: "published", deletedAt: null } },
          },
        },
      },
    },
  },
} as const;

/** Active departments with published-question counts, for the home tile grid. */
export function listHomeDepartments() {
  return getPrisma().department.findMany({
    where: { deletedAt: null, isActive: true },
    orderBy: [{ sortOrder: "asc" }, { nameBn: "asc" }],
    select: homeDepartmentSelect,
  });
}

/** Most-downloaded published courses, for the hero popular chips. */
export function listPopularCourses(limit: number) {
  return getPrisma().course.findMany({
    where: {
      deletedAt: null,
      questions: { some: { status: "published", deletedAt: null } },
    },
    orderBy: [{ questions: { _count: "desc" } }, { code: "asc" }],
    take: limit,
    select: { id: true, code: true, codeNormalized: true, nameBn: true, nameEn: true },
  });
}

export function listHomePrograms() {
  return getPrisma().program.findMany({
    where: { deletedAt: null },
    orderBy: [{ sortOrder: "asc" }, { nameBn: "asc" }],
    select: { slug: true, level: true, nameBn: true, nameEn: true },
  });
}
