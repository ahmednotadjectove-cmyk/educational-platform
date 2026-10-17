import fs from 'fs';
import path from 'path';
import { Readable } from 'stream';
import { IStorageProvider, StorageUploadResult } from './types';
import { sanitizeFilename, generateStorageKey, assertPathWithinBase } from '../security/filenameSanitizer';

export class LocalStorageProvider implements IStorageProvider {
  readonly name = 'local' as const;
  private baseDir: string;

  constructor(customBaseDir?: string) {
    this.baseDir = path.resolve(process.cwd(), customBaseDir || process.env.STORAGE_LOCAL_DIR || './storage_data/uploads');
    this.ensureDirectory(this.baseDir);
  }

  private ensureDirectory(dir: string) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  public async upload(
    fileBuffer: Buffer,
    filename: string,
    mimeType: string,
    metadata?: Record<string, string>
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
    await fs.promises.writeFile(fullPath, fileBuffer);

    return {
      storageKey,
      storageProvider: 'local',
      sizeBytes: fileBuffer.length,
      externalUrl: `/api/files/download?key=${encodeURIComponent(storageKey)}`,
    };
  }

  public async getStream(storageKey: string): Promise<{ stream: Readable; contentLength?: number; mimeType?: string }> {
    const fullPath = path.join(this.baseDir, storageKey);

    if (!assertPathWithinBase(this.baseDir, fullPath)) {
      throw new Error('Security violation: Unauthorized path access.');
    }

    if (!fs.existsSync(fullPath)) {
      // In development mode, check if it's a sample mock file and generate stub content
      if (storageKey.startsWith('sample/')) {
        const stubBuffer = Buffer.from(`Nexora Academy Sample Course Material Content for: ${storageKey}`);
        return {
          stream: Readable.from(stubBuffer),
          contentLength: stubBuffer.length,
          mimeType: 'text/plain',
        };
      }
      throw new Error(`File not found at storage key: ${storageKey}`);
    }

    const stat = await fs.promises.stat(fullPath);
    const stream = fs.createReadStream(fullPath);

    return {
      stream,
      contentLength: stat.size,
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
