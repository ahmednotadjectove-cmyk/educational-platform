export type UserRole = 'admin' | 'instructor' | 'student';

export interface User {
  id: string;
  name: string;
  email: string;
  username?: string;
  passwordHash?: string;
  passwordSalt?: string;
  role: UserRole;
  avatarUrl?: string;
  department?: string;
  enrolledCourseIds?: string[];
  createdAt: string;
  isDevSample?: boolean;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  description: string;
  instructorId: string;
  instructorName: string;
  category: string;
  term: string;
  bannerGradient: string;
  isPublished: boolean;
  enrolledStudentsCount: number;
  filesCount: number;
  createdAt: string;
  isDevSample?: boolean;
}

export interface Folder {
  id: string;
  name: string;
  courseId: string;
  parentFolderId?: string | null;
  createdBy: string;
  color?: string;
  itemCount: number;
  createdAt: string;
  updatedAt: string;
  isDevSample?: boolean;
}

export type StorageProviderType = 'local' | 'google-drive';

export interface FileItem {
  id: string;
  name: string;
  originalName: string;
  extension: string;
  mimeType: string;
  sizeBytes: number;
  courseId: string;
  folderId?: string | null;
  uploadedBy: string;
  uploaderName: string;
  storageProvider: StorageProviderType;
  storageKey: string;
  externalUrl?: string;
  isRestricted: boolean;
  downloadCount: number;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  isDevSample?: boolean;
}

export interface CourseEnrollment {
  id: string;
  userId: string;
  courseId: string;
  role: UserRole;
  enrolledAt: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  action: 'UPLOAD' | 'DOWNLOAD' | 'DELETE' | 'CREATE_FOLDER' | 'CREATE_COURSE' | 'DRIVE_SYNC' | 'PERMISSION_DENIED' | 'LOGIN' | 'CREATE_USER' | 'DELETE_USER';
  resourceType: 'FILE' | 'FOLDER' | 'COURSE' | 'USER' | 'AUTH';
  resourceId?: string;
  details: string;
  ipAddress?: string;
  timestamp: string;
}

export interface SystemStats {
  totalUsers: number;
  totalCourses: number;
  totalFolders: number;
  totalFiles: number;
  usedStorageBytes: number;
  quotaStorageBytes: number;
  googleDriveConnected: boolean;
  googleDriveAccountEmail?: string;
}

export interface DriveItem {
  id: string;
  name: string;
  mimeType: string;
  size?: number;
  modifiedTime: string;
  iconLink?: string;
  thumbnailLink?: string;
  isFolder: boolean;
}
