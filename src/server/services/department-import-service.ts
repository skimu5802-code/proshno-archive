import { parseCsv } from "@/lib/csv";
import * as departments from "@/server/repositories/department-repository";
import {
  DEPARTMENT_CSV_HEADERS,
  departmentRowSchema,
  type DepartmentRow,
} from "@/server/validators/department-import";

const FACULTIES: Record<string, { nameBn: string; nameEn: string; sortOrder: number }> = {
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

export interface DepartmentImportResult {
  totalRows: number;
  okRows: number;
  failedRows: number;
  errors: string[];
}

/** Imports departments idempotently: existing code/slug rows are updated, never duplicated. */
export async function importDepartments(csv: string): Promise<DepartmentImportResult> {
  const rows = parseCsv(csv);
  const [header, ...dataRows] = rows;
  const result: DepartmentImportResult = {
    totalRows: dataRows.length,
    okRows: 0,
    failedRows: 0,
    errors: [],
  };

  if (!header || header.map((cell) => cell.trim()).join(",") !== DEPARTMENT_CSV_HEADERS.join(",")) {
    result.errors.push(`CSV header must be: ${DEPARTMENT_CSV_HEADERS.join(",")}`);
    result.failedRows = dataRows.length;
    return result;
  }

  for (const [index, cells] of dataRows.entries()) {
    const values = Object.fromEntries(
      DEPARTMENT_CSV_HEADERS.map((name, column) => [name, (cells[column] ?? "").trim()]),
    );
    const parsed = departmentRowSchema.safeParse({
      facultySlug: values.faculty_slug,
      code: values.code,
      slug: values.slug,
      nameBn: values.name_bn,
      nameEn: values.name_en,
      sortOrder: values.sort_order,
    });
    if (!parsed.success) {
      result.failedRows++;
      result.errors.push(
        `row ${index + 2}: ${parsed.error.issues.map((issue) => issue.message).join("; ")}`,
      );
      continue;
    }

    const row: DepartmentRow = parsed.data;
    const facultyMeta = FACULTIES[row.facultySlug];
    if (!facultyMeta) {
      result.failedRows++;
      result.errors.push(`row ${index + 2}: unknown faculty_slug`);
      continue;
    }

    try {
      let faculty = await departments.findFacultyBySlug(row.facultySlug);
      if (!faculty) {
        faculty = await departments.createFaculty({ slug: row.facultySlug, ...facultyMeta });
      }
      const existing = await departments.findDepartmentByCodeOrSlug(row.code, row.slug);
      if (existing) {
        await departments.updateDepartment(existing.id, faculty.id, row);
      } else {
        await departments.createDepartment(faculty.id, row);
      }
      result.okRows++;
    } catch {
      result.failedRows++;
      result.errors.push(`row ${index + 2}: could not be saved`);
    }
  }
  return result;
}
