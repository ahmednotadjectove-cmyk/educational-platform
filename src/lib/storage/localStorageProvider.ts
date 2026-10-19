import fs from 'fs';
import path from 'path';
import os from 'os';
import { Readable } from 'stream';
import { IStorageProvider, StorageUploadResult } from './types';
import { sanitizeFilename, generateStorageKey, assertPathWithinBase } from '../security/filenameSanitizer';
import { db } from '../db';

const IS_SERVERLESS = process.env.VERCEL === '1' || !!process.env.AWS_LAMBDA_FUNCTION_NAME;
const DEFAULT_LOCAL_DIR = IS_SERVERLESS
  ? path.join(os.tmpdir(), 'nexora_uploads')
  : path.resolve(process.cwd(), 'storage_data', 'uploads');

export class LocalStorageProvider implements IStorageProvider {
  readonly name = 'local' as const;
  private baseDir: string;

  constructor(customBaseDir?: string) {
    this.baseDir = customBaseDir
      ? path.resolve(process.cwd(), customBaseDir)
      : (process.env.STORAGE_LOCAL_DIR ? path.resolve(process.cwd(), process.env.STORAGE_LOCAL_DIR) : DEFAULT_LOCAL_DIR);
    this.ensureDirectory(this.baseDir);
  }

  private ensureDirectory(dir: string) {
    try {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    } catch (e) {
      console.warn(`[LocalStorageProvider] Could not create directory ${dir}:`, e);
    }
  }

  public async upload(
    fileBuffer: Buffer,
    filename: string,
    mimeType: string,
    metadata?: Record<string, string | undefined>
  ): Promise<StorageUploadResult> {
    const courseId = metadata?.courseId || 'general';
    const { safeName } = sanitizeFilename(filename);
    const storageKey = generateStorageKey(courseId, safeName);
    const fullPath = path.join(this.baseDir, storageKey);

    // Prevent directory traversal
    if (!assertPathWithinBase(this.baseDir, fullPath)) {
      throw new Error('Security violation: Attempted path traversal in storage key generation.');
    }

    this.ensureDirectory(path.dirname(fullPath));
    try {
      await fs.promises.writeFile(fullPath, fileBuffer);
    } catch (e) {
      console.warn('[LocalStorageProvider] Local disk write warning:', e);
    }

    // Save to Postgres blob storage so the file is shared across all Vercel serverless containers!
    try {
      await db.saveFileBlob(storageKey, fileBuffer.toString('base64'), mimeType);
    } catch (e) {
      console.warn('[LocalStorageProvider] Postgres blob save warning:', e);
    }

    return {
      storageKey,
      storageProvider: 'local',
      sizeBytes: fileBuffer.length,
      externalUrl: `/api/files/download?key=${encodeURIComponent(storageKey)}`,
    };
  }

  public async getStream(
    storageKey: string,
    rangeHeader?: string | null
  ): Promise<{
    stream: Readable;
    contentLength?: number;
    mimeType?: string;
    status?: number;
    contentRange?: string;
    acceptRanges?: string;
  }> {
    // 1. Check Postgres blob storage first (shared across all serverless lambda instances)
    try {
      const blob = await db.getFileBlob(storageKey);
      if (blob && blob.dataBase64) {
        const fullBuffer = Buffer.from(blob.dataBase64, 'base64');
        if (rangeHeader) {
          const parts = rangeHeader.replace(/bytes=/, '').split('-');
          const start = parseInt(parts[0], 10);
          const end = parts[1] ? parseInt(parts[1], 10) : fullBuffer.length - 1;
          const chunksize = end - start + 1;
          const sliced = fullBuffer.subarray(start, end + 1);
          return {
            stream: Readable.from(sliced),
            contentLength: chunksize,
            mimeType: blob.mimeType || 'application/octet-stream',
            status: 206,
            contentRange: `bytes ${start}-${end}/${fullBuffer.length}`,
            acceptRanges: 'bytes',
          };
        }
        return {
          stream: Readable.from(fullBuffer),
          contentLength: fullBuffer.length,
          mimeType: blob.mimeType || 'application/octet-stream',
          status: 200,
          acceptRanges: 'bytes',
        };
      }
    } catch (e) {
      console.warn('[LocalStorageProvider] Postgres blob read error:', e);
    }

    const fullPath = path.join(this.baseDir, storageKey);

    if (!assertPathWithinBase(this.baseDir, fullPath)) {
      throw new Error('Security violation: Unauthorized path access.');
    }

    if (!fs.existsSync(fullPath)) {
      if (storageKey.startsWith('sample/')) {
        const stubBuffer = Buffer.from(`Nexora Academy Sample Course Material Content for: ${storageKey}`);
        return {
          stream: Readable.from(stubBuffer),
          contentLength: stubBuffer.length,
          mimeType: 'text/plain',
          status: 200,
          acceptRanges: 'bytes',
        };
      }
      throw new Error(`File not found at storage key: ${storageKey}`);
    }

    const stat = await fs.promises.stat(fullPath);
    if (rangeHeader) {
      const parts = rangeHeader.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
      const chunksize = end - start + 1;
      const stream = fs.createReadStream(fullPath, { start, end });
      return {
        stream,
        contentLength: chunksize,
        status: 206,
        contentRange: `bytes ${start}-${end}/${stat.size}`,
        acceptRanges: 'bytes',
      };
    }

    const stream = fs.createReadStream(fullPath);
    return {
      stream,
      contentLength: stat.size,
      status: 200,
      acceptRanges: 'bytes',
    };
  }

  public async delete(storageKey: string): Promise<boolean> {
    const fullPath = path.join(this.baseDir, storageKey);
    if (!assertPathWithinBase(this.baseDir, fullPath)) return false;

    if (fs.existsSync(fullPath)) {
      await fs.promises.unlink(fullPath);
      return true;
    }
    return false;
  }

  public async exists(storageKey: string): Promise<boolean> {
    if (storageKey.startsWith('sample/')) return true;
    const fullPath = path.join(this.baseDir, storageKey);
    if (!assertPathWithinBase(this.baseDir, fullPath)) return false;
    return fs.existsSync(fullPath);
  }

  public async getPublicUrl(storageKey: string): Promise<string | null> {
    return `/api/files/download?key=${encodeURIComponent(storageKey)}`;
  }
}
