import zlib from "zlib";

export const MAX_AI_FILE_BYTES = 4 * 1024 * 1024;
export const MAX_AI_FILES_COUNT = 6;
const MAX_DECOMPRESSED_BYTES = 2 * 1024 * 1024;
const MAX_EXTRACTED_TEXT_CHARS = 35000;

export type AllowedAiMime =
  | "application/pdf"
  | "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  | "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  | "image/jpeg"
  | "image/png"
  | "image/webp";

export type ParsedAiFile = {
  fileName: string;
  mimeType: AllowedAiMime;
  sizeBytes: number;
  data: Buffer;
  extractedText: string;
  isScannedOrImage: boolean;
};

function sanitizeFileName(rawName: string): string {
  const cleaned = rawName
    .replace(/[/\\<>:"|?*\x00-\x1f]/g, "_")
    .trim()
    .slice(0, 120);
  return cleaned.length > 0 ? cleaned : "document";
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, n) => {
      const code = Number(n);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, h) => {
      const code = parseInt(h, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    });
}

function readZipTextEntries(buffer: Buffer): Map<string, string> {
  const result = new Map<string, string>();
  let eocdOffset = -1;
  const searchStart = Math.max(0, buffer.length - 65558);
  for (let i = buffer.length - 22; i >= searchStart; i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) return result;

  const entryCount = buffer.readUInt16LE(eocdOffset + 10);
  const cdOffset = buffer.readUInt32LE(eocdOffset + 16);
  let pos = cdOffset;
  let totalDecompressed = 0;

  for (let i = 0; i < Math.min(entryCount, 200); i++) {
    if (pos + 46 > buffer.length) break;
    if (buffer.readUInt32LE(pos) !== 0x02014b50) break;

    const method = buffer.readUInt16LE(pos + 10);
    const compressedSize = buffer.readUInt32LE(pos + 20);
    const nameLen = buffer.readUInt16LE(pos + 28);
    const extraLen = buffer.readUInt16LE(pos + 30);
    const commentLen = buffer.readUInt16LE(pos + 32);
    const localOffset = buffer.readUInt32LE(pos + 42);

    const name = buffer.subarray(pos + 46, pos + 46 + nameLen).toString("utf8");
    pos += 46 + nameLen + extraLen + commentLen;

    const isRelevant =
      name === "word/document.xml" ||
      name === "xl/sharedStrings.xml" ||
      /^xl\/worksheets\/sheet\d+\.xml$/i.test(name);
    if (!isRelevant) continue;

    if (localOffset + 30 > buffer.length) continue;
    if (buffer.readUInt32LE(localOffset) !== 0x04034b50) continue;
    const localNameLen = buffer.readUInt16LE(localOffset + 26);
    const localExtraLen = buffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    if (dataStart + compressedSize > buffer.length) continue;

    const rawSlice = buffer.subarray(dataStart, dataStart + compressedSize);
    try {
      const inflated =
        method === 0
          ? rawSlice
          : method === 8
            ? zlib.inflateRawSync(rawSlice, { maxOutputLength: MAX_DECOMPRESSED_BYTES })
            : null;
      if (!inflated) continue;
      totalDecompressed += inflated.byteLength;
      if (totalDecompressed > MAX_DECOMPRESSED_BYTES * 2) break;
      result.set(name, inflated.toString("utf8"));
    } catch {
      // Skip malformed/oversized zip member safely.
    }
  }

  return result;
}

function detectMime(buffer: Buffer, fileName: string): AllowedAiMime | null {
  if (buffer.length < 5) return null;
  if (buffer.subarray(0, 5).toString("ascii") === "%PDF-") {
    return "application/pdf";
  }
  if (buffer.length >= 12) {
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
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return "image/jpeg";
    }
    if (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    ) {
      return "image/webp";
    }
  }

  // ZIP magic bytes (PK\x03\x04) for DOCX / XLSX
  if (
    buffer.length >= 4 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04
  ) {
    const lower = fileName.toLowerCase();
    const entries = readZipTextEntries(buffer);
    if (lower.endsWith(".docx") || entries.has("word/document.xml")) {
      return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    }
    if (
      lower.endsWith(".xlsx") ||
      Array.from(entries.keys()).some((k) => k.startsWith("xl/worksheets/"))
    ) {
      return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    }
  }

  return null;
}

function extractDocxText(buffer: Buffer): string {
  const entries = readZipTextEntries(buffer);
  const xml = entries.get("word/document.xml");
  if (!xml) return "";
  const withBreaks = xml
    .replace(/<\/w:p>/g, "\n")
    .replace(/<\/w:tr>/g, "\n")
    .replace(/<\/w:tc>/g, " | ")
    .replace(/<w:tab\/>/g, " ");
  const plain = decodeXmlEntities(withBreaks.replace(/<[^>]+>/g, ""));
  return plain
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n")
    .slice(0, MAX_EXTRACTED_TEXT_CHARS);
}

function extractXlsxText(buffer: Buffer): string {
  const entries = readZipTextEntries(buffer);
  const sharedStrings: string[] = [];
  const ssXml = entries.get("xl/sharedStrings.xml");
  if (ssXml) {
    const siMatches = ssXml.match(/<si\b[\s\S]*?<\/si>/g) ?? [];
    for (const si of siMatches) {
      const tMatches = si.match(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g) ?? [];
      const text = tMatches
        .map((t) => decodeXmlEntities(t.replace(/<[^>]+>/g, "")))
        .join("");
      sharedStrings.push(text.trim());
    }
  }

  const lines: string[] = [];
  const sheetNames = Array.from(entries.keys())
    .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))
    .sort();

  for (const sheetName of sheetNames) {
    const xml = entries.get(sheetName);
    if (!xml) continue;
    const rows = xml.match(/<row\b[\s\S]*?<\/row>/g) ?? [];
    for (const row of rows) {
      const cells = row.match(/<c\b[\s\S]*?<\/c>/g) ?? [];
      const vals: string[] = [];
      for (const cell of cells) {
        const isShared = /\bt="s"/.test(cell);
        const isInline = /\bt="inlineStr"/.test(cell);
        if (isInline) {
          const m = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/.exec(cell);
          if (m?.[1]) vals.push(decodeXmlEntities(m[1]).trim());
        } else {
          const m = /<v>([\s\S]*?)<\/v>/.exec(cell);
          if (m?.[1]) {
            const rawVal = m[1].trim();
            if (isShared) {
              const idx = Number(rawVal);
              vals.push(sharedStrings[idx] ?? "");
            } else {
              vals.push(rawVal);
            }
          }
        }
      }
      const cleaned = vals.filter(Boolean);
      if (cleaned.length > 0) {
        lines.push(cleaned.join(" | "));
      }
      if (lines.join("\n").length > MAX_EXTRACTED_TEXT_CHARS) break;
    }
  }

  return lines.join("\n").slice(0, MAX_EXTRACTED_TEXT_CHARS);
}

function unescapePdfString(raw: string): string {
  return raw
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, " ")
    .replace(/\\t/g, " ")
    .replace(/\\\(/g, "(")
    .replace(/\\\)/g, ")")
    .replace(/\\\\/g, "\\");
}

function extractPdfText(buffer: Buffer): string {
  const rawAscii = buffer.toString("latin1");
  const chunks: string[] = [];
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;
  let inspected = 0;

  while ((match = streamRegex.exec(rawAscii)) !== null && inspected < 40) {
    inspected += 1;
    const rawStream = match[1];
    if (!rawStream || rawStream.length > MAX_DECOMPRESSED_BYTES) continue;
    let decoded = rawStream;
    try {
      const streamBuf = Buffer.from(rawStream, "latin1");
      decoded = zlib
        .inflateSync(streamBuf, { maxOutputLength: MAX_DECOMPRESSED_BYTES })
        .toString("utf8");
    } catch {
      // Stream might be uncompressed plain text or image bytes.
      continue;
    }

    const literalMatches = decoded.match(/\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g) ?? [];
    for (const m of literalMatches) {
      const inner = /\(([\s\S]*)\)\s*Tj/.exec(m);
      if (inner?.[1]) chunks.push(unescapePdfString(inner[1]));
    }

    const tjArrayMatches = decoded.match(/\[([\s\S]*?)\]\s*TJ/g) ?? [];
    for (const arr of tjArrayMatches) {
      const parts = arr.match(/\(([^()\\]*(?:\\.[^()\\]*)*)\)/g) ?? [];
      const joined = parts
        .map((p) => unescapePdfString(p.slice(1, -1)))
        .join("");
      if (joined.trim()) chunks.push(joined);
    }

    if (chunks.join(" ").length > MAX_EXTRACTED_TEXT_CHARS) break;
  }

  return chunks
    .join("\n")
    .replace(/[^\u0600-\u06FF\u0020-\u007E\n]/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, MAX_EXTRACTED_TEXT_CHARS);
}

export async function parseUploadedAiFiles(
  entries: FormDataEntryValue[],
): Promise<{ ok: true; files: ParsedAiFile[] } | { ok: false; error: string }> {
  const realFiles = entries.filter(
    (entry): entry is File =>
      typeof entry !== "string" && entry.size > 0,
  );

  if (realFiles.length > MAX_AI_FILES_COUNT) {
    return {
      ok: false,
      error: `الحد الأقصى هو ${MAX_AI_FILES_COUNT} ملفات في كل عملية تحليل.`,
    };
  }

  const parsed: ParsedAiFile[] = [];

  for (const file of realFiles) {
    if (file.size > MAX_AI_FILE_BYTES) {
      return {
        ok: false,
        error: `حجم الملف "${file.name}" يتجاوز الحد الأقصى (4 ميجابايت).`,
      };
    }

    const data = Buffer.from(await file.arrayBuffer());
    const mimeType = detectMime(data, file.name);
    if (!mimeType) {
      return {
        ok: false,
        error: `نوع الملف "${file.name}" غير مدعوم. الصيغ المسموحة: PDF, XLSX, DOCX, JPG, PNG, WebP.`,
      };
    }

    let extractedText = "";
    let isScannedOrImage = false;

    if (mimeType.startsWith("image/")) {
      isScannedOrImage = true;
    } else if (
      mimeType ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      extractedText = extractDocxText(data);
    } else if (
      mimeType ===
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    ) {
      extractedText = extractXlsxText(data);
    } else if (mimeType === "application/pdf") {
      extractedText = extractPdfText(data);
      if (extractedText.length < 15) {
        isScannedOrImage = true;
      }
    }

    parsed.push({
      fileName: sanitizeFileName(file.name),
      mimeType,
      sizeBytes: data.byteLength,
      data,
      extractedText,
      isScannedOrImage,
    });
  }

  return { ok: true, files: parsed };
}
