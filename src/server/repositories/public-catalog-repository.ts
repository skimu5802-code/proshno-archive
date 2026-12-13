import { getPrisma } from "@/server/db/client";

/**
 * Catalog queries for the public department / program-year / course pages
 * (B2). Question reads and counts are published-only (`status = 'published'`
 * + `deleted_at IS NULL`); course listings include every non-deleted course
 * that has a non-deleted offering, so a course with no published question
 * still shows its empty state instead of disappearing. Departments must be
 * active. Unpublished content can never leak through a count or a list.
 */

const publishedQuestionWhere = {
  status: "published" as const,
  deletedAt: null,
  publishedAt: { not: null },
};

const publicCourseWhere = {
  deletedAt: null,
  courseOfferings: { some: { deletedAt: null, departments: { deletedAt: null } } },
};

const departmentPageSelect = {
  id: true,
  code: true,
  slug: true,
  nameBn: true,
  nameEn: true,
  faculties: { select: { nameBn: true, nameEn: true, sortOrder: true } },
} as const;

export function findPublicDepartmentBySlug(slug: string) {
  return getPrisma().department.findFirst({
    where: { slug, deletedAt: null, isActive: true },
    select: departmentPageSelect,
  });
}

export function countCoursesForDepartment(departmentId: bigint) {
  return getPrisma().course.count({
    where: {
      deletedAt: null,
      courseOfferings: { some: { departmentId, deletedAt: null } },
    },
  });
}

export function countPublishedQuestionsForDepartmentOfferings(departmentId: bigint) {
  return getPrisma().question.count({
    where: {
      ...publishedQuestionWhere,
      courses: {
        deletedAt: null,
        courseOfferings: { some: { departmentId, deletedAt: null } },
      },
      exams: { deletedAt: null },
    },
  });
}

export function listDepartmentPrograms(departmentId: bigint) {
  return getPrisma().program.findMany({
    where: {
      deletedAt: null,
      courseOfferings: {
        some: {
          departmentId,
          deletedAt: null,
          courses: { deletedAt: null },
        },
      },
    },
    orderBy: [{ sortOrder: "asc" }, { nameBn: "asc" }],
    select: { slug: true, nameBn: true, nameEn: true, durationYears: true },
  });
}

export function listDepartmentProgramYears(input: {
  departmentId: bigint;
  programSlug: string;
}) {
  return getPrisma().courseOffering.findMany({
    where: {
      departmentId: input.departmentId,
      deletedAt: null,
      programs: { slug: input.programSlug, deletedAt: null },
      courses: { deletedAt: null },
    },
    orderBy: [{ academicYear: "asc" }],
    select: {
      academicYear: true,
      courses: {
        select: {
          id: true,
          questions: {
            where: { status: "published", deletedAt: null, exams: { deletedAt: null } },
            select: { id: true },
          },
        },
      },
    },
  });
}

export function listPopularCoursesForDepartment(input: {
  departmentId: bigint;
  limit: number;
}) {
  return getPrisma().course.findMany({
    where: {
      ...publicCourseWhere,
      courseOfferings: {
        some: { departmentId: input.departmentId, deletedAt: null },
      },
    },
    orderBy: [{ questions: { _count: "desc" } }, { code: "asc" }],
    take: input.limit,
    select: {
      id: true,
      code: true,
      codeNormalized: true,
      nameBn: true,
      nameEn: true,
      credit: true,
      _count: {
        select: {
          questions: {
            where: { status: "published", deletedAt: null, exams: { deletedAt: null } },
          },
        },
      },
    },
  });
}

export function findPublicProgram(departmentId: bigint, programSlug: string) {
  return getPrisma().courseOffering.findFirst({
    where: {
      departmentId,
      deletedAt: null,
      programs: { slug: programSlug, deletedAt: null },
      courses: { deletedAt: null },
    },
    select: {
      programs: { select: { slug: true, nameBn: true, nameEn: true, durationYears: true } },
    },
  });
}

export interface ProgramYearCourseFilters {
  departmentId: bigint;
  programSlug: string;
  academicYear: number;
  search?: string;
  semester?: number;
  sort: "code" | "questions";
  page: number;
  pageSize: number;
}

export function listProgramYearCourses(filters: ProgramYearCourseFilters) {
  const term = filters.search?.trim();
  const where = {
    deletedAt: null,
    courseOfferings: {
      some: {
        departmentId: filters.departmentId,
        academicYear: filters.academicYear,
        deletedAt: null,
        ...(filters.semester !== undefined ? { semester: filters.semester } : {}),
        programs: { slug: filters.programSlug, deletedAt: null },
      },
    },
    ...(term
      ? {
          OR: [
            { code: { contains: term, mode: "insensitive" as const } },
            { codeNormalized: term.replace(/[\s\-_.]+/g, "").toUpperCase() },
            { nameBn: { contains: term, mode: "insensitive" as const } },
            { nameEn: { contains: term, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  return Promise.all([
    getPrisma().course.findMany({
      where,
      orderBy:
        filters.sort === "questions"
          ? [{ questions: { _count: "desc" } }, { code: "asc" }]
          : [{ code: "asc" }],
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
      select: {
        id: true,
        code: true,
        codeNormalized: true,
        nameBn: true,
        nameEn: true,
        credit: true,
        courseOfferings: {
          where: {
            departmentId: filters.departmentId,
            academicYear: filters.academicYear,
            deletedAt: null,
            programs: { slug: filters.programSlug, deletedAt: null },
          },
          select: { semester: true },
          take: 1,
        },
        questions: {
          where: { status: "published", deletedAt: null, exams: { deletedAt: null } },
          select: { exams: { select: { examYear: true } } },
        },
      },
    }),
    getPrisma().course.count({ where }),
  ]);
}

export function listProgramYearSemesters(input: {
  departmentId: bigint;
  programSlug: string;
  academicYear: number;
}) {
  return getPrisma().courseOffering.findMany({
    where: {
      departmentId: input.departmentId,
      academicYear: input.academicYear,
      deletedAt: null,
      semester: { not: null },
      programs: { slug: input.programSlug, deletedAt: null },
      courses: { deletedAt: null },
    },
    orderBy: [{ semester: "asc" }],
    select: { semester: true },
  });
}

export function findPublicCourseByNormalizedCode(codeNormalized: string) {
  return getPrisma().course.findFirst({
    where: { codeNormalized, deletedAt: null },
    select: {
      id: true,
      code: true,
      codeNormalized: true,
      nameBn: true,
      nameEn: true,
      credit: true,
      courseOfferings: {
        where: { deletedAt: null, departments: { deletedAt: null, isActive: true } },
        orderBy: [{ departments: { sortOrder: "asc" } }, { departments: { nameBn: "asc" } }],
        select: {
          academicYear: true,
          semester: true,
          syllabusSession: true,
          departments: { select: { id: true, slug: true, nameBn: true, nameEn: true } },
          programs: { select: { slug: true, nameBn: true, nameEn: true } },
        },
      },
    },
  });
}

export function listPublishedQuestionsForCourse(input: {
  courseId: bigint;
  examYear?: number;
}) {
  return getPrisma().question.findMany({
    where: {
      courseId: input.courseId,
      ...publishedQuestionWhere,
      courses: { deletedAt: null },
      exams: {
        deletedAt: null,
        ...(input.examYear !== undefined ? { examYear: input.examYear } : {}),
      },
    },
    orderBy: [{ exams: { examYear: "desc" } }, { exams: { sessionLabel: "desc" } }, { id: "asc" }],
    select: {
      id: true,
      slug: true,
      variant: true,
      exams: { select: { examYear: true, sessionLabel: true, kind: true } },
      questionFiles: {
        where: { deletedAt: null },
        select: { format: true, sizeBytes: true },
      },
    },
  });
}

export function listCourseExamYears(courseId: bigint) {
  return getPrisma().question.findMany({
    where: {
      courseId,
      ...publishedQuestionWhere,
      courses: { deletedAt: null },
      exams: { deletedAt: null },
    },
    orderBy: [{ exams: { examYear: "desc" } }],
    select: { exams: { select: { examYear: true } } },
  });
}

export function listAdjacentCourses(input: {
  departmentId: bigint;
  academicYear: number;
  excludeCourseId: bigint;
  limit: number;
}) {
  return getPrisma().course.findMany({
    where: {
      id: { not: input.excludeCourseId },
      deletedAt: null,
      courseOfferings: {
        some: {
          departmentId: input.departmentId,
          academicYear: input.academicYear,
          deletedAt: null,
          departments: { deletedAt: null, isActive: true },
        },
      },
    },
    orderBy: [{ code: "asc" }],
    take: input.limit,
    select: { id: true, code: true, codeNormalized: true, nameBn: true, nameEn: true },
  });
}
