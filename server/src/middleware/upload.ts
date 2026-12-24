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
