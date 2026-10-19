import { Readable } from 'stream';

export interface StorageUploadResult {
  storageKey: string;
  storageProvider: 'local' | 'google-drive';
  sizeBytes: number;
  externalUrl?: string;
}

export interface IStorageProvider {
  /**
   * Provider identifier
   */
  readonly name: 'local' | 'google-drive';

  /**
   * Uploads a file buffer or stream to the storage backend
   */
  upload(
    fileBuffer: Buffer,
    filename: string,
    mimeType: string,
    metadata?: Record<string, string | undefined>
  ): Promise<StorageUploadResult>;

  /**
   * Retrieves a file stream for downloading or previewing
   */
  getStream(
    storageKey: string,
    rangeHeader?: string | null
  ): Promise<{
    stream: Readable;
    contentLength?: number;
    mimeType?: string;
    status?: number;
    contentRange?: string;
    acceptRanges?: string;
  }>;

  /**
   * Deletes a file from storage
   */
  delete(storageKey: string): Promise<boolean>;

  /**
   * Checks if file exists
   */
  exists(storageKey: string): Promise<boolean>;

  /**
   * Gets a direct preview or view URL if supported
   */
  getPublicUrl?(storageKey: string): Promise<string | null>;
}
