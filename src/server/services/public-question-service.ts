import { cacheLife, cacheTag } from "next/cache";
import { messages } from "@/lib/messages";
import { ValidationError } from "@/server/errors/app-error";
import * as courses from "@/server/repositories/course-repository";
import * as questions from "@/server/repositories/question-repository";
import {
  RECENT_PAGE_SIZE,
  recentQuestionsQuerySchema,
  type RecentQuestionsQuery,
} from "@/server/validators/public-question";

export interface RecentQuestionItem {
  id: string;
  slug: string;
  variant: string;
  courseCode: string;
  courseNameBn: string | null;
  courseNameEn: string | null;
  examYear: number;
  sessionLabel: string | null;
  examKind: "regular" | "improvement" | "special";
  publishedAt: string | null;
  formats: ("pdf" | "docx" | "md")[];
  pdfSizeBytes: string | null;
  programNameBn: string | null;
}

export interface RecentQuestionsResult {
  items: RecentQuestionItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  program: { slug: string; nameBn: string } | null;
  programs: { slug: string; nameBn: string }[];
}

export function parseRecentQuestionsQuery(input: unknown): RecentQuestionsQuery {
  const parsed = recentQuestionsQuerySchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }
  return parsed.data;
}

async function getRecentQuestionsCached(
  programSlug: string | undefined,
  page: number,
): Promise<RecentQuestionsResult> {
  "use cache";
  cacheLife("hours");
  cacheTag("questions");

  const programRows = await courses.listPrograms();
  const programs = programRows.map((row) => ({ slug: row.slug, nameBn: row.nameBn }));

  let programId: bigint | undefined;
  let program: RecentQuestionsResult["program"] = null;
  if (programSlug) {
    const found = await questions.findProgramIdBySlug(programSlug);
    if (!found) {
      return {
        items: [],
        total: 0,
        page,
        pageSize: RECENT_PAGE_SIZE,
        totalPages: 1,
        program: null,
        programs,
      };
    }
    programId = found.id;
    program = { slug: found.slug, nameBn: found.nameBn };
  }

  const [rows, total] = await Promise.all([
    questions.listRecentPublishedQuestions({ programId, page, pageSize: RECENT_PAGE_SIZE }),
    questions.countRecentPublishedQuestions(programId),
  ]);

  const items: RecentQuestionItem[] = rows.map((row) => {
    const pdfFile = row.questionFiles.find((file) => file.format === "pdf");
    return {
      id: row.id.toString(),
      slug: row.slug,
      variant: row.variant,
      courseCode: row.courses.code,
      courseNameBn: row.courses.nameBn,
      courseNameEn: row.courses.nameEn,
      examYear: row.exams.examYear,
      sessionLabel: row.exams.sessionLabel,
      examKind: row.exams.kind,
      publishedAt: row.publishedAt?.toISOString() ?? null,
      formats: row.questionFiles.map((file) => file.format),
      pdfSizeBytes: pdfFile ? pdfFile.sizeBytes.toString() : null,
      programNameBn: row.courses.courseOfferings[0]?.programs.nameBn ?? null,
    };
  });

  return {
    items,
    total,
    page,
    pageSize: RECENT_PAGE_SIZE,
    totalPages: Math.max(1, Math.ceil(total / RECENT_PAGE_SIZE)),
    program,
    programs,
  };
}

/** A7 /recent: published questions sorted by published_at, optional program filter. */
export async function getRecentQuestions(input: unknown): Promise<RecentQuestionsResult> {
  const query = parseRecentQuestionsQuery(input);
  return getRecentQuestionsCached(query.program, query.page);
}
