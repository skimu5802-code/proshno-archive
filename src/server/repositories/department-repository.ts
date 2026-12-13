import type { Prisma } from "@/generated/prisma/client";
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

const departmentListSelect = {
  id: true,
  code: true,
  slug: true,
  nameBn: true,
  nameEn: true,
  sortOrder: true,
  isActive: true,
  facultyId: true,
  faculties: { select: { id: true, slug: true, nameBn: true, nameEn: true, sortOrder: true } },
  _count: {
    select: {
      courseOfferings: { where: { deletedAt: null } },
      managerDepartments: true,
    },
  },
} as const;

export function listDepartments(search: string) {
  const term = search.trim();
  return getPrisma().department.findMany({
    where: {
      deletedAt: null,
      ...(term
        ? {
            OR: [
              { nameBn: { contains: term, mode: "insensitive" as const } },
              { nameEn: { contains: term, mode: "insensitive" as const } },
              { code: { contains: term.toUpperCase() } },
              { slug: { contains: term.toLowerCase() } },
            ],
          }
        : {}),
    },
    orderBy: [{ sortOrder: "asc" }, { nameBn: "asc" }],
    select: departmentListSelect,
  });
}

export function findDepartmentById(id: bigint) {
  return getPrisma().department.findFirst({
    where: { id, deletedAt: null },
    select: departmentListSelect,
  });
}

export function findDepartmentBySlug(slug: string) {
  return getPrisma().department.findFirst({
    where: { slug, deletedAt: null },
    select: { id: true },
  });
}

export function findDepartmentByCode(code: string) {
  return getPrisma().department.findFirst({
    where: { code, deletedAt: null },
    select: { id: true },
  });
}

export function listFaculties() {
  return getPrisma().faculty.findMany({
    where: { deletedAt: null },
    orderBy: [{ sortOrder: "asc" }, { nameBn: "asc" }],
    select: { id: true, slug: true, nameBn: true, nameEn: true, sortOrder: true },
  });
}

export function findFacultyById(id: bigint) {
  return getPrisma().faculty.findFirst({
    where: { id, deletedAt: null },
    select: { id: true },
  });
}

export function createDepartmentRecord(
  tx: Prisma.TransactionClient,
  data: {
    facultyId: bigint | null;
    code: string;
    slug: string;
    nameBn: string;
    nameEn: string;
    sortOrder: number;
    isActive: boolean;
  },
) {
  return tx.department.create({ data });
}

export function updateDepartmentRecord(
  tx: Prisma.TransactionClient,
  id: bigint,
  data: {
    facultyId: bigint | null;
    code: string;
    slug: string;
    nameBn: string;
    nameEn: string;
    sortOrder: number;
    isActive: boolean;
  },
) {
  return tx.department.update({ where: { id }, data });
}

export function setDepartmentActive(tx: Prisma.TransactionClient, id: bigint, isActive: boolean) {
  return tx.department.update({ where: { id }, data: { isActive } });
}

export function softDeleteDepartment(tx: Prisma.TransactionClient, id: bigint, at: Date) {
  return tx.department.update({ where: { id }, data: { deletedAt: at } });
}

export function countDepartmentImpact(id: bigint) {
  return getPrisma().department.findFirst({
    where: { id, deletedAt: null },
    select: {
      _count: {
        select: {
          courseOfferings: { where: { deletedAt: null } },
          managerDepartments: true,
          users: { where: { deletedAt: null } },
        },
      },
    },
  });
}

export function listActiveDepartments() {
  return getPrisma().department.findMany({
    where: { deletedAt: null, isActive: true },
    orderBy: [{ sortOrder: "asc" }, { nameBn: "asc" }],
    select: { id: true, nameBn: true, nameEn: true, slug: true },
  });
}
