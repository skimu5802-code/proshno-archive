import { getPrisma } from "@/server/db/client";

const historySelect = {
  id: true,
  createdAt: true,
  questionFiles: {
    select: {
      format: true,
      questions: {
        select: {
          slug: true,
          courses: { select: { code: true, nameBn: true, nameEn: true } },
          exams: { select: { examYear: true } },
        },
      },
    },
  },
} as const;

export function listUserDownloads(userId: bigint, page: number, pageSize: number) {
  return getPrisma().download.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
    select: historySelect,
  });
}

export function countUserDownloads(userId: bigint) {
  return getPrisma().download.count({ where: { userId } });
}

export function countUserDownloadsSince(userId: bigint, since: Date) {
  return getPrisma().download.count({ where: { userId, createdAt: { gte: since } } });
}
