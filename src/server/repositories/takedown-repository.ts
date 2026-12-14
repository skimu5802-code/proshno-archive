import { getPrisma } from "@/server/db/client";

export type TakedownStatusFilter = "open" | "resolved" | "rejected";
export type TakedownResolution = "resolved" | "rejected";

const QUESTION_SLUG_RE = /\/question\/([^/?#]+)/;

/** Extracts the question slug from a path or absolute URL like /question/<slug>. */
export function extractQuestionSlug(link: string): string | null {
  const match = link.match(QUESTION_SLUG_RE);
  if (!match?.[1]) {
    return null;
  }
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

export async function findQuestionIdBySlug(slug: string): Promise<bigint | null> {
  const question = await getPrisma().question.findFirst({
    where: { slug, deletedAt: null },
    select: { id: true },
  });
  return question?.id ?? null;
}

export async function createTakedownRequest(input: {
  questionId: bigint | null;
  reporterName: string;
  reporterEmail: string;
  reason: string;
}): Promise<{ id: bigint }> {
  return getPrisma().takedownRequest.create({
    data: {
      questionId: input.questionId,
      reporterName: input.reporterName,
      reporterEmail: input.reporterEmail,
      reason: input.reason,
      status: "open",
    },
    select: { id: true },
  });
}

export async function listTakedownRequests(input: {
  status?: TakedownStatusFilter;
  page: number;
  pageSize: number;
}) {
  const where = input.status ? { status: input.status } : {};
  const prisma = getPrisma();

  const [rows, total] = await Promise.all([
    prisma.takedownRequest.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
      include: {
        questions: { select: { id: true, slug: true } },
        users: { select: { id: true, name: true } },
      },
    }),
    prisma.takedownRequest.count({ where }),
  ]);

  return { rows, total, page: input.page, pageSize: input.pageSize };
}

export async function findTakedownById(id: bigint) {
  return getPrisma().takedownRequest.findUnique({ where: { id } });
}

export async function updateTakedownStatus(input: {
  id: bigint;
  status: TakedownResolution;
  resolvedBy: bigint;
}): Promise<void> {
  await getPrisma().takedownRequest.update({
    where: { id: input.id },
    data: {
      status: input.status,
      resolvedBy: input.resolvedBy,
      resolvedAt: new Date(),
    },
  });
}
