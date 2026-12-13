import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { Semaphore } from "@/lib/semaphore";
import { getEnv } from "@/server/env";

export interface WatermarkAdapter {
  watermarkPdf(pdfBytes: Uint8Array, label: string): Promise<Uint8Array>;
}

let watermarkSemaphore: Semaphore | null = null;

function getWatermarkSemaphore(): Semaphore {
  if (!watermarkSemaphore) {
    watermarkSemaphore = new Semaphore(getEnv().WATERMARK_CONCURRENCY);
  }
  return watermarkSemaphore;
}

/**
 * Stamps `label` (site name + user public_id) on every page of the PDF.
 * Runs under the WATERMARK_CONCURRENCY semaphore. Any failure throws —
 * the caller must refuse the download, never fall back to the raw file.
 */
export class PdfWatermarkAdapter implements WatermarkAdapter {
  async watermarkPdf(pdfBytes: Uint8Array, label: string): Promise<Uint8Array> {
    return getWatermarkSemaphore().run(async () => {
      if (!pdfBytes || pdfBytes.length === 0) {
        throw new Error("Watermark failed: empty PDF");
      }
      const document = await PDFDocument.load(pdfBytes, { ignoreEncryption: false });
      const font = await document.embedFont(StandardFonts.Helvetica);
      const pages = document.getPages();
      if (pages.length === 0) {
        throw new Error("Watermark failed: PDF has no pages");
      }
      const text = label.trim() || "proshnoarchive.com";
      for (const page of pages) {
        const { width, height } = page.getSize();
        const fontSize = 10;
        const textWidth = font.widthOfTextAtSize(text, fontSize);
        page.drawText(text, {
          x: Math.max(24, width - textWidth - 24),
          y: Math.max(24, height - 36),
          size: fontSize,
          font,
          color: rgb(0.15, 0.23, 0.42),
          opacity: 0.55,
        });
      }
      const out = await document.save();
      if (!out || out.length === 0) {
        throw new Error("Watermark failed: empty output");
      }
      return out;
    });
  }
}

let cachedAdapter: WatermarkAdapter | null = null;

/** The single watermark entry point. */
export function getWatermarkAdapter(): WatermarkAdapter {
  if (!cachedAdapter) {
    cachedAdapter = new PdfWatermarkAdapter();
  }
  return cachedAdapter;
}
