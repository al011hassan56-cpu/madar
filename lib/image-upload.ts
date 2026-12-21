export const MAX_MODEL_IMAGE_BYTES = 4 * 1024 * 1024;

export type AllowedImageMime = "image/png" | "image/jpeg" | "image/webp";

export type ValidatedImageResult =
  | { ok: true; data: Buffer; mime: AllowedImageMime }
  | { ok: false; error: string };

function detectImageMime(buffer: Buffer): AllowedImageMime | null {
  if (buffer.length < 12) {
    return null;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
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

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}

export async function validateUploadedModelImage(
  fileEntry: FormDataEntryValue | null,
): Promise<ValidatedImageResult | null> {
  if (!fileEntry || typeof fileEntry === "string") {
    return null;
  }

  if (fileEntry.size === 0) {
    return null;
  }

  if (fileEntry.size > MAX_MODEL_IMAGE_BYTES) {
    return {
      ok: false,
      error: "حجم صورة الموديل يجب أن لا يتجاوز 4 ميجابايت",
    };
  }

  const arrayBuffer = await fileEntry.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const detectedMime = detectImageMime(buffer);

  if (!detectedMime) {
    return {
      ok: false,
      error: "صيغة الصورة غير مدعومة. استخدم PNG أو JPG أو WebP فقط.",
    };
  }

  return {
    ok: true,
    data: buffer,
    mime: detectedMime,
  };
}
