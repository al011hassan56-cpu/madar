export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export type AllowedDocMime =
  | "image/png"
  | "image/jpeg"
  | "image/webp"
  | "application/pdf";

export type ValidatedFileResult =
  | { ok: true; data: Buffer; mime: AllowedDocMime; fileName: string; sizeBytes: number }
  | { ok: false; error: string };

function sanitizeFileName(rawName: string): string {
  const cleaned = rawName
    .replace(/[/\\<>:"|?*\x00-\x1f]/g, "_")
    .trim()
    .slice(0, 120);
  return cleaned.length > 0 ? cleaned : "attachment";
}

function detectMime(buffer: Buffer): AllowedDocMime | null {
  if (buffer.length < 5) {
    return null;
  }

  // PDF: %PDF-
  if (buffer.subarray(0, 5).toString("ascii") === "%PDF-") {
    return "application/pdf";
  }

  if (buffer.length < 12) {
    return null;
  }

  // PNG
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  // JPEG
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // WebP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}

export async function validateUploadedDocument(
  fileEntry: FormDataEntryValue | null,
  options?: { imagesOnly?: boolean },
): Promise<ValidatedFileResult | null> {
  if (!fileEntry || typeof fileEntry === "string") {
    return null;
  }

  if (fileEntry.size === 0) {
    return null;
  }

  if (fileEntry.size > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      error: "حجم الملف يجب أن لا يتجاوز 4 ميجابايت",
    };
  }

  const buffer = Buffer.from(await fileEntry.arrayBuffer());
  const detectedMime = detectMime(buffer);

  if (!detectedMime) {
    return {
      ok: false,
      error: "نوع الملف غير مدعوم. المسموح: PNG, JPG, WebP, PDF",
    };
  }

  if (options?.imagesOnly && detectedMime === "application/pdf") {
    return {
      ok: false,
      error: "يرجى رفع صورة فقط (PNG أو JPG أو WebP)",
    };
  }

  return {
    ok: true,
    data: buffer,
    mime: detectedMime,
    fileName: sanitizeFileName(fileEntry.name),
    sizeBytes: buffer.byteLength,
  };
}
