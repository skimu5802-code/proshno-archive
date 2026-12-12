import { Prisma } from "@/generated/prisma/client";
import { parseCsv } from "@/lib/csv";
import { normalizeCourseCode } from "@/lib/course-code";
import { messages } from "@/lib/messages";
import { getPrisma } from "@/server/db/client";
import { ForbiddenError, ValidationError } from "@/server/errors/app-error";
import { writeAudit } from "@/server/repositories/audit-repository";
import * as departments from "@/server/repositories/department-repository";
import * as imports from "@/server/repositories/import-repository";
import * as offerings from "@/server/repositories/offering-repository";
import type { AdminAreaSession } from "@/server/services/auth-service";
import { getSettings } from "@/server/services/settings-service";
import {
  DEPARTMENT_CSV_HEADERS,
  departmentRowSchema,
  type DepartmentRow,
} from "@/server/validators/department-import";
import {
  COURSE_OFFERING_CSV_HEADERS,
  courseOfferingRowSchema,
  importTypeSchema,
  type CourseOfferingRow,
  type ImportType,
} from "@/server/validators/import";

const PREVIEW_LIMIT = 20;
const DEFAULT_MAX_IMPORT_MB = 5;

function requireSuperAdmin(session: AdminAreaSession): void {
  if (session.user.role !== "super_admin") {
    throw new ForbiddenError(messages.errors.forbidden);
  }
}

function parseImportType(value: unknown): ImportType {
  const parsed = importTypeSchema.safeParse(value);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }
  return parsed.data;
}

async function maxImportBytes(): Promise<number> {
  const settings = await getSettings();
  const mb = typeof settings.max_upload_mb === "number" ? settings.max_upload_mb : DEFAULT_MAX_IMPORT_MB;
  return mb * 1024 * 1024;
}

export interface ImportPreviewRow {
  rowNumber: number;
  ok: boolean;
  errors: string[];
  values: Record<string, string>;
}

export interface ImportPreview {
  type: ImportType;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  headerOk: boolean;
  headerError: string | null;
  rows: ImportPreviewRow[];
}

function headerMatches(header: string[] | undefined, expected: readonly string[]): boolean {
  return Boolean(header && header.map((cell) => cell.trim()).join(",") === expected.join(","));
}

function rowValues(
  headers: readonly string[],
  cells: string[],
): Record<string, string> {
  return Object.fromEntries(
    headers.map((name, column) => [name, (cells[column] ?? "").trim()]),
  );
}

function validateDepartmentRow(values: Record<string, string>): { ok: boolean; errors: string[] } {
  const parsed = departmentRowSchema.safeParse({
    facultySlug: values.faculty_slug,
    code: values.code,
    slug: values.slug,
    nameBn: values.name_bn,
    nameEn: values.name_en,
    sortOrder: values.sort_order,
  });
  if (parsed.success) {
    return { ok: true, errors: [] };
  }
  return { ok: false, errors: parsed.error.issues.map((issue) => issue.message) };
}

function validateCourseOfferingRow(values: Record<string, string>): {
  ok: boolean;
  errors: string[];
  data?: CourseOfferingRow;
} {
  const parsed = courseOfferingRowSchema.safeParse({
    courseCode: values.course_code,
    courseNameBn: values.course_name_bn,
    courseNameEn: values.course_name_en,
    credit: values.credit,
    departmentSlug: values.department_slug,
    programSlug: values.program_slug,
    academicYear: values.academic_year,
    semester: values.semester,
    syllabusSession: values.syllabus_session || null,
    courseType: values.course_type || "core",
  });
  if (!parsed.success) {
    return { ok: false, errors: parsed.error.issues.map((issue) => issue.message) };
  }
  return { ok: true, errors: [], data: parsed.data };
}

export async function previewImportForAdmin(
  session: AdminAreaSession,
  typeInput: unknown,
  csvText: string,
  byteLength: number,
): Promise<ImportPreview> {
  requireSuperAdmin(session);
  const type = parseImportType(typeInput);

  if (byteLength > (await maxImportBytes())) {
    throw new ValidationError(messages.adminImports.fileTooLarge);
  }

  const rows = parseCsv(csvText);
  const [header, ...dataRows] = rows;
  const expected = type === "departments" ? DEPARTMENT_CSV_HEADERS : COURSE_OFFERING_CSV_HEADERS;
  const headerOk = headerMatches(header, expected);

  if (!headerOk) {
    return {
      type,
      totalRows: dataRows.length,
      validRows: 0,
      invalidRows: dataRows.length,
      headerOk: false,
      headerError: messages.adminImports.headerInvalid,
      rows: [],
    };
  }

  const previewRows: ImportPreviewRow[] = [];
  let validRows = 0;

  for (const [index, cells] of dataRows.entries()) {
    const values = rowValues(expected, cells);
    const result =
      type === "departments" ? validateDepartmentRow(values) : validateCourseOfferingRow(values);
    if (result.ok) {
      validRows++;
    }
    if (previewRows.length < PREVIEW_LIMIT) {
      previewRows.push({
        rowNumber: index + 2,
        ok: result.ok,
        errors: result.errors,
        values,
      });
    }
  }

  return {
    type,
    totalRows: dataRows.length,
    validRows,
    invalidRows: dataRows.length - validRows,
    headerOk: true,
    headerError: null,
    rows: previewRows,
  };
}

export async function listImportJobsForAdmin(
  session: AdminAreaSession,
  page: number,
  pageSize: number,
) {
  requireSuperAdmin(session);
  const [rows, total] = await imports.listImportJobs(page, pageSize);
  return { rows, total, page, pageSize };
}

const FACULTY_META: Record<string, { nameBn: string; nameEn: string; sortOrder: number }> = {
  arts: { nameBn: "কলা অনুষদ", nameEn: "Arts", sortOrder: 1 },
  "social-science": { nameBn: "সমাজবিজ্ঞান অনুষদ", nameEn: "Social Science", sortOrder: 2 },
  "business-studies": {
    nameBn: "ব্যবসা অধ্যয়ন অনুষদ",
    nameEn: "Business Studies",
    sortOrder: 3,
  },
  science: { nameBn: "বিজ্ঞান অনুষদ", nameEn: "Science", sortOrder: 4 },
  "life-earth-science": {
    nameBn: "জীব ও ভূ-বিজ্ঞান অনুষদ",
    nameEn: "Life & Earth Science",
    sortOrder: 5,
  },
};

interface RowError {
  row: number;
  message: string;
}

async function importDepartmentRow(
  session: AdminAreaSession,
  row: DepartmentRow,
): Promise<void> {
  const facultyMeta = FACULTY_META[row.facultySlug];
  if (!facultyMeta) {
    throw new ValidationError(messages.adminImports.unknownFaculty);
  }

  await getPrisma().$transaction(async (tx) => {
    let faculty = await tx.faculty.findFirst({
      where: { slug: row.facultySlug, deletedAt: null },
    });
    if (!faculty) {
      faculty = await tx.faculty.create({
        data: { slug: row.facultySlug, ...facultyMeta },
      });
      await writeAudit(tx, {
        actorId: session.userId,
        action: "faculty.create",
        entityType: "faculty",
        entityId: faculty.id.toString(),
        afterData: {
          slug: faculty.slug,
          nameBn: faculty.nameBn,
          nameEn: faculty.nameEn,
          sortOrder: faculty.sortOrder,
          source: "import",
        },
      });
    }

    const existing = await tx.department.findFirst({
      where: { OR: [{ code: row.code }, { slug: row.slug }], deletedAt: null },
    });

    if (existing) {
      const updated = await tx.department.update({
        where: { id: existing.id },
        data: {
          facultyId: faculty.id,
          code: row.code,
          slug: row.slug,
          nameBn: row.nameBn,
          nameEn: row.nameEn,
          sortOrder: row.sortOrder,
        },
      });
      await writeAudit(tx, {
        actorId: session.userId,
        action: "department.update",
        entityType: "department",
        entityId: updated.id.toString(),
        beforeData: {
          code: existing.code,
          slug: existing.slug,
          nameBn: existing.nameBn,
          nameEn: existing.nameEn,
          sortOrder: existing.sortOrder,
        },
        afterData: {
          code: updated.code,
          slug: updated.slug,
          nameBn: updated.nameBn,
          nameEn: updated.nameEn,
          sortOrder: updated.sortOrder,
          source: "import",
        },
      });
    } else {
      const created = await tx.department.create({
        data: {
          facultyId: faculty.id,
          code: row.code,
          slug: row.slug,
          nameBn: row.nameBn,
          nameEn: row.nameEn,
          sortOrder: row.sortOrder,
        },
      });
      await writeAudit(tx, {
        actorId: session.userId,
        action: "department.create",
        entityType: "department",
        entityId: created.id.toString(),
        afterData: {
          code: created.code,
          slug: created.slug,
          nameBn: created.nameBn,
          nameEn: created.nameEn,
          sortOrder: created.sortOrder,
          source: "import",
        },
      });
    }
  });
}

async function importCourseOfferingRow(
  session: AdminAreaSession,
  row: CourseOfferingRow,
): Promise<void> {
  const program = await imports.findProgramBySlug(row.programSlug);
  if (!program) {
    throw new ValidationError(messages.adminImports.unknownProgram);
  }

  const normalized = normalizeCourseCode(row.courseCode);
  const credit =
    row.credit != null ? new Prisma.Decimal(row.credit) : null;
  const nameBn = row.courseNameBn.trim() ? row.courseNameBn.trim() : null;
  const nameEn = row.courseNameEn.trim() ? row.courseNameEn.trim() : null;

  await getPrisma().$transaction(async (tx) => {
    let course = await tx.course.findFirst({
      where: { codeNormalized: normalized, deletedAt: null },
      select: { id: true, code: true, nameBn: true, nameEn: true, credit: true },
    });

    if (!course) {
      course = await tx.course.create({
        data: { code: row.courseCode.trim(), nameBn, nameEn, credit },
        select: { id: true, code: true, nameBn: true, nameEn: true, credit: true },
      });
      await writeAudit(tx, {
        actorId: session.userId,
        action: "course.create",
        entityType: "course",
        entityId: course.id.toString(),
        afterData: {
          code: course.code,
          nameBn: course.nameBn,
          nameEn: course.nameEn,
          credit: course.credit?.toString() ?? null,
          source: "import",
        },
      });
    }

    const departmentIds: bigint[] = [];
    if (row.departmentSlug === "ALL") {
      const active = await departments.listActiveDepartments();
      departmentIds.push(...active.map((dept) => dept.id));
    } else {
      const department = await imports.findDepartmentBySlug(row.departmentSlug);
      if (!department) {
        throw new ValidationError(messages.adminImports.unknownDepartment);
      }
      departmentIds.push(department.id);
    }

    for (const departmentId of departmentIds) {
      const duplicate = await offerings.findOfferingDuplicate({
        courseId: course.id,
        departmentId,
        programId: program.id,
        syllabusSession: row.syllabusSession,
      });
      if (duplicate) {
        continue;
      }
      const offering = await offerings.createOffering(tx, {
        courseId: course.id,
        departmentId,
        programId: program.id,
        academicYear: row.academicYear,
        semester: row.semester,
        syllabusSession: row.syllabusSession,
        courseType: row.courseType,
      });
      await writeAudit(tx, {
        actorId: session.userId,
        action: "offering.create",
        entityType: "course_offering",
        entityId: offering.id.toString(),
        afterData: {
          courseId: course.id.toString(),
          departmentId: departmentId.toString(),
          programId: program.id.toString(),
          academicYear: row.academicYear,
          semester: row.semester,
          syllabusSession: row.syllabusSession,
          courseType: row.courseType,
          source: "import",
        },
      });
    }
  });
}

export async function runImportForAdmin(
  session: AdminAreaSession,
  typeInput: unknown,
  fileNameInput: unknown,
  csvText: string,
  byteLength: number,
) {
  requireSuperAdmin(session);
  const type = parseImportType(typeInput);
  const fileName =
    typeof fileNameInput === "string" && fileNameInput.trim()
      ? fileNameInput.trim().slice(0, 200)
      : "import.csv";

  if (byteLength > (await maxImportBytes())) {
    throw new ValidationError(messages.adminImports.fileTooLarge);
  }

  const job = await imports.createImportJob({ type, fileName, createdBy: session.userId });
  await getPrisma().$transaction(async (tx) => {
    await imports.updateImportJob(tx, job.id, { status: "running" });
  });

  const rows = parseCsv(csvText);
  const [header, ...dataRows] = rows;
  const expected = type === "departments" ? DEPARTMENT_CSV_HEADERS : COURSE_OFFERING_CSV_HEADERS;
  const errors: RowError[] = [];
  let okRows = 0;

  if (!headerMatches(header, expected)) {
    errors.push({ row: 1, message: messages.adminImports.headerInvalid });
  } else {
    for (const [index, cells] of dataRows.entries()) {
      const rowNumber = index + 2;
      const values = rowValues(expected, cells);
      try {
        if (type === "departments") {
          const parsed = departmentRowSchema.safeParse({
            facultySlug: values.faculty_slug,
            code: values.code,
            slug: values.slug,
            nameBn: values.name_bn,
            nameEn: values.name_en,
            sortOrder: values.sort_order,
          });
          if (!parsed.success) {
            throw new ValidationError(parsed.error.issues.map((i) => i.message).join("; "));
          }
          await importDepartmentRow(session, parsed.data);
        } else {
          const validated = validateCourseOfferingRow(values);
          if (!validated.ok || !validated.data) {
            throw new ValidationError(validated.errors.join("; "));
          }
          await importCourseOfferingRow(session, validated.data);
        }
        okRows++;
      } catch (error) {
        const message =
          error instanceof ValidationError
            ? error.message
            : messages.adminImports.rowSaveFailed;
        errors.push({ row: rowNumber, message });
      }
    }
  }

  const failedRows = errors.length;
  const status = failedRows === 0 ? "completed" : okRows > 0 ? "completed" : "failed";
  const finishedAt = new Date();

  await getPrisma().$transaction(async (tx) => {
    await imports.updateImportJob(tx, job.id, {
      status,
      totalRows: dataRows.length,
      okRows,
      failedRows,
      errorReport: errors.length > 0 ? (errors as unknown as Prisma.InputJsonValue) : undefined,
      finishedAt,
    });
    await writeAudit(tx, {
      actorId: session.userId,
      action: "import.run",
      entityType: "import_job",
      entityId: job.id.toString(),
      afterData: {
        type,
        fileName,
        totalRows: dataRows.length,
        okRows,
        failedRows,
        status,
      },
    });
  });

  return {
    jobId: job.id.toString(),
    type,
    totalRows: dataRows.length,
    okRows,
    failedRows,
    errors,
    status,
  };
}
