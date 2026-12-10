import { getPrisma } from "@/server/db/client";
import type { DepartmentRow } from "@/server/validators/department-import";

export function findFacultyBySlug(slug: string) {
  return getPrisma().faculty.findFirst({ where: { slug, deletedAt: null } });
}

export function createFaculty(data: {
  slug: string;
  nameBn: string;
  nameEn: string;
  sortOrder: number;
}) {
  return getPrisma().faculty.create({ data });
}

export function findDepartmentByCodeOrSlug(code: string, slug: string) {
  return getPrisma().department.findFirst({
    where: { OR: [{ code }, { slug }], deletedAt: null },
  });
}

export function createDepartment(facultyId: bigint, data: DepartmentRow) {
  return getPrisma().department.create({
    data: {
      facultyId,
      code: data.code,
      slug: data.slug,
      nameBn: data.nameBn,
      nameEn: data.nameEn,
      sortOrder: data.sortOrder,
    },
  });
}

export function updateDepartment(id: bigint, facultyId: bigint, data: DepartmentRow) {
  return getPrisma().department.update({
    where: { id },
    data: {
      facultyId,
      code: data.code,
      slug: data.slug,
      nameBn: data.nameBn,
      nameEn: data.nameEn,
      sortOrder: data.sortOrder,
    },
  });
}

export function countActiveDepartments() {
  return getPrisma().department.count({ where: { deletedAt: null } });
}
