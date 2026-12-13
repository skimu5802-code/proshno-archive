import type { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/client";

const importJobSelect = {
  id: true,
  type: true,
  fileName: true,
  status: true,
  totalRows: true,
  okRows: true,
  failedRows: true,
  errorReport: true,
  createdBy: true,
  createdAt: true,
  finishedAt: true,
  users: { select: { id: true, name: true, email: true, role: true } },
} as const;

export function listImportJobs(page: number, pageSize: number) {
  const skip = (page - 1) * pageSize;
  return Promise.all([
    getPrisma().importJob.findMany({
      orderBy: [{ createdAt: "desc" }],
      skip,
      take: pageSize,
      select: importJobSelect,
    }),
    getPrisma().importJob.count(),
  ]);
}

export function createImportJob(data: { type: string; fileName: string; createdBy: bigint }) {
  return getPrisma().importJob.create({
    data: {
      type: data.type,
      fileName: data.fileName,
      createdBy: data.createdBy,
      status: "pending",
    },
    select: { id: true },
  });
}

export function updateImportJob(
  tx: Prisma.TransactionClient,
  id: bigint,
  data: {
    status: "running" | "completed" | "failed";
    totalRows?: number;
    okRows?: number;
    failedRows?: number;
    errorReport?: Prisma.InputJsonValue | Prisma.JsonNullValueInput | null;
    finishedAt?: Date | null;
  },
) {
  return tx.importJob.update({ where: { id }, data: data as Prisma.ImportJobUpdateInput });
}

export function findDepartmentBySlug(slug: string) {
  return getPrisma().department.findFirst({
    where: { slug, deletedAt: null },
    select: { id: true, slug: true, isActive: true },
  });
}

export function findProgramBySlug(slug: string) {
  return getPrisma().program.findFirst({
    where: { slug, deletedAt: null },
    select: { id: true, slug: true },
  });
}
