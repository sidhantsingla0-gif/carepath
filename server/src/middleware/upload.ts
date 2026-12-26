import path from "node:path";
import multer from "multer";

export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
export const MAX_ATTACHMENTS_PER_PLAN = 10;

export const ALLOWED_ATTACHMENT_MIME_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
]);

export class UploadValidationError extends Error {
  readonly status = 400;

  constructor(message: string) {
    super(message);
    this.name = "UploadValidationError";
  }
}

export function sanitizeFileName(rawName: string): string {
  const baseName = path.basename(rawName).trim();
  const cleaned = baseName.replace(/[^\w.\- ()]/g, "_").slice(0, 200);
  return cleaned || "document";
}

export function matchesAllowedSignature(buffer: Buffer, mimetype: string): boolean {
  if (mimetype === "application/pdf") {
    return buffer.length >= 5 && buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  }

  if (mimetype === "image/png") {
    const pngHeader = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    return (
      buffer.length >= pngHeader.length &&
      pngHeader.every((byte, index) => buffer[index] === byte)
    );
  }

  if (mimetype === "image/jpeg") {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }

  return false;
}

export const attachmentUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_ATTACHMENT_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_ATTACHMENT_MIME_TYPES.has(file.mimetype)) {
      callback(new UploadValidationError("Only PDF, PNG, and JPEG files are allowed."));
      return;
    }
    callback(null, true);
  },
});
