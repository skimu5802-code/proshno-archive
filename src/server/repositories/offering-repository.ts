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

export function findOfferingDuplicate(data: {
  courseId: bigint;
  departmentId: bigint;
  programId: bigint;
  academicYear: number;
  semester: number | null;
  syllabusSession: string | null;
}) {
  return getPrisma().courseOffering.findFirst({
    where: {
      courseId: data.courseId,
      departmentId: data.departmentId,
      programId: data.programId,
      academicYear: data.academicYear,
      semester: data.semester,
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
  },
) {
  return tx.courseOffering.update({ where: { id }, data });
}

export function softDeleteOffering(tx: Prisma.TransactionClient, id: bigint, at: Date) {
  return tx.courseOffering.update({ where: { id }, data: { deletedAt: at } });
}
