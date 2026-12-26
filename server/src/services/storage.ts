import { Readable } from "node:stream";
import mongoose, { isValidObjectId } from "mongoose";

export interface StoredFileInput {
  buffer: Buffer;
  fileName: string;
  contentType: string;
  metadata?: Record<string, unknown>;
}

export interface StoredFileResult {
  fileId: string;
  fileName: string;
  contentType: string;
  size: number;
}

export interface StorageService {
  upload(input: StoredFileInput): Promise<StoredFileResult>;
  downloadStream(fileId: string): Readable;
  delete(fileId: string): Promise<void>;
}

export class GridFsStorageService implements StorageService {
  private readonly bucketName: string;

  constructor(bucketName = "carepathAttachments") {
    this.bucketName = bucketName;
  }

  private getBucket() {
    const db = mongoose.connection.db;
    if (!db) {
      throw new Error("Database connection is not ready for GridFS storage.");
    }
    return new mongoose.mongo.GridFSBucket(db, { bucketName: this.bucketName });
  }

  async upload(input: StoredFileInput): Promise<StoredFileResult> {
    const bucket = this.getBucket();

    return new Promise<StoredFileResult>((resolve, reject) => {
      const uploadStream = bucket.openUploadStream(input.fileName, {
        metadata: {
          contentType: input.contentType,
          ...input.metadata,
        },
      });

      uploadStream.on("error", reject);
      uploadStream.on("finish", () => {
        resolve({
          fileId: String(uploadStream.id),
          fileName: input.fileName,
          contentType: input.contentType,
          size: input.buffer.length,
        });
      });

      uploadStream.end(input.buffer);
    });
  }

  downloadStream(fileId: string): Readable {
    if (!isValidObjectId(fileId)) {
      const stream = new Readable({
        read() {
          this.destroy(new Error("File not found"));
        },
      });
      return stream;
    }

    const bucket = this.getBucket();
    return bucket.openDownloadStream(new mongoose.Types.ObjectId(fileId));
  }

  async delete(fileId: string): Promise<void> {
    if (!isValidObjectId(fileId)) {
      return;
    }

    const bucket = this.getBucket();
    try {
      await bucket.delete(new mongoose.Types.ObjectId(fileId));
    } catch (error: unknown) {
      if (
        error instanceof Error &&
        (error.message.includes("File not found") || error.message.includes("FileNotFound"))
      ) {
        return;
      }
      throw error;
    }
  }
}

export const defaultStorageService: StorageService = new GridFsStorageService();
