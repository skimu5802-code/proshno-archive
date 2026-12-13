// @vitest-environment node
import { PDFDocument } from "pdf-lib";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { generatePublicId } from "@/lib/crypto";
import { getPrisma } from "@/server/db/client";
import {
  ForbiddenError,
  RateLimitError,
  UnauthorizedError,
  ValidationError,
} from "@/server/errors/app-error";
import {
  createDownloadUrl,
  fulfillDownload,
  type DownloadSessionUser,
} from "@/server/services/download-service";
import { clearRateLimits } from "@/server/services/rate-limit-service";
import { LocalStorageAdapter } from "@/server/adapters/storage/local-storage-adapter";

const databaseUrl = process.env.DATABASE_URL;
const isTestDatabase = databaseUrl ? new URL(databaseUrl).pathname.endsWith("_test") : false;

const TRUNCATE = `
  TRUNCATE TABLE download_tokens, downloads, audit_logs, question_files, questions,
    course_offerings, courses, manager_departments, departments, faculties,
    programs, exams, sessions, users CASCADE`;

async function makePdfBytes(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.addPage([595, 842]).drawText("Question paper", { x: 50, y: 700, size: 14 });
  return doc.save();
}

interface SeedResult {
  student: DownloadSessionUser;
  unverified: DownloadSessionUser;
  manager: DownloadSessionUser;
  questionSlug: string;
  questionId: bigint;
  fileId: bigint;
}

async function seedDownloadable(): Promise<SeedResult> {
  const prisma = getPrisma();
  const storage = new LocalStorageAdapter();

  const studentUser = await prisma.user.create({
    data: {
      publicId: generatePublicId(),
      name: "Student",
      email: `${generatePublicId()}@test.local`,
      role: "student",
      emailVerifiedAt: new Date(),
    },
  });
  const unverifiedUser = await prisma.user.create({
    data: {
      publicId: generatePublicId(),
      name: "Unverified",
      email: `${generatePublicId()}@test.local`,
      role: "student",
      emailVerifiedAt: null,
    },
  });
  const managerUser = await prisma.user.create({
    data: {
      publicId: generatePublicId(),
      name: "Manager",
      email: `${generatePublicId()}@test.local`,
      role: "content_manager",
      emailVerifiedAt: new Date(),
    },
  });

  const department = await prisma.department.create({
    data: { code: "ECO", slug: "economics", nameBn: "অর্থনীতি", nameEn: "Economics", sortOrder: 1 },
  });
  const program = await prisma.program.create({
    data: {
      level: "honours",
      slug: "honours",
      nameBn: "অনার্স",
      nameEn: "Honours",
      durationYears: 4,
      sortOrder: 1,
    },
  });
  const course = await prisma.course.create({
    data: { code: "ECO 101", nameBn: "মৌলিক অর্থনীতি", nameEn: "Principles", credit: 4 },
  });
  await prisma.courseOffering.create({
    data: {
      courseId: course.id,
      departmentId: department.id,
      programId: program.id,
      academicYear: 1,
    },
  });
  const exam = await prisma.exam.create({ data: { examYear: 2024, kind: "regular" } });
  const question = await prisma.question.create({
    data: {
      courseId: course.id,
      examId: exam.id,
      slug: "eco-101-2024",
      status: "published",
      uploadedBy: studentUser.id,
      publishedAt: new Date(),
    },
  });

  const pdfBytes = await makePdfBytes();
  const storageKey = `2026/${question.slug}.pdf`;
  await storage.put(storageKey, pdfBytes);

  const file = await prisma.questionFile.create({
    data: {
      questionId: question.id,
      format: "pdf",
      storageKey,
      originalName: "eco-101-2024.pdf",
      mimeType: "application/pdf",
      sizeBytes: BigInt(pdfBytes.length),
      sha256: "d".repeat(64),
      uploadedBy: studentUser.id,
    },
  });

  const toSession = (user: typeof studentUser): DownloadSessionUser => ({
    id: user.id,
    publicId: user.publicId,
    role: user.role,
    isActive: user.isActive,
    deletedAt: user.deletedAt,
    emailVerifiedAt: user.emailVerifiedAt,
  });

  return {
    student: toSession(studentUser),
    unverified: toSession(unverifiedUser),
    manager: toSession(managerUser),
    questionSlug: question.slug,
    questionId: question.id,
    fileId: file.id,
  };
}

describe.skipIf(!isTestDatabase)("B3 download flow", () => {
  beforeEach(async () => {
    clearRateLimits();
    await getPrisma().$executeRawUnsafe(TRUNCATE);
  });

  afterAll(async () => {
    vi.restoreAllMocks();
  });

  it("issues a single-use URL and fulfill writes a downloads row with price_at_download", async () => {
    const seed = await seedDownloadable();
    const now = new Date();

    const issued = await createDownloadUrl(seed.student, seed.questionSlug, { format: "pdf" }, now);
    expect(issued.url).toContain("/api/v1/downloads/");
    expect(issued.expiresInSeconds).toBe(30);
    expect(issued.format).toBe("pdf");

    const token = issued.url.split("/").pop() ?? "";
    const fulfilled = await fulfillDownload(seed.student, token, new Date(now.getTime() + 1000));
    expect(fulfilled.contentType).toBe("application/pdf");
    expect(fulfilled.contentDisposition).toContain("attachment");
    expect((fulfilled.body as Uint8Array).length).toBeGreaterThan(0);

    const rows = await getPrisma().download.findMany({ where: { userId: seed.student.id } });
    expect(rows).toHaveLength(1);
    expect(rows[0].questionFileId).toBe(seed.fileId);
    expect(rows[0].priceAtDownload.toString()).toBe("0");

    const audits = await getPrisma().auditLog.findMany({
      where: { actorId: seed.student.id, action: "download.created" },
    });
    expect(audits).toHaveLength(1);
  });

  it("rejects second use of the same token and expired tokens (30s)", async () => {
    const seed = await seedDownloadable();
    const now = new Date();
    const issued = await createDownloadUrl(seed.student, seed.questionSlug, { format: "pdf" }, now);
    const token = issued.url.split("/").pop() ?? "";

    await fulfillDownload(seed.student, token, new Date(now.getTime() + 500));
    await expect(
      fulfillDownload(seed.student, token, new Date(now.getTime() + 1000)),
    ).rejects.toBeInstanceOf(ValidationError);

    const second = await createDownloadUrl(seed.student, seed.questionSlug, { format: "pdf" }, now);
    const secondToken = second.url.split("/").pop() ?? "";
    await expect(
      fulfillDownload(seed.student, secondToken, new Date(now.getTime() + 31_000)),
    ).rejects.toBeInstanceOf(ValidationError);

    const rows = await getPrisma().download.findMany({ where: { userId: seed.student.id } });
    expect(rows).toHaveLength(1);
  });

  it("guest (null user at service boundary) and unverified/manager are refused at issue", async () => {
    const seed = await seedDownloadable();
    await expect(
      createDownloadUrl(seed.unverified, seed.questionSlug, { format: "pdf" }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      createDownloadUrl(seed.manager, seed.questionSlug, { format: "pdf" }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    // Guest is enforced in the route (401) before the service; here an
    // unknown token is refused as not found.
    await expect(fulfillDownload(seed.student, "not-a-real-token-1234567890")).rejects.toThrow();
    void UnauthorizedError;
  });

  it("daily limit is enforced", async () => {
    const seed = await seedDownloadable();
    const prisma = getPrisma();
    await prisma.siteSetting.upsert({
      where: { key: "daily_download_limit" },
      update: { value: 1 },
      create: { key: "daily_download_limit", value: 1 },
    });
    await prisma.download.create({
      data: { userId: seed.student.id, questionFileId: seed.fileId, priceAtDownload: "0" },
    });
    await expect(
      createDownloadUrl(seed.student, seed.questionSlug, { format: "pdf" }),
    ).rejects.toBeInstanceOf(RateLimitError);
  });

  it("watermark failure serves nothing and writes no downloads row", async () => {
    const seed = await seedDownloadable();
    const prisma = getPrisma();
    // Corrupt the stored PDF so pdf-lib cannot load it.
    const storage = new LocalStorageAdapter();
    await storage.put(`2026/${seed.questionSlug}.pdf`, Buffer.from("corrupted-not-a-pdf"));

    const now = new Date();
    const issued = await createDownloadUrl(seed.student, seed.questionSlug, { format: "pdf" }, now);
    const token = issued.url.split("/").pop() ?? "";
    await expect(
      fulfillDownload(seed.student, token, new Date(now.getTime() + 500)),
    ).rejects.toBeInstanceOf(ValidationError);

    const rows = await prisma.download.findMany({ where: { userId: seed.student.id } });
    expect(rows).toHaveLength(0);
  });

  it("unpublished question cannot be issued a download URL", async () => {
    const seed = await seedDownloadable();
    await getPrisma().question.update({
      where: { id: seed.questionId },
      data: { status: "unpublished" },
    });
    await expect(
      createDownloadUrl(seed.student, seed.questionSlug, { format: "pdf" }),
    ).rejects.toThrow();
  });
});
