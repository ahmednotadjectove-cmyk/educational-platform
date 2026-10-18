import fs from 'fs';
import path from 'path';
import os from 'os';
import { User, Course, Folder, FileItem, CourseEnrollment, AuditLog, SystemStats } from '../types';
import { hashPassword } from '../auth/password';

interface DatabaseSchema {
  version: number;
  users: User[];
  courses: Course[];
  folders: Folder[];
  files: FileItem[];
  enrollments: CourseEnrollment[];
  auditLogs: AuditLog[];
  googleDriveSettings: {
    connected: boolean;
    accountEmail?: string;
    accessToken?: string;
    refreshToken?: string;
    expiryDate?: number;
    rootFolderId?: string;
  };
}

const IS_SERVERLESS = process.env.VERCEL === '1' || !!process.env.AWS_LAMBDA_FUNCTION_NAME;
const DB_DIR = IS_SERVERLESS
  ? path.join(os.tmpdir(), 'nexora_data')
  : path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'nexora_store.json');
const ROOT_SEED_FILE = path.resolve(process.cwd(), 'data', 'nexora_store.json');

function createDefaultAdmin(): User {
  const { hash, salt } = hashPassword('admin123');
  return {
    id: 'user_admin_ahmed',
    name: 'Eng. Ahmed Abmaqsoud',
    username: 'admin',
    email: 'admin@abmaqsoud.com',
    passwordHash: hash,
    passwordSalt: salt,
    role: 'admin',
    department: 'Platform Director',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    createdAt: new Date().toISOString(),
  };
}

class Database {
  private data: DatabaseSchema;

  constructor() {
    this.ensureDirectory();
    this.data = this.load();
  }

  private ensureDirectory() {
    try {
      if (!fs.existsSync(DB_DIR)) {
        fs.mkdirSync(DB_DIR, { recursive: true });
      }
    } catch (e) {
      console.warn('Could not create directory for database:', e);
    }
  }

  public load(): DatabaseSchema {
    this.ensureDirectory();

    // If on serverless (Vercel) and DB_FILE doesn't exist yet in /tmp, copy from repository root seed file
    if (!fs.existsSync(DB_FILE)) {
      if (fs.existsSync(ROOT_SEED_FILE)) {
        try {
          const rootContent = fs.readFileSync(ROOT_SEED_FILE, 'utf-8');
          fs.writeFileSync(DB_FILE, rootContent, 'utf-8');
          return this.migrate(JSON.parse(rootContent));
        } catch (e) {
          console.warn('Failed to copy seed from repository root data file, initializing new:', e);
        }
      }

      const initial: DatabaseSchema = {
        version: 2,
        users: [createDefaultAdmin()],
        courses: [],
        folders: [],
        files: [],
        enrollments: [],
        auditLogs: [],
        googleDriveSettings: { connected: false },
      };
      this.saveInitial(initial);
      return initial;
    }

    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      return this.migrate(parsed);
    } catch (err) {
      console.error('Failed to parse database file. Initializing clean fallback.', err);
      const initial: DatabaseSchema = {
        version: 2,
        users: [createDefaultAdmin()],
        courses: [],
        folders: [],
        files: [],
        enrollments: [],
        auditLogs: [],
        googleDriveSettings: { connected: false },
      };
      this.saveInitial(initial);
      return initial;
    }
  }

  private saveInitial(data: DatabaseSchema) {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to save initial database file:', e);
    }
  }

  private persist() {
    this.ensureDirectory();
    try {
      const tempFile = `${DB_FILE}.tmp`;
      fs.writeFileSync(tempFile, JSON.stringify(this.data, null, 2), 'utf-8');
      fs.renameSync(tempFile, DB_FILE);
    } catch (e) {
      try {
        fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
      } catch (err) {
        console.error('Failed to persist database:', err);
      }
    }
  }

  private migrate(data: DatabaseSchema): DatabaseSchema {
    let changed = false;

    if (!data.users || data.users.length === 0) {
      data.users = [createDefaultAdmin()];
      changed = true;
    } else {
      const admin = data.users.find((u) => u.role === 'admin' || u.username === 'admin');
      if (admin) {
        admin.name = 'Eng. Ahmed Abmaqsoud';
        if (!admin.username) admin.username = 'admin';
        if (!admin.passwordSalt || admin.passwordHash === 'admin123') {
          const { hash, salt } = hashPassword('admin123');
          admin.passwordHash = hash;
          admin.passwordSalt = salt;
          changed = true;
        }
      } else {
        data.users.unshift(createDefaultAdmin());
        changed = true;
      }
    }

    if (!data.courses) data.courses = [];
    if (!data.folders) data.folders = [];
    if (!data.files) data.files = [];
    if (!data.enrollments) data.enrollments = [];
    if (!data.auditLogs) data.auditLogs = [];
    if (!data.googleDriveSettings) data.googleDriveSettings = { connected: false };

    if (changed) {
      this.data = data;
      this.persist();
    }

    return data;
  }

  public createBackup(): string {
    this.ensureDirectory();
    const backupDir = path.join(DB_DIR, 'backups');
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = path.join(backupDir, `nexora_backup_${timestamp}.json`);
    fs.copyFileSync(DB_FILE, backupPath);
    return backupPath;
  }

  // Users
  public getUsers(): User[] {
    this.data = this.load();
    return this.data.users;
  }

  public getUserById(id: string): User | undefined {
    this.data = this.load();
    return this.data.users.find((u) => u.id === id);
  }

  public getUserByEmailOrUsername(identifier: string): User | undefined {
    this.data = this.load();
    const clean = identifier.trim().toLowerCase();
    return this.data.users.find(
      (u) =>
        (u.email && u.email.toLowerCase() === clean) ||
        (u.username && u.username.toLowerCase() === clean)
    );
  }

  public addUser(user: User): User {
    this.data = this.load();
    this.data.users.push(user);
    this.persist();
    return user;
  }

  public updateUser(userId: string, updates: Partial<User>): User | undefined {
    this.data = this.load();
    const user = this.data.users.find((u) => u.id === userId);
    if (user) {
      Object.assign(user, updates);
      this.persist();
    }
    return user;
  }

  public deleteUser(userId: string): boolean {
    this.data = this.load();
    const idx = this.data.users.findIndex((u) => u.id === userId);
    if (idx !== -1) {
      this.data.users.splice(idx, 1);
      this.data.enrollments = this.data.enrollments.filter((e) => e.userId !== userId);
      this.persist();
      return true;
    }
    return false;
  }

  // Courses
  public getCourses(): Course[] {
    this.data = this.load();
    return this.data.courses;
  }

  public getCourseById(id: string): Course | undefined {
    this.data = this.load();
    return this.data.courses.find((c) => c.id === id);
  }

  public addCourse(course: Course): Course {
    this.data = this.load();
    this.data.courses.push(course);
    this.persist();
    return course;
  }

  public deleteCourse(id: string): boolean {
    this.data = this.load();
    const idx = this.data.courses.findIndex((c) => c.id === id);
    if (idx !== -1) {
      this.data.courses.splice(idx, 1);
      this.data.folders = this.data.folders.filter((f) => f.courseId !== id);
      this.data.files = this.data.files.filter((f) => f.courseId !== id);
      this.data.enrollments = this.data.enrollments.filter((e) => e.courseId !== id);
      this.persist();
      return true;
    }
    return false;
  }

  // Enrollments
  public getEnrollments(): CourseEnrollment[] {
    this.data = this.load();
    return this.data.enrollments;
  }

  public getUserEnrollments(userId: string): CourseEnrollment[] {
    this.data = this.load();
    return this.data.enrollments.filter((e) => e.userId === userId);
  }

  public isUserEnrolledInCourse(userId: string, courseId: string): boolean {
    this.data = this.load();
    return this.data.enrollments.some((e) => e.userId === userId && e.courseId === courseId);
  }

  public enrollUser(userId: string, courseId: string, role: User['role'] = 'student'): CourseEnrollment {
    this.data = this.load();
    const existing = this.data.enrollments.find((e) => e.userId === userId && e.courseId === courseId);
    if (existing) return existing;

    const enrollment: CourseEnrollment = {
      id: `enr_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      userId,
      courseId,
      role,
      enrolledAt: new Date().toISOString(),
    };
    this.data.enrollments.push(enrollment);

    const course = this.getCourseById(courseId);
    if (course) {
      course.enrolledStudentsCount = this.data.enrollments.filter((e) => e.courseId === courseId).length;
    }

    this.persist();
    return enrollment;
  }

  public unenrollUser(userId: string, courseId: string): boolean {
    this.data = this.load();
    const idx = this.data.enrollments.findIndex((e) => e.userId === userId && e.courseId === courseId);
    if (idx !== -1) {
      this.data.enrollments.splice(idx, 1);
      const course = this.getCourseById(courseId);
      if (course) {
        course.enrolledStudentsCount = this.data.enrollments.filter((e) => e.courseId === courseId).length;
      }
      this.persist();
      return true;
    }
    return false;
  }

  // Folders
  public getFolders(courseId?: string, parentFolderId?: string | null): Folder[] {
    this.data = this.load();
    let result = this.data.folders;
    if (courseId) {
      result = result.filter((f) => f.courseId === courseId);
    }
    if (parentFolderId !== undefined) {
      result = result.filter((f) => (f.parentFolderId || null) === (parentFolderId || null));
    }
    return result;
  }

  public getFolderById(id: string): Folder | undefined {
    this.data = this.load();
    return this.data.folders.find((f) => f.id === id);
  }

  public addFolder(folder: Folder): Folder {
    this.data = this.load();
    this.data.folders.push(folder);
    this.persist();
    return folder;
  }

  public deleteFolder(folderId: string): boolean {
    this.data = this.load();
    const folder = this.getFolderById(folderId);
    if (!folder) return false;

    const childFolders = this.data.folders.filter((f) => f.parentFolderId === folderId);
    for (const child of childFolders) {
      this.deleteFolder(child.id);
    }

    this.data.files = this.data.files.filter((file) => file.folderId !== folderId);
    this.data.folders = this.data.folders.filter((f) => f.id !== folderId);

    this.persist();
    return true;
  }

  // Files
  public getFiles(filter?: {
    courseId?: string;
    folderId?: string | null;
    search?: string;
    tag?: string;
  }): FileItem[] {
    this.data = this.load();
    let files = this.data.files;

    if (filter?.courseId) {
      files = files.filter((f) => f.courseId === filter.courseId);
    }
    if (filter?.folderId !== undefined) {
      files = files.filter((f) => (f.folderId || null) === (filter.folderId || null));
    }
    if (filter?.search) {
      const q = filter.search.toLowerCase();
      files = files.filter((f) => f.name.toLowerCase().includes(q) || f.originalName.toLowerCase().includes(q));
    }
    if (filter?.tag) {
      files = files.filter((f) => f.tags.includes(filter.tag!));
    }

    return files;
  }

  public getFileById(id: string): FileItem | undefined {
    this.data = this.load();
    return this.data.files.find((f) => f.id === id);
  }

  public addFile(file: FileItem): FileItem {
    this.data = this.load();
    this.data.files.push(file);

    const course = this.getCourseById(file.courseId);
    if (course) {
      course.filesCount = this.data.files.filter((f) => f.courseId === file.courseId).length;
    }

    if (file.folderId) {
      const folder = this.getFolderById(file.folderId);
      if (folder) {
        folder.itemCount = this.data.files.filter((f) => f.folderId === file.folderId).length;
      }
    }

    this.persist();
    return file;
  }

  public updateFile(id: string, updates: Partial<FileItem>): FileItem | undefined {
    this.data = this.load();
    const file = this.data.files.find((f) => f.id === id);
    if (file) {
      Object.assign(file, updates, { updatedAt: new Date().toISOString() });
      this.persist();
    }
    return file;
  }

  public incrementDownload(id: string): void {
    this.data = this.load();
    const file = this.data.files.find((f) => f.id === id);
    if (file) {
      file.downloadCount = (file.downloadCount || 0) + 1;
      this.persist();
    }
  }

  public deleteFile(id: string): boolean {
    this.data = this.load();
    const idx = this.data.files.findIndex((f) => f.id === id);
    if (idx !== -1) {
      const file = this.data.files[idx];
      this.data.files.splice(idx, 1);

      const course = this.getCourseById(file.courseId);
      if (course) {
        course.filesCount = this.data.files.filter((f) => f.courseId === file.courseId).length;
      }
      if (file.folderId) {
        const folder = this.getFolderById(file.folderId);
        if (folder) {
          folder.itemCount = this.data.files.filter((f) => f.folderId === file.folderId).length;
        }
      }
      this.persist();
      return true;
    }
    return false;
  }

  // Audit Logs
  public addAuditLog(log: Omit<AuditLog, 'id' | 'timestamp'>): AuditLog {
    this.data = this.load();
    const fullLog: AuditLog = {
      ...log,
      id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    this.data.auditLogs.unshift(fullLog);
    if (this.data.auditLogs.length > 1000) {
      this.data.auditLogs.pop();
    }
    this.persist();
    return fullLog;
  }

  public getAuditLogs(limit: number = 50): AuditLog[] {
    this.data = this.load();
    return this.data.auditLogs.slice(0, limit);
  }

  // Google Drive Settings
  public getGoogleDriveSettings() {
    this.data = this.load();
    return this.data.googleDriveSettings;
  }

  public updateGoogleDriveSettings(settings: Partial<DatabaseSchema['googleDriveSettings']>) {
    this.data = this.load();
    this.data.googleDriveSettings = {
      ...this.data.googleDriveSettings,
      ...settings,
    };
    this.persist();
    return this.data.googleDriveSettings;
  }

  public getSystemStats(): SystemStats {
    this.data = this.load();
    const totalStorageBytes = this.data.files.reduce((acc, f) => acc + (f.sizeBytes || 0), 0);
    return {
      totalUsers: this.data.users.length,
      totalCourses: this.data.courses.length,
      totalFolders: this.data.folders.length,
      totalFiles: this.data.files.length,
      usedStorageBytes: totalStorageBytes,
      quotaStorageBytes: 10 * 1024 * 1024 * 1024,
      googleDriveConnected: !!this.data.googleDriveSettings.connected,
      googleDriveAccountEmail: this.data.googleDriveSettings.accountEmail,
    };
  }
}

export const db = new Database();
