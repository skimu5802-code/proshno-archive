import type { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/client";

export interface CourseListFilters {
  search: string;
  departmentId?: bigint;
  programId?: bigint;
  academicYear?: number;
  noOfferings: boolean;
  /** Manager scoping: restrict to courses offered in these departments. */
  departmentIds?: bigint[];
  page: number;
  pageSize: number;
}

const courseListSelect = {
  id: true,
  code: true,
  codeNormalized: true,
  nameBn: true,
  nameEn: true,
  credit: true,
  _count: {
    select: {
      questions: { where: { deletedAt: null } },
      courseOfferings: { where: { deletedAt: null } },
    },
  },
  courseOfferings: {
    where: { deletedAt: null },
    select: {
      departments: { select: { id: true, nameBn: true, slug: true } },
    },
    take: 50,
  },
} as const;

function buildCourseWhere(filters: CourseListFilters): Prisma.CourseWhereInput {
  const term = filters.search.trim();
  const where: Prisma.CourseWhereInput = { deletedAt: null };

  if (term) {
    where.OR = [
      { code: { contains: term, mode: "insensitive" } },
      { nameBn: { contains: term, mode: "insensitive" } },
      { nameEn: { contains: term, mode: "insensitive" } },
    ];
  }

  const offeringWhere: Prisma.CourseOfferingWhereInput = { deletedAt: null };
  if (filters.departmentId) {
    offeringWhere.departmentId = filters.departmentId;
  }
  if (filters.programId) {
    offeringWhere.programId = filters.programId;
  }
  if (filters.academicYear) {
    offeringWhere.academicYear = filters.academicYear;
  }
  if (filters.departmentIds) {
    // Intersect with an explicit department filter instead of overwriting it.
    offeringWhere.departmentId = filters.departmentId
      ? { in: filters.departmentIds.filter((id) => id === filters.departmentId) }
      : { in: filters.departmentIds };
  }

  const hasOfferingFilter =
    filters.departmentId !== undefined ||
    filters.programId !== undefined ||
    filters.academicYear !== undefined ||
    filters.departmentIds !== undefined;

  if (filters.noOfferings) {
    where.courseOfferings = { none: { deletedAt: null } };
  } else if (hasOfferingFilter) {
    where.courseOfferings = { some: offeringWhere };
  }

  return where;
}

export function listCourses(filters: CourseListFilters) {
  const where = buildCourseWhere(filters);
  const skip = (filters.page - 1) * filters.pageSize;
  return Promise.all([
    getPrisma().course.findMany({
      where,
      orderBy: [{ code: "asc" }],
      skip,
      take: filters.pageSize,
      select: courseListSelect,
    }),
    getPrisma().course.count({ where }),
  ]);
}

export function findCourseById(id: bigint) {
  return getPrisma().course.findFirst({
    where: { id, deletedAt: null },
    select: {
      id: true,
      code: true,
      codeNormalized: true,
      nameBn: true,
      nameEn: true,
      credit: true,
      _count: { select: { questions: { where: { deletedAt: null } } } },
    },
  });
}

export function findCourseByNormalizedCode(codeNormalized: string) {
  return getPrisma().course.findFirst({
    where: { codeNormalized, deletedAt: null },
    select: { id: true, code: true, nameBn: true, nameEn: true },
  });
}

export function createCourseRecord(
  tx: Prisma.TransactionClient,
  data: {
    code: string;
    nameBn: string | null;
    nameEn: string | null;
    credit: Prisma.Decimal | null;
  },
) {
  return tx.course.create({ data });
}

export function updateCourseRecord(
  tx: Prisma.TransactionClient,
  id: bigint,
  data: {
    code: string;
    nameBn: string | null;
    nameEn: string | null;
    credit: Prisma.Decimal | null;
  },
) {
  return tx.course.update({ where: { id }, data });
}

export function softDeleteCourse(tx: Prisma.TransactionClient, id: bigint, at: Date) {
  return tx.course.update({ where: { id }, data: { deletedAt: at } });
}

export function countCourseQuestions(id: bigint) {
  return getPrisma().question.count({ where: { courseId: id, deletedAt: null } });
}

export function listPrograms() {
  return getPrisma().program.findMany({
    where: { deletedAt: null },
    orderBy: [{ sortOrder: "asc" }, { nameBn: "asc" }],
    select: { id: true, slug: true, level: true, nameBn: true, nameEn: true },
  });
}

export function findProgramById(id: bigint) {
  return getPrisma().program.findFirst({
    where: { id, deletedAt: null },
    select: { id: true },
  });
}
