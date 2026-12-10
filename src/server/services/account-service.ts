import { verify, hash } from "@node-rs/argon2";
import { hashToken } from "@/lib/crypto";
import { messages } from "@/lib/messages";
import { getPrisma } from "@/server/db/client";
import { NotFoundError, UnauthorizedError, ValidationError } from "@/server/errors/app-error";
import * as downloads from "@/server/repositories/download-repository";
import * as sessions from "@/server/repositories/session-repository";
import * as users from "@/server/repositories/user-repository";
import { getSettings } from "@/server/services/settings-service";
import {
  HISTORY_PAGE_SIZE,
  changePasswordSchema,
  downloadHistoryQuerySchema,
  profileUpdateSchema,
  type ChangePasswordInput,
  type ProfileUpdateInput,
} from "@/server/validators/account";

export interface AccountProfile {
  name: string;
  email: string;
  phone: string | null;
  emailVerifiedAt: string | null;
  departmentId: string | null;
  academicYear: number | null;
  collegeName: string | null;
  role: string;
}

export interface AccountSession {
  id: string;
  isCurrent: boolean;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  userAgent: string | null;
}

export interface DownloadHistoryItem {
  id: string;
  createdAt: string;
  format: string;
  questionSlug: string;
  courseCode: string;
  courseNameBn: string | null;
  courseNameEn: string | null;
  examYear: number;
}

export interface DownloadHistoryResult {
  items: DownloadHistoryItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  todayCount: number;
  dailyLimit: number | null;
}

function parseProfileInput(input: unknown): ProfileUpdateInput {
  const parsed = profileUpdateSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }
  return parsed.data;
}

function parseChangePasswordInput(input: unknown): ChangePasswordInput {
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }
  return parsed.data;
}

async function requireAccountUser(rawToken: string | undefined) {
  if (!rawToken) {
    throw new UnauthorizedError(messages.errors.unauthorized);
  }
  const session = await sessions.findActiveSession(hashToken(rawToken));
  if (!session) {
    throw new UnauthorizedError(messages.errors.unauthorized);
  }
  return { user: session.users, sessionId: session.id };
}

export async function getAccountProfile(rawToken: string | undefined): Promise<AccountProfile> {
  const { user } = await requireAccountUser(rawToken);
  return {
    name: user.name,
    email: user.email,
    phone: user.phone,
    emailVerifiedAt: user.emailVerifiedAt?.toISOString() ?? null,
    departmentId: user.departmentId?.toString() ?? null,
    academicYear: user.academicYear,
    collegeName: user.collegeName,
    role: user.role,
  };
}

export async function updateAccountProfile(
  rawToken: string | undefined,
  input: unknown,
): Promise<AccountProfile> {
  const { user } = await requireAccountUser(rawToken);
  const data = parseProfileInput(input);

  if (data.departmentId) {
    const department = await getPrisma().department.findFirst({
      where: { id: BigInt(data.departmentId), deletedAt: null, isActive: true },
      select: { id: true },
    });
    if (!department) {
      throw new ValidationError(messages.errors.invalidInput);
    }
  }

  const updated = await users.updateUserProfile(user.id, {
    name: data.name,
    phone: data.phone,
    departmentId: data.departmentId ? BigInt(data.departmentId) : data.departmentId,
    academicYear: data.academicYear,
    collegeName: data.collegeName,
  });

  return {
    name: updated.name,
    email: updated.email,
    phone: updated.phone,
    emailVerifiedAt: updated.emailVerifiedAt?.toISOString() ?? null,
    departmentId: updated.departmentId?.toString() ?? null,
    academicYear: updated.academicYear,
    collegeName: updated.collegeName,
    role: updated.role,
  };
}

export async function changeAccountPassword(
  rawToken: string | undefined,
  input: unknown,
): Promise<void> {
  const { user } = await requireAccountUser(rawToken);
  const data = parseChangePasswordInput(input);

  if (!user.passwordHash) {
    throw new ValidationError(messages.errors.invalidCredentials);
  }
  const matches = await verify(user.passwordHash, data.currentPassword);
  if (!matches) {
    throw new ValidationError(messages.accountTabs.wrongCurrentPassword);
  }

  const passwordHash = await hash(data.newPassword);
  await users.updateUserPassword(user.id, passwordHash);
}

export async function listAccountSessions(
  rawToken: string | undefined,
): Promise<AccountSession[]> {
  const { user, sessionId } = await requireAccountUser(rawToken);
  const rows = await sessions.listActiveSessions(user.id, new Date());
  return rows.map((row) => ({
    id: row.id,
    isCurrent: row.id === sessionId,
    createdAt: row.createdAt.toISOString(),
    lastSeenAt: row.lastSeenAt.toISOString(),
    expiresAt: row.expiresAt.toISOString(),
    userAgent: row.userAgent,
  }));
}

export async function revokeAccountSession(
  rawToken: string | undefined,
  sessionId: string,
): Promise<void> {
  const { user } = await requireAccountUser(rawToken);
  const result = await sessions.revokeUserSession(user.id, sessionId, new Date());
  if (result.count === 0) {
    throw new NotFoundError(messages.errors.invalidInput);
  }
}

export async function revokeAllAccountSessions(rawToken: string | undefined): Promise<void> {
  const { user } = await requireAccountUser(rawToken);
  await sessions.revokeAllUserSessions(user.id, new Date());
}

export async function getDownloadHistory(
  rawToken: string | undefined,
  input: unknown,
): Promise<DownloadHistoryResult> {
  const { user } = await requireAccountUser(rawToken);
  const parsed = downloadHistoryQuerySchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }
  const page = parsed.data.page;

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [rows, total, todayCount, settings] = await Promise.all([
    downloads.listUserDownloads(user.id, page, HISTORY_PAGE_SIZE),
    downloads.countUserDownloads(user.id),
    downloads.countUserDownloadsSince(user.id, todayStart),
    getSettings(),
  ]);

  const rawLimit = settings.daily_download_limit;
  const dailyLimit =
    typeof rawLimit === "number" && rawLimit > 0 ? rawLimit : null;

  return {
    items: rows.map((row) => ({
      id: row.id.toString(),
      createdAt: row.createdAt.toISOString(),
      format: row.questionFiles.format,
      questionSlug: row.questionFiles.questions.slug,
      courseCode: row.questionFiles.questions.courses.code,
      courseNameBn: row.questionFiles.questions.courses.nameBn,
      courseNameEn: row.questionFiles.questions.courses.nameEn,
      examYear: row.questionFiles.questions.exams.examYear,
    })),
    total,
    page,
    pageSize: HISTORY_PAGE_SIZE,
    totalPages: Math.max(1, Math.ceil(total / HISTORY_PAGE_SIZE)),
    todayCount,
    dailyLimit,
  };
}
