import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { PdfWatermarkAdapter } from "@/server/adapters/watermark/pdf-watermark-adapter";

async function makePdf(label: string): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]);
  page.drawText(label, { x: 50, y: 700, size: 14 });
  return doc.save();
}

describe("pdf watermark adapter", () => {
  it("adds the label and returns a valid PDF", async () => {
    const adapter = new PdfWatermarkAdapter();
    const input = await makePdf("Question paper");
    const output = await adapter.watermarkPdf(input, "proshnoarchive.com · PUB123456");

    const text = Buffer.from(output).toString("latin1");
    expect(text.startsWith("%PDF")).toBe(true);
    expect(output.length).toBeGreaterThan(0);

    const reloaded = await PDFDocument.load(output);
    expect(reloaded.getPageCount()).toBe(1);
  });

  it("rejects empty input", async () => {
    const adapter = new PdfWatermarkAdapter();
    await expect(adapter.watermarkPdf(new Uint8Array(0), "label")).rejects.toThrow();
  });

  it("rejects invalid PDF bytes (caller must serve nothing)", async () => {
    const adapter = new PdfWatermarkAdapter();
    await expect(adapter.watermarkPdf(Buffer.from("not a pdf at all"), "label")).rejects.toThrow();
  });
});
