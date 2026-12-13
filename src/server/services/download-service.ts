import { Readable } from "node:stream";
import { generateToken, hashToken } from "@/lib/crypto";
import { startOfDay, nextMidnight } from "@/lib/format";
import { messages } from "@/lib/messages";
import { getWatermarkAdapter } from "@/server/adapters/watermark/pdf-watermark-adapter";
import { getStorageAdapter } from "@/server/adapters/storage/local-storage-adapter";
import {
  ForbiddenError,
  NotFoundError,
  RateLimitError,
  UnauthorizedError,
  ValidationError,
} from "@/server/errors/app-error";
import { canDownload } from "@/server/policies/download-policy";
import { getSettings } from "@/server/services/settings-service";
import { enforceRateLimit } from "@/server/services/rate-limit-service";
import * as downloadRepo from "@/server/repositories/download-repository";
import * as publicQuestions from "@/server/repositories/public-question-repository";
import { writeDownloadAudit } from "@/server/repositories/audit-repository";
import {
  DOWNLOAD_TOKEN_TTL_MS,
  DOWNLOAD_TOKEN_TTL_SECONDS,
  downloadRequestSchema,
  questionSlugSchema,
} from "@/server/validators/download";

export interface DownloadSessionUser {
  id: bigint;
  publicId: string;
  role: "student" | "content_manager" | "super_admin";
  isActive: boolean;
  deletedAt: Date | null;
  emailVerifiedAt: Date | null;
}

export type DownloadFormat = "pdf" | "docx" | "md";

export interface DownloadUserState {
  role: DownloadSessionUser["role"];
  isActive: boolean;
  deletedAt: Date | null;
  emailVerifiedAt: Date | null;
  todayCount: number;
  dailyLimit: number | null;
  price: number;
  resetAt: Date;
}

function readDownloadSettings(settings: Record<string, unknown>): {
  dailyLimit: number | null;
  price: number;
  watermarkText: string;
} {
  const rawLimit = settings.daily_download_limit;
  const dailyLimit =
    typeof rawLimit === "number" && rawLimit > 0 ? rawLimit : rawLimit === 0 ? null : 50;
  const price =
    typeof settings.question_price === "number" && settings.question_price > 0
      ? settings.question_price
      : 0;
  const watermarkText =
    typeof settings.watermark_text === "string" && settings.watermark_text.trim()
      ? settings.watermark_text.trim()
      : "proshnoarchive.com";
  return { dailyLimit, price, watermarkText };
}

async function buildUserState(user: DownloadSessionUser, now: Date): Promise<DownloadUserState> {
  const settings = await getSettings();
  const { dailyLimit, price } = readDownloadSettings(settings);
  const todayCount = await downloadRepo.countUserDownloadsSince(user.id, startOfDay(now));
  return {
    role: user.role,
    isActive: user.isActive,
    deletedAt: user.deletedAt,
    emailVerifiedAt: user.emailVerifiedAt,
    todayCount,
    dailyLimit,
    price,
    resetAt: nextMidnight(now),
  };
}

function assertCanDownload(
  state: DownloadUserState,
  fileContext: {
    questionStatus: "draft" | "in_review" | "published" | "rejected" | "unpublished";
    questionDeletedAt: Date | null;
    fileDeletedAt: Date | null;
    format: DownloadFormat;
  },
): void {
  const decision = canDownload(
    {
      role: state.role,
      isActive: state.isActive,
      deletedAt: state.deletedAt,
      emailVerifiedAt: state.emailVerifiedAt,
    },
    fileContext,
    {
      todayCount: state.todayCount,
      dailyLimit: state.dailyLimit,
      resetAt: state.resetAt,
      price: state.price,
    },
  );
  if (decision.allowed) {
    return;
  }
  switch (decision.reason) {
    case "guest":
      throw new UnauthorizedError(messages.errors.unauthorized);
    case "forbidden-role":
    case "inactive":
      throw new ForbiddenError(messages.errors.forbidden);
    case "unverified":
      throw new ForbiddenError(messages.errors.unverified);
    case "not-published":
      throw new NotFoundError(messages.questionPage.notFoundTitle);
    case "daily-limit":
      throw new RateLimitError(messages.download.limitReached);
    case "payment-required":
      throw new ForbiddenError(messages.errors.forbidden);
    default:
      throw new ForbiddenError(messages.errors.forbidden);
  }
}

export interface IssuedDownload {
  url: string;
  expiresInSeconds: number;
  format: DownloadFormat;
  todayCount: number;
  dailyLimit: number | null;
}

/**
 * POST /api/v1/questions/{slug}/download — authenticate, policy-check and
 * issue a single-use 30-second URL. The file itself is only served by the
 * GET fulfill handler after re-authentication and re-checking the policy.
 */
export async function createDownloadUrl(
  user: DownloadSessionUser,
  slug: string,
  input: unknown,
  now: Date = new Date(),
): Promise<IssuedDownload> {
  const slugParsed = questionSlugSchema.safeParse(slug);
  if (!slugParsed.success) {
    throw new ValidationError(messages.errors.invalidInput, slugParsed.error.issues);
  }
  const body = downloadRequestSchema.safeParse(input ?? {});
  if (!body.success) {
    throw new ValidationError(messages.errors.invalidInput, body.error.issues);
  }
  const format = body.data.format;

  enforceRateLimit("download", user.id.toString());

  const question = await publicQuestions.findDownloadableFile({
    questionSlug: slugParsed.data,
    format,
  });
  if (!question) {
    throw new NotFoundError(messages.questionPage.notFoundTitle);
  }
  const file = question.questionFiles.find((entry) => entry.format === format);
  if (!file) {
    throw new NotFoundError(messages.questionPage.notFoundTitle);
  }

  const state = await buildUserState(user, now);
  assertCanDownload(state, {
    questionStatus: question.status,
    questionDeletedAt: question.deletedAt,
    fileDeletedAt: file.deletedAt,
    format,
  });

  const token = generateToken();
  const expiresAt = new Date(now.getTime() + DOWNLOAD_TOKEN_TTL_MS);
  await publicQuestions.createDownloadToken({
    tokenHash: hashToken(token),
    userId: user.id,
    questionFileId: file.id,
    format,
    expiresAt,
  });

  return {
    url: `/api/v1/downloads/${token}`,
    expiresInSeconds: DOWNLOAD_TOKEN_TTL_SECONDS,
    format,
    todayCount: state.todayCount,
    dailyLimit: state.dailyLimit,
  };
}

export interface FulfilledDownload {
  body: Uint8Array | Readable;
  contentType: string;
  contentDisposition: string;
  format: DownloadFormat;
  fileName: string;
}

const FALLBACK_MIME: Record<DownloadFormat, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  md: "text/markdown; charset=utf-8",
};

function streamToBuffer(stream: Readable): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    stream.on("data", (chunk: Buffer | string) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    });
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);
  });
}

/**
 * GET /api/v1/downloads/{token} — verify the single-use token, re-authenticate,
 * re-run canDownload, then (PDF) watermark or (DOCX/MD) stream as-is. The
 * token is consumed and the downloads row + audit are written only after the
 * file is successfully prepared; a watermark failure serves nothing.
 */
export async function fulfillDownload(
  user: DownloadSessionUser,
  rawToken: string,
  now: Date = new Date(),
): Promise<FulfilledDownload> {
  if (!rawToken) {
    throw new NotFoundError(messages.questionPage.notFoundTitle);
  }
  enforceRateLimit("download", user.id.toString());

  const tokenRow = await publicQuestions.findDownloadToken(hashToken(rawToken));
  if (!tokenRow) {
    throw new NotFoundError(messages.questionPage.notFoundTitle);
  }
  if (tokenRow.userId !== user.id) {
    throw new ForbiddenError(messages.errors.forbidden);
  }
  if (tokenRow.usedAt !== null) {
    throw new ValidationError(messages.errors.invalidToken);
  }
  if (tokenRow.expiresAt.getTime() <= now.getTime()) {
    throw new ValidationError(messages.errors.expiredToken);
  }

  const file = tokenRow.questionFiles;
  const question = file.questions;
  const state = await buildUserState(user, now);
  assertCanDownload(state, {
    questionStatus: question.status,
    questionDeletedAt: question.deletedAt,
    fileDeletedAt: null,
    format: tokenRow.format,
  });

  const settings = await getSettings();
  const { watermarkText } = readDownloadSettings(settings);

  let body: Uint8Array | Readable;
  let contentType = file.mimeType || FALLBACK_MIME[tokenRow.format];

  if (tokenRow.format === "pdf") {
    const storage = getStorageAdapter();
    const stream = await storage.getStream(file.storageKey);
    const original = await streamToBuffer(stream);
    let watermarked: Uint8Array;
    try {
      watermarked = await getWatermarkAdapter().watermarkPdf(
        original,
        `${watermarkText} · ${user.publicId}`,
      );
    } catch (error) {
      console.error(
        "Watermark failed for question file",
        file.id,
        error instanceof Error ? error.message : "unknown",
      );
      throw new ValidationError(messages.download.error);
    }
    body = watermarked;
    contentType = "application/pdf";
  } else {
    body = await getStorageAdapter().getStream(file.storageKey);
  }

  const consumed = await publicQuestions.markDownloadTokenUsed(tokenRow.id, now);
  if (consumed.count === 0) {
    throw new ValidationError(messages.errors.invalidToken);
  }

  const priceString = String(state.price);
  await publicQuestions.createDownloadRecord({
    userId: user.id,
    questionFileId: file.id,
    priceAtDownload: priceString,
  });
  await writeDownloadAudit({
    userId: user.id,
    questionFileId: file.id,
    format: tokenRow.format,
    priceAtDownload: priceString,
  });

  const baseName = `${question.courses.code.replace(/[^A-Za-z0-9]+/g, "-")}-${question.exams.examYear}`;
  const fileName = `${baseName}.${tokenRow.format === "md" ? "md" : tokenRow.format}`;

  return {
    body,
    contentType,
    contentDisposition: `attachment; filename="${fileName}"`,
    format: tokenRow.format,
    fileName,
  };
}
