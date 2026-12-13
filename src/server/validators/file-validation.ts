import { PDFDocument } from "pdf-lib";
import type { FileFormat } from "@/generated/prisma/client";

export type FileCheckId = "type" | "size" | "readable" | "duplicate";

export interface FileCheckResult {
  id: FileCheckId;
  ok: boolean;
  /** Bengali message key suffix handled by the caller via messages.ts. */
  code: "ok" | "wrong_type" | "too_large" | "encrypted" | "corrupt" | "duplicate_hash";
}

export interface ValidatedUpload {
  format: FileFormat;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  checks: FileCheckResult[];
}

const MAX_BYTES_FALLBACK = 25 * 1024 * 1024;

function hasPrefix(bytes: Uint8Array, prefix: string): boolean {
  if (bytes.length < prefix.length) return false;
  for (let i = 0; i < prefix.length; i++) {
    if (bytes[i] !== prefix.charCodeAt(i)) return false;
  }
  return true;
}

/** DOCX is a ZIP archive; the Office Open XML marker lives in the first entries. */
function looksLikeDocx(bytes: Uint8Array): boolean {
  if (bytes.length < 4 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) return false;
  const head = new TextDecoder("latin1").decode(
    bytes.subarray(0, Math.min(bytes.length, 64 * 1024)),
  );
  return head.includes("[Content_Types].xml") || head.includes("word/document.xml");
}

function looksLikeMarkdown(bytes: Uint8Array): boolean {
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return !text.includes("\u0000");
  } catch {
    return false;
  }
}

export function detectFormat(bytes: Uint8Array): FileFormat | null {
  if (hasPrefix(bytes, "%PDF-")) return "pdf";
  if (looksLikeDocx(bytes)) return "docx";
  if (looksLikeMarkdown(bytes)) return "md";
  return null;
}

export const MIME_BY_FORMAT: Record<FileFormat, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  md: "text/markdown",
};

/**
 * Validates an uploaded file by size, magic bytes and (for PDF) a pdf-lib
 * open check. Encrypted or corrupt PDFs are rejected. Duplicate detection
 * is the caller's job (needs the DB hash index); `duplicateHash` is passed
 * in so the checklist can report it without blocking.
 */
export async function validateUploadFile(input: {
  bytes: Uint8Array;
  declaredFormat?: FileFormat | null;
  maxBytes?: number;
  duplicateHash?: string | null;
  sha256: string;
}): Promise<ValidatedUpload> {
  const maxBytes = input.maxBytes ?? MAX_BYTES_FALLBACK;
  const checks: FileCheckResult[] = [];

  const detected = detectFormat(input.bytes);
  const formatOk =
    detected !== null && (input.declaredFormat == null || detected === input.declaredFormat);
  checks.push({
    id: "type",
    ok: formatOk,
    code: formatOk ? "ok" : "wrong_type",
  });

  const sizeOk = input.bytes.length <= maxBytes;
  checks.push({
    id: "size",
    ok: sizeOk,
    code: sizeOk ? "ok" : "too_large",
  });

  let readableOk = formatOk;
  let readableCode: FileCheckResult["code"] = formatOk ? "ok" : "corrupt";
  if (formatOk && detected === "pdf") {
    try {
      const doc = await PDFDocument.load(input.bytes, { ignoreEncryption: false });
      void doc;
      readableOk = true;
      readableCode = "ok";
    } catch (error) {
      readableOk = false;
      const message = error instanceof Error ? error.message : "";
      readableCode = /encrypt/i.test(message) ? "encrypted" : "corrupt";
    }
  }
  checks.push({ id: "readable", ok: readableOk, code: readableCode });

  const isDuplicate = input.duplicateHash != null && input.duplicateHash === input.sha256;
  checks.push({
    id: "duplicate",
    ok: !isDuplicate,
    code: isDuplicate ? "duplicate_hash" : "ok",
  });

  if (!formatOk || !detected) {
    throw new UploadValidationError("wrong_type", checks);
  }
  if (!sizeOk) {
    throw new UploadValidationError("too_large", checks);
  }
  if (!readableOk) {
    throw new UploadValidationError(readableCode === "encrypted" ? "encrypted" : "corrupt", checks);
  }

  return {
    format: detected,
    mimeType: MIME_BY_FORMAT[detected],
    sizeBytes: input.bytes.length,
    sha256: input.sha256,
    checks,
  };
}

export class UploadValidationError extends Error {
  readonly code: "wrong_type" | "too_large" | "encrypted" | "corrupt";
  readonly checks: FileCheckResult[];

  constructor(code: UploadValidationError["code"], checks: FileCheckResult[]) {
    super(code);
    this.name = "UploadValidationError";
    this.code = code;
    this.checks = checks;
  }
}
