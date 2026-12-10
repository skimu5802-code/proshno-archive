import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { detectFormat, validateUploadFile } from "@/server/validators/file-validation";

async function pdfBytes(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.addPage([200, 200]);
  return doc.save();
}

describe("detectFormat (magic bytes)", () => {
  it("detects PDF by %PDF- header", async () => {
    expect(detectFormat(await pdfBytes())).toBe("pdf");
  });

  it("detects plain UTF-8 text as markdown", () => {
    expect(detectFormat(new TextEncoder().encode("# প্রশ্ন\n\nবাংলা লেখা"))).toBe("md");
  });

  it("rejects binary garbage", () => {
    expect(detectFormat(new Uint8Array([0, 1, 2, 3, 255, 254]))).toBeNull();
  });
});

describe("validateUploadFile", () => {
  it("accepts a valid PDF and reports all checks ok", async () => {
    const bytes = await pdfBytes();
    const result = await validateUploadFile({
      bytes,
      declaredFormat: "pdf",
      sha256: "abc123",
    });
    expect(result.format).toBe("pdf");
    expect(result.checks.every((check) => check.ok)).toBe(true);
  });

  it("rejects a file whose magic bytes do not match the declared format", async () => {
    await expect(
      validateUploadFile({
        bytes: new TextEncoder().encode("# hello"),
        declaredFormat: "pdf",
        sha256: "abc123",
      }),
    ).rejects.toMatchObject({ code: "wrong_type" });
  });

  it("rejects oversized files", async () => {
    await expect(
      validateUploadFile({
        bytes: await pdfBytes(),
        declaredFormat: "pdf",
        maxBytes: 10,
        sha256: "abc123",
      }),
    ).rejects.toMatchObject({ code: "too_large" });
  });

  it("flags duplicate hashes without rejecting the file", async () => {
    const result = await validateUploadFile({
      bytes: await pdfBytes(),
      declaredFormat: "pdf",
      duplicateHash: "abc123",
      sha256: "abc123",
    });
    const duplicate = result.checks.find((check) => check.id === "duplicate");
    expect(duplicate?.ok).toBe(false);
    expect(duplicate?.code).toBe("duplicate_hash");
  });
});
