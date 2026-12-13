import { messages } from "@/lib/messages";
import { getPrisma } from "@/server/db/client";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/server/errors/app-error";
import { writeAudit } from "@/server/repositories/audit-repository";
import * as courses from "@/server/repositories/course-repository";
import * as departments from "@/server/repositories/department-repository";
import * as offerings from "@/server/repositories/offering-repository";
import type { AdminAreaSession } from "@/server/services/auth-service";
import {
  offeringBulkSchema,
  offeringForAllDepartmentsSchema,
  offeringInputSchema,
  type OfferingBulkInput,
  type OfferingForAllDepartmentsInput,
  type OfferingInput,
} from "@/server/validators/course";

function requireSuperAdmin(session: AdminAreaSession): void {
  if (session.user.role !== "super_admin") {
    throw new ForbiddenError(messages.errors.forbidden);
  }
}

function parseOfferingInput(input: unknown): OfferingInput {
  const parsed = offeringInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }
  return parsed.data;
}

function toAuditData(row: {
  courseId: bigint;
  departmentId: bigint;
  programId: bigint;
  academicYear: number;
  semester: number | null;
  syllabusSession: string | null;
  courseType: string;
}) {
  return {
    courseId: row.courseId.toString(),
    departmentId: row.departmentId.toString(),
    programId: row.programId.toString(),
    academicYear: row.academicYear,
    semester: row.semester,
    syllabusSession: row.syllabusSession,
    courseType: row.courseType,
  };
}

async function assertCourseExists(courseId: bigint): Promise<void> {
  if (!(await courses.findCourseById(courseId))) {
    throw new NotFoundError(messages.adminCourses.notFound);
  }
}

async function assertDepartmentExists(departmentId: bigint): Promise<void> {
  if (!(await departments.findDepartmentById(departmentId))) {
    throw new ValidationError(messages.adminOfferings.departmentNotFound);
  }
}

async function assertProgramExists(programId: bigint): Promise<void> {
  if (!(await courses.findProgramById(programId))) {
    throw new ValidationError(messages.adminOfferings.programNotFound);
  }
}

export async function listOfferingsForCourseForAdmin(session: AdminAreaSession, courseId: bigint) {
  requireSuperAdmin(session);
  await assertCourseExists(courseId);
  return offerings.listOfferingsForCourse(courseId);
}

export async function createOfferingForAdmin(
  session: AdminAreaSession,
  courseId: bigint,
  input: unknown,
) {
  requireSuperAdmin(session);
  const data = parseOfferingInput(input);
  await assertCourseExists(courseId);

  const departmentId = BigInt(data.departmentId);
  const programId = BigInt(data.programId);
  await assertDepartmentExists(departmentId);
  await assertProgramExists(programId);

  const semester = data.semester ?? null;
  const syllabusSession = data.syllabusSession ?? null;

  const duplicate = await offerings.findOfferingDuplicate({
    courseId,
    departmentId,
    programId,
    syllabusSession,
  });
  if (duplicate) {
    throw new ConflictError(messages.adminOfferings.duplicate);
  }

  return getPrisma().$transaction(async (tx) => {
    const offering = await offerings.createOffering(tx, {
      courseId,
      departmentId,
      programId,
      academicYear: data.academicYear,
      semester,
      syllabusSession,
      courseType: data.courseType,
    });
    await writeAudit(tx, {
      actorId: session.userId,
      action: "offering.create",
      entityType: "course_offering",
      entityId: offering.id.toString(),
      afterData: toAuditData(offering),
    });
    return offering;
  });
}

/**
 * "সব বিভাগে যুক্ত করুন": one row per ACTIVE department in a single
 * transaction, skipping rows that already exist (idempotent, DATABASE.md §6).
 */
export async function createOfferingsForAllDepartmentsForAdmin(
  session: AdminAreaSession,
  courseId: bigint,
  input: unknown,
) {
  requireSuperAdmin(session);
  const parsed = offeringForAllDepartmentsSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }
  const data: OfferingForAllDepartmentsInput = parsed.data;
  await assertCourseExists(courseId);

  const programId = BigInt(data.programId);
  await assertProgramExists(programId);

  const semester = data.semester ?? null;
  const syllabusSession = data.syllabusSession ?? null;
  const activeDepartments = await departments.listActiveDepartments();

  return getPrisma().$transaction(async (tx) => {
    const created: { id: bigint; departmentId: bigint }[] = [];
    for (const department of activeDepartments) {
      const duplicate = await offerings.findOfferingDuplicate({
        courseId,
        departmentId: department.id,
        programId,
        syllabusSession,
      });
      if (duplicate) {
        continue;
      }
      const offering = await offerings.createOffering(tx, {
        courseId,
        departmentId: department.id,
        programId,
        academicYear: data.academicYear,
        semester,
        syllabusSession,
        courseType: data.courseType,
      });
      await writeAudit(tx, {
        actorId: session.userId,
        action: "offering.create",
        entityType: "course_offering",
        entityId: offering.id.toString(),
        afterData: toAuditData(offering),
      });
      created.push({ id: offering.id, departmentId: department.id });
    }
    return {
      createdCount: created.length,
      skippedCount: activeDepartments.length - created.length,
    };
  });
}

export async function updateOfferingForAdmin(
  session: AdminAreaSession,
  offeringId: bigint,
  input: unknown,
) {
  requireSuperAdmin(session);
  const data = parseOfferingInput(input);

  const existing = await offerings.findOfferingById(offeringId);
  if (!existing) {
    throw new NotFoundError(messages.adminOfferings.notFound);
  }

  const departmentId = BigInt(data.departmentId);
  const programId = BigInt(data.programId);
  await assertDepartmentExists(departmentId);
  await assertProgramExists(programId);

  const semester = data.semester ?? null;
  const syllabusSession = data.syllabusSession ?? null;

  const duplicate = await offerings.findOfferingDuplicate({
    courseId: existing.courseId,
    departmentId,
    programId,
    syllabusSession,
  });
  if (duplicate && duplicate.id !== offeringId) {
    throw new ConflictError(messages.adminOfferings.duplicate);
  }

  return getPrisma().$transaction(async (tx) => {
    const offering = await offerings.updateOffering(tx, offeringId, {
      departmentId,
      programId,
      academicYear: data.academicYear,
      semester,
      syllabusSession,
      courseType: data.courseType,
    });
    await writeAudit(tx, {
      actorId: session.userId,
      action: "offering.update",
      entityType: "course_offering",
      entityId: offeringId.toString(),
      beforeData: toAuditData(existing),
      afterData: toAuditData(offering),
    });
    return offering;
  });
}

export interface OfferingMatrixQuery {
  facultyId?: bigint;
  programId?: bigint;
  academicYear?: number;
  page: number;
  pageSize: number;
}

/** Matrix read (A4): super admin only; managers/students/guests get 403. */
export async function getOfferingMatrixForAdmin(
  session: AdminAreaSession,
  query: OfferingMatrixQuery,
) {
  requireSuperAdmin(session);
  const [rows, total, departmentColumns] = await offerings.listOfferingMatrix(query);
  return {
    rows,
    total,
    page: query.page,
    pageSize: query.pageSize,
    departments: departmentColumns,
  };
}

/**
 * Bulk add (A4): selected course rows × department columns in one
 * transaction, skipping rows that already exist (idempotent).
 */
export async function createOfferingsBulkForAdmin(session: AdminAreaSession, input: unknown) {
  requireSuperAdmin(session);
  const parsed = offeringBulkSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }
  const data: OfferingBulkInput = parsed.data;

  const programId = BigInt(data.programId);
  await assertProgramExists(programId);

  const courseIds = [...new Set(data.courseIds.map((id) => BigInt(id)))];
  const departmentIds = [...new Set(data.departmentIds.map((id) => BigInt(id)))];

  const [foundCourses, foundDepartments] = await Promise.all([
    offerings.findCoursesByIds(courseIds),
    offerings.findDepartmentsByIds(departmentIds),
  ]);
  if (foundCourses.length !== courseIds.length) {
    throw new ValidationError(messages.adminCourses.notFound);
  }
  if (foundDepartments.length !== departmentIds.length) {
    throw new ValidationError(messages.adminOfferings.departmentNotFound);
  }

  const semester = data.semester ?? null;
  const syllabusSession = data.syllabusSession ?? null;

  return getPrisma().$transaction(async (tx) => {
    let createdCount = 0;
    let skippedCount = 0;
    for (const courseId of courseIds) {
      for (const departmentId of departmentIds) {
        const duplicate = await offerings.findOfferingDuplicate({
          courseId,
          departmentId,
          programId,
          syllabusSession,
        });
        if (duplicate) {
          skippedCount++;
          continue;
        }
        const offering = await offerings.createOffering(tx, {
          courseId,
          departmentId,
          programId,
          academicYear: data.academicYear,
          semester,
          syllabusSession,
          courseType: data.courseType,
        });
        await writeAudit(tx, {
          actorId: session.userId,
          action: "offering.create",
          entityType: "course_offering",
          entityId: offering.id.toString(),
          afterData: toAuditData(offering),
        });
        createdCount++;
      }
    }
    return { createdCount, skippedCount };
  });
}

export async function deleteOfferingForAdmin(session: AdminAreaSession, offeringId: bigint) {
  requireSuperAdmin(session);

  const existing = await offerings.findOfferingById(offeringId);
  if (!existing) {
    throw new NotFoundError(messages.adminOfferings.notFound);
  }

  return getPrisma().$transaction(async (tx) => {
    const offering = await offerings.softDeleteOffering(tx, offeringId, new Date());
    await writeAudit(tx, {
      actorId: session.userId,
      action: "offering.delete",
      entityType: "course_offering",
      entityId: offeringId.toString(),
      beforeData: toAuditData(existing),
      afterData: { deletedAt: offering.deletedAt?.toISOString() ?? null },
    });
    return offering;
  });
}
