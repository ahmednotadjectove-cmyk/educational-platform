import { IStorageProvider } from './types';
import { LocalStorageProvider } from './localStorageProvider';
import { GoogleDriveProvider } from './googleDriveProvider';

class StorageManager {
  private localProvider: LocalStorageProvider;
  private driveProvider: GoogleDriveProvider;

  constructor() {
    this.localProvider = new LocalStorageProvider();
    this.driveProvider = new GoogleDriveProvider();
  }

  public getProvider(type?: 'local' | 'google-drive'): IStorageProvider {
    if (type === 'google-drive') {
      return this.driveProvider;
    }
    const defaultType = process.env.STORAGE_PROVIDER || 'local';
    return defaultType === 'google-drive' ? this.driveProvider : this.localProvider;
  }

  public getLocal(): LocalStorageProvider {
    return this.localProvider;
  }

  public getDrive(): GoogleDriveProvider {
    return this.driveProvider;
  }
}

export const storage = new StorageManager();
