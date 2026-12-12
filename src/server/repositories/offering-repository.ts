import type { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/client";

const offeringSelect = {
  id: true,
  courseId: true,
  departmentId: true,
  programId: true,
  academicYear: true,
  semester: true,
  syllabusSession: true,
  courseType: true,
  departments: { select: { id: true, nameBn: true, slug: true } },
  programs: { select: { id: true, slug: true, level: true, nameBn: true } },
} as const;

export function listOfferingsForCourse(courseId: bigint) {
  return getPrisma().courseOffering.findMany({
    where: { courseId, deletedAt: null },
    orderBy: [{ academicYear: "asc" }, { semester: "asc" }],
    select: offeringSelect,
  });
}

export function findOfferingById(id: bigint) {
  return getPrisma().courseOffering.findFirst({
    where: { id, deletedAt: null },
    select: offeringSelect,
  });
}

/**
 * Duplicate identity mirrors uq_course_offerings:
 * (course_id, department_id, program_id, COALESCE(syllabus_session, '')).
 * academic_year and semester are attributes, not identity (db/0001_init.sql).
 */
export function findOfferingDuplicate(data: {
  courseId: bigint;
  departmentId: bigint;
  programId: bigint;
  syllabusSession: string | null;
}) {
  return getPrisma().courseOffering.findFirst({
    where: {
      courseId: data.courseId,
      departmentId: data.departmentId,
      programId: data.programId,
      syllabusSession: data.syllabusSession,
      deletedAt: null,
    },
    select: { id: true },
  });
}

export function createOffering(
  tx: Prisma.TransactionClient,
  data: {
    courseId: bigint;
    departmentId: bigint;
    programId: bigint;
    academicYear: number;
    semester: number | null;
    syllabusSession: string | null;
    courseType: "core" | "optional";
  },
) {
  return tx.courseOffering.create({ data });
}

export function updateOffering(
  tx: Prisma.TransactionClient,
  id: bigint,
  data: {
    departmentId: bigint;
    programId: bigint;
    academicYear: number;
    semester: number | null;
    syllabusSession: string | null;
    courseType: "core" | "optional";
  },
) {
  return tx.courseOffering.update({ where: { id }, data });
}

export function softDeleteOffering(tx: Prisma.TransactionClient, id: bigint, at: Date) {
  return tx.courseOffering.update({ where: { id }, data: { deletedAt: at } });
}

export interface OfferingMatrixFilters {
  facultyId?: bigint;
  programId?: bigint;
  academicYear?: number;
  page: number;
  pageSize: number;
}

const matrixCourseSelect = {
  id: true,
  code: true,
  nameBn: true,
  nameEn: true,
  courseOfferings: {
    where: { deletedAt: null },
    select: {
      id: true,
      departmentId: true,
      programId: true,
      academicYear: true,
      semester: true,
      syllabusSession: true,
      courseType: true,
      programs: { select: { id: true, slug: true, level: true, nameBn: true } },
    },
    orderBy: [{ academicYear: "asc" }, { semester: "asc" }],
  },
} as const;

/**
 * Matrix read (A4): paginated courses (rows) with their offerings, plus the
 * department columns. Filters narrow which offerings are returned in cells;
 * course rows are filtered to those having at least one matching offering
 * when a program/year filter is set.
 */
export function listOfferingMatrix(filters: OfferingMatrixFilters) {
  const offeringWhere: Prisma.CourseOfferingWhereInput = { deletedAt: null };
  if (filters.programId) {
    offeringWhere.programId = filters.programId;
  }
  if (filters.academicYear) {
    offeringWhere.academicYear = filters.academicYear;
  }

  const courseWhere: Prisma.CourseWhereInput = { deletedAt: null };
  if (filters.programId || filters.academicYear) {
    courseWhere.courseOfferings = { some: offeringWhere };
  }

  const skip = (filters.page - 1) * filters.pageSize;

  return Promise.all([
    getPrisma().course.findMany({
      where: courseWhere,
      orderBy: [{ code: "asc" }],
      skip,
      take: filters.pageSize,
      select: {
        ...matrixCourseSelect,
        courseOfferings: {
          ...matrixCourseSelect.courseOfferings,
          where: offeringWhere,
        },
      },
    }),
    getPrisma().course.count({ where: courseWhere }),
    getPrisma().department.findMany({
      where: {
        deletedAt: null,
        ...(filters.facultyId ? { facultyId: filters.facultyId } : {}),
      },
      orderBy: [{ sortOrder: "asc" }, { nameBn: "asc" }],
      select: {
        id: true,
        nameBn: true,
        nameEn: true,
        slug: true,
        code: true,
        sortOrder: true,
        isActive: true,
        facultyId: true,
        faculties: { select: { id: true, nameBn: true, sortOrder: true } },
      },
    }),
  ]);
}

export function findCoursesByIds(ids: bigint[]) {
  return getPrisma().course.findMany({
    where: { id: { in: ids }, deletedAt: null },
    select: { id: true },
  });
}

export function findDepartmentsByIds(ids: bigint[]) {
  return getPrisma().department.findMany({
    where: { id: { in: ids }, deletedAt: null },
    select: { id: true },
  });
}
