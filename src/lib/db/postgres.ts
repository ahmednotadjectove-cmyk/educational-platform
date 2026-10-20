import { neon } from '@neondatabase/serverless';
import { User, Course, Folder, FileItem, CourseEnrollment, AuditLog, SystemStats, UserRole } from '../types';
import { hashPassword } from '../auth/password';

export function getPostgresConnectionString(): string | null {
  return (
    process.env.POSTGRES_URL ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL_NON_POOLING ||
    null
  );
}

let isInitialized = false;

function getSql() {
  const connectionString = getPostgresConnectionString();
  if (!connectionString) {
    throw new Error('Postgres connection string is not set in environment.');
  }
  return neon(connectionString);
}

export async function ensurePostgresTables(): Promise<void> {
  if (isInitialized) return;
  const sql = getSql();

  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student',
      department TEXT,
      avatar_url TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      instructor_id TEXT,
      instructor_name TEXT,
      category TEXT DEFAULT 'General Studies',
      term TEXT DEFAULT 'Spring 2025',
      banner_gradient TEXT DEFAULT 'from-orange-600 via-amber-600 to-stone-900',
      is_published BOOLEAN DEFAULT true,
      enrolled_students_count INTEGER DEFAULT 0,
      files_count INTEGER DEFAULT 0,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS folders (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      parent_folder_id TEXT,
      created_by TEXT,
      color TEXT DEFAULT '#FF6B00',
      item_count INTEGER DEFAULT 0,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS files (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      original_name TEXT NOT NULL,
      extension TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes BIGINT NOT NULL,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      folder_id TEXT,
      uploaded_by TEXT NOT NULL,
      uploader_name TEXT NOT NULL,
      storage_provider TEXT NOT NULL DEFAULT 'local',
      storage_key TEXT NOT NULL,
      external_url TEXT,
      is_restricted BOOLEAN DEFAULT false,
      download_count INTEGER DEFAULT 0,
      tags TEXT DEFAULT '[]',
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS enrollments (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      role TEXT NOT NULL DEFAULT 'student',
      enrolled_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(user_id, course_id)
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      timestamp TIMESTAMPTZ DEFAULT NOW(),
      user_id TEXT,
      user_name TEXT,
      action TEXT NOT NULL,
      resource_type TEXT NOT NULL,
      resource_id TEXT,
      details TEXT
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS google_drive_settings (
      id TEXT PRIMARY KEY DEFAULT 'default',
      connected BOOLEAN DEFAULT false,
      account_email TEXT,
      access_token TEXT,
      refresh_token TEXT,
      expiry_date BIGINT,
      root_folder_id TEXT
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS file_blobs (
      file_id TEXT PRIMARY KEY,
      data_base64 TEXT NOT NULL,
      mime_type TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS file_chunks (
      upload_id TEXT NOT NULL,
      chunk_index INTEGER NOT NULL,
      total_chunks INTEGER NOT NULL,
      data_base64 TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      PRIMARY KEY (upload_id, chunk_index)
    );
  `;

  // Seed default admin if no users exist
  const existingUsers = await sql`SELECT id FROM users LIMIT 1`;
  if (existingUsers.length === 0) {
    const { hash, salt } = hashPassword('admin123');
    await sql`
      INSERT INTO users (
        id, name, username, email, password_hash, password_salt, role, department, avatar_url, created_at
      ) VALUES (
        'user_admin_ahmed',
        'Eng. Ahmed Abmaqsoud',
        'admin',
        'admin@abmaqsoud.com',
        ${hash},
        ${salt},
        'admin',
        'Platform Director',
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        NOW()
      ) ON CONFLICT (username) DO NOTHING
    `;
  }

  isInitialized = true;
}

// -------------------------------------------------------------
// Row Mappers
// -------------------------------------------------------------
function mapUser(row: any): User {
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    email: row.email,
    passwordHash: row.password_hash,
    passwordSalt: row.password_salt,
    role: row.role as UserRole,
    department: row.department || undefined,
    avatarUrl: row.avatar_url || undefined,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

function mapCourse(row: any): Course {
  return {
    id: row.id,
    code: row.code,
    title: row.title,
    description: row.description || '',
    instructorId: row.instructor_id,
    instructorName: row.instructor_name,
    category: row.category,
    term: row.term,
    bannerGradient: row.banner_gradient,
    isPublished: !!row.is_published,
    enrolledStudentsCount: Number(row.enrolled_students_count || 0),
    filesCount: Number(row.files_count || 0),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

function mapFolder(row: any): Folder {
  return {
    id: row.id,
    name: row.name,
    courseId: row.course_id,
    parentFolderId: row.parent_folder_id || null,
    createdBy: row.created_by,
    color: row.color,
    itemCount: Number(row.item_count || 0),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

function mapFile(row: any): FileItem {
  let tags: string[] = [];
  try {
    tags = Array.isArray(row.tags) ? row.tags : JSON.parse(row.tags || '[]');
  } catch {
    tags = [];
  }

  return {
    id: row.id,
    name: row.name,
    originalName: row.original_name,
    extension: row.extension,
    mimeType: row.mime_type,
    sizeBytes: Number(row.size_bytes || 0),
    courseId: row.course_id,
    folderId: row.folder_id || null,
    uploadedBy: row.uploaded_by,
    uploaderName: row.uploader_name,
    storageProvider: row.storage_provider,
    storageKey: row.storage_key,
    externalUrl: row.external_url || undefined,
    isRestricted: !!row.is_restricted,
    downloadCount: Number(row.download_count || 0),
    tags,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

function mapEnrollment(row: any): CourseEnrollment {
  return {
    id: row.id,
    userId: row.user_id,
    courseId: row.course_id,
    role: row.role as UserRole,
    enrolledAt: row.enrolled_at ? new Date(row.enrolled_at).toISOString() : new Date().toISOString(),
  };
}

function mapAuditLog(row: any): AuditLog {
  return {
    id: row.id,
    timestamp: row.timestamp ? new Date(row.timestamp).toISOString() : new Date().toISOString(),
    userId: row.user_id || undefined,
    userName: row.user_name || undefined,
    action: row.action,
    resourceType: row.resource_type,
    resourceId: row.resource_id || undefined,
    details: row.details || undefined,
  };
}

// -------------------------------------------------------------
// Database Operations (Postgres Implementation)
// -------------------------------------------------------------
export const postgresDb = {
  async getUsers(): Promise<User[]> {
    await ensurePostgresTables();
    const sql = getSql();
    const rows = await sql`SELECT * FROM users ORDER BY created_at ASC`;
    return rows.map(mapUser);
  },

  async getUserById(id: string): Promise<User | undefined> {
    await ensurePostgresTables();
    const sql = getSql();
    const rows = await sql`SELECT * FROM users WHERE id = ${id} LIMIT 1`;
    return rows.length > 0 ? mapUser(rows[0]) : undefined;
  },

  async getUserByEmailOrUsername(identifier: string): Promise<User | undefined> {
    await ensurePostgresTables();
    const sql = getSql();
    const clean = identifier.trim().toLowerCase();
    const rows = await sql`
      SELECT * FROM users 
      WHERE LOWER(email) = ${clean} OR LOWER(username) = ${clean} 
      LIMIT 1
    `;
    return rows.length > 0 ? mapUser(rows[0]) : undefined;
  },

  async addUser(user: User): Promise<User> {
    await ensurePostgresTables();
    const sql = getSql();
    await sql`
      INSERT INTO users (
        id, name, username, email, password_hash, password_salt, role, department, avatar_url, created_at
      ) VALUES (
        ${user.id},
        ${user.name},
        ${user.username},
        ${user.email},
        ${user.passwordHash},
        ${user.passwordSalt},
        ${user.role},
        ${user.department || null},
        ${user.avatarUrl || null},
        ${user.createdAt || new Date().toISOString()}
      )
    `;
    return user;
  },

  async updateUser(userId: string, updates: Partial<User>): Promise<User | undefined> {
    await ensurePostgresTables();
    const user = await this.getUserById(userId);
    if (!user) return undefined;

    const merged = { ...user, ...updates };
    const sql = getSql();
    await sql`
      UPDATE users SET
        name = ${merged.name},
        username = ${merged.username},
        email = ${merged.email},
        password_hash = ${merged.passwordHash},
        password_salt = ${merged.passwordSalt},
        role = ${merged.role},
        department = ${merged.department || null},
        avatar_url = ${merged.avatarUrl || null}
      WHERE id = ${userId}
    `;
    return merged;
  },

  async deleteUser(userId: string): Promise<boolean> {
    await ensurePostgresTables();
    const sql = getSql();
    await sql`DELETE FROM enrollments WHERE user_id = ${userId}`;
    const result = await sql`DELETE FROM users WHERE id = ${userId} RETURNING id`;
    if (result.length > 0) {
      await sql`
        UPDATE courses 
        SET enrolled_students_count = (SELECT COUNT(*) FROM enrollments WHERE course_id = courses.id)
      `;
      return true;
    }
    return false;
  },

  // Courses
  async getCourses(): Promise<Course[]> {
    await ensurePostgresTables();
    const sql = getSql();
    const rows = await sql`SELECT * FROM courses ORDER BY created_at DESC`;
    return rows.map(mapCourse);
  },

  async getCourseById(id: string): Promise<Course | undefined> {
    await ensurePostgresTables();
    const sql = getSql();
    const rows = await sql`SELECT * FROM courses WHERE id = ${id} LIMIT 1`;
    return rows.length > 0 ? mapCourse(rows[0]) : undefined;
  },

  async addCourse(course: Course): Promise<Course> {
    await ensurePostgresTables();
    const sql = getSql();
    await sql`
      INSERT INTO courses (
        id, code, title, description, instructor_id, instructor_name, category, term,
        banner_gradient, is_published, enrolled_students_count, files_count, created_at
      ) VALUES (
        ${course.id},
        ${course.code},
        ${course.title},
        ${course.description || ''},
        ${course.instructorId},
        ${course.instructorName},
        ${course.category},
        ${course.term},
        ${course.bannerGradient},
        ${course.isPublished},
        ${course.enrolledStudentsCount || 0},
        ${course.filesCount || 0},
        ${course.createdAt || new Date().toISOString()}
      )
    `;
    return course;
  },

  async deleteCourse(id: string): Promise<boolean> {
    await ensurePostgresTables();
    const sql = getSql();
    // Cascade constraints handle folders, files, enrollments
    const res = await sql`DELETE FROM courses WHERE id = ${id} RETURNING id`;
    return res.length > 0;
  },

  // Enrollments
  async getEnrollments(): Promise<CourseEnrollment[]> {
    await ensurePostgresTables();
    const sql = getSql();
    const rows = await sql`SELECT * FROM enrollments ORDER BY enrolled_at DESC`;
    return rows.map(mapEnrollment);
  },

  async getUserEnrollments(userId: string): Promise<CourseEnrollment[]> {
    await ensurePostgresTables();
    const sql = getSql();
    const rows = await sql`SELECT * FROM enrollments WHERE user_id = ${userId} ORDER BY enrolled_at DESC`;
    return rows.map(mapEnrollment);
  },

  async isUserEnrolledInCourse(userId: string, courseId: string): Promise<boolean> {
    await ensurePostgresTables();
    const sql = getSql();
    const rows = await sql`SELECT id FROM enrollments WHERE user_id = ${userId} AND course_id = ${courseId} LIMIT 1`;
    return rows.length > 0;
  },

  async enrollUser(userId: string, courseId: string, role: UserRole = 'student'): Promise<CourseEnrollment> {
    await ensurePostgresTables();
    const sql = getSql();
    const existing = await sql`SELECT * FROM enrollments WHERE user_id = ${userId} AND course_id = ${courseId} LIMIT 1`;
    if (existing.length > 0) {
      return mapEnrollment(existing[0]);
    }

    const id = `enr_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const now = new Date().toISOString();
    await sql`
      INSERT INTO enrollments (id, user_id, course_id, role, enrolled_at)
      VALUES (${id}, ${userId}, ${courseId}, ${role}, ${now})
    `;

    // update count
    await sql`
      UPDATE courses 
      SET enrolled_students_count = (SELECT COUNT(*) FROM enrollments WHERE course_id = ${courseId})
      WHERE id = ${courseId}
    `;

    return { id, userId, courseId, role, enrolledAt: now };
  },

  async unenrollUser(userId: string, courseId: string): Promise<boolean> {
    await ensurePostgresTables();
    const sql = getSql();
    const res = await sql`DELETE FROM enrollments WHERE user_id = ${userId} AND course_id = ${courseId} RETURNING id`;
    if (res.length > 0) {
      await sql`
        UPDATE courses 
        SET enrolled_students_count = (SELECT COUNT(*) FROM enrollments WHERE course_id = ${courseId})
        WHERE id = ${courseId}
      `;
      return true;
    }
    return false;
  },

  // Folders
  async getFolders(courseId?: string, parentFolderId?: string | null): Promise<Folder[]> {
    await ensurePostgresTables();
    const sql = getSql();
    let rows: any[];
    if (courseId && parentFolderId !== undefined) {
      if (parentFolderId === null) {
        rows = await sql`
          SELECT f.*, (SELECT COUNT(*)::int FROM files WHERE folder_id = f.id) AS live_item_count 
          FROM folders f 
          WHERE f.course_id = ${courseId} AND f.parent_folder_id IS NULL 
          ORDER BY f.name ASC
        `;
      } else {
        rows = await sql`
          SELECT f.*, (SELECT COUNT(*)::int FROM files WHERE folder_id = f.id) AS live_item_count 
          FROM folders f 
          WHERE f.course_id = ${courseId} AND f.parent_folder_id = ${parentFolderId} 
          ORDER BY f.name ASC
        `;
      }
    } else if (courseId) {
      rows = await sql`
        SELECT f.*, (SELECT COUNT(*)::int FROM files WHERE folder_id = f.id) AS live_item_count 
        FROM folders f 
        WHERE f.course_id = ${courseId} 
        ORDER BY f.name ASC
      `;
    } else {
      rows = await sql`
        SELECT f.*, (SELECT COUNT(*)::int FROM files WHERE folder_id = f.id) AS live_item_count 
        FROM folders f 
        ORDER BY f.name ASC
      `;
    }
    return rows.map((row) => ({
      ...mapFolder(row),
      itemCount: Number(row.live_item_count ?? row.item_count ?? 0),
    }));
  },

  async getFolderById(id: string): Promise<Folder | undefined> {
    await ensurePostgresTables();
    const sql = getSql();
    const rows = await sql`
      SELECT f.*, (SELECT COUNT(*)::int FROM files WHERE folder_id = f.id) AS live_item_count 
      FROM folders f 
      WHERE f.id = ${id} 
      LIMIT 1
    `;
    if (rows.length === 0) return undefined;
    return {
      ...mapFolder(rows[0]),
      itemCount: Number(rows[0].live_item_count ?? rows[0].item_count ?? 0),
    };
  },

  async addFolder(folder: Folder): Promise<Folder> {
    await ensurePostgresTables();
    const sql = getSql();
    await sql`
      INSERT INTO folders (
        id, name, course_id, parent_folder_id, created_by, color, item_count, created_at, updated_at
      ) VALUES (
        ${folder.id},
        ${folder.name},
        ${folder.courseId},
        ${folder.parentFolderId || null},
        ${folder.createdBy},
        ${folder.color || '#FF6B00'},
        ${folder.itemCount || 0},
        ${folder.createdAt || new Date().toISOString()},
        ${folder.updatedAt || new Date().toISOString()}
      )
    `;
    return folder;
  },

  async deleteFolder(folderId: string): Promise<boolean> {
    await ensurePostgresTables();
    const sql = getSql();
    const folder = await this.getFolderById(folderId);
    await sql`DELETE FROM files WHERE folder_id = ${folderId}`;
    const res = await sql`DELETE FROM folders WHERE id = ${folderId} RETURNING id`;
    if (res.length > 0 && folder) {
      await sql`
        UPDATE courses 
        SET files_count = (SELECT COUNT(*) FROM files WHERE course_id = ${folder.courseId})
        WHERE id = ${folder.courseId}
      `;
      return true;
    }
    return res.length > 0;
  },

  // Files
  async getFiles(filter?: {
    courseId?: string;
    folderId?: string | null;
    search?: string;
    tag?: string;
  }): Promise<FileItem[]> {
    await ensurePostgresTables();
    const sql = getSql();
    let rows: any[];

    if (filter?.courseId && filter.folderId !== undefined) {
      if (filter.folderId === null) {
        rows = await sql`SELECT * FROM files WHERE course_id = ${filter.courseId} AND folder_id IS NULL ORDER BY created_at DESC`;
      } else {
        rows = await sql`SELECT * FROM files WHERE course_id = ${filter.courseId} AND folder_id = ${filter.folderId} ORDER BY created_at DESC`;
      }
    } else if (filter?.courseId) {
      rows = await sql`SELECT * FROM files WHERE course_id = ${filter.courseId} ORDER BY created_at DESC`;
    } else {
      rows = await sql`SELECT * FROM files ORDER BY created_at DESC`;
    }

    let files = rows.map(mapFile);
    if (filter?.search) {
      const q = filter.search.toLowerCase();
      files = files.filter((f) => f.name.toLowerCase().includes(q) || f.originalName.toLowerCase().includes(q));
    }
    if (filter?.tag) {
      files = files.filter((f) => f.tags.includes(filter.tag!));
    }
    return files;
  },

  async getFileById(id: string): Promise<FileItem | undefined> {
    await ensurePostgresTables();
    const sql = getSql();
    const rows = await sql`SELECT * FROM files WHERE id = ${id} LIMIT 1`;
    return rows.length > 0 ? mapFile(rows[0]) : undefined;
  },

  async addFile(file: FileItem): Promise<FileItem> {
    await ensurePostgresTables();
    const sql = getSql();
    const tagsJson = JSON.stringify(file.tags || []);
    await sql`
      INSERT INTO files (
        id, name, original_name, extension, mime_type, size_bytes, course_id, folder_id,
        uploaded_by, uploader_name, storage_provider, storage_key, external_url,
        is_restricted, download_count, tags, created_at, updated_at
      ) VALUES (
        ${file.id},
        ${file.name},
        ${file.originalName},
        ${file.extension},
        ${file.mimeType},
        ${file.sizeBytes},
        ${file.courseId},
        ${file.folderId || null},
        ${file.uploadedBy},
        ${file.uploaderName},
        ${file.storageProvider},
        ${file.storageKey},
        ${file.externalUrl || null},
        ${file.isRestricted},
        ${file.downloadCount || 0},
        ${tagsJson},
        ${file.createdAt || new Date().toISOString()},
        ${file.updatedAt || new Date().toISOString()}
      )
    `;

    // Increment course file count
    await sql`
      UPDATE courses 
      SET files_count = (SELECT COUNT(*) FROM files WHERE course_id = ${file.courseId})
      WHERE id = ${file.courseId}
    `;

    // Increment folder item count if in folder
    if (file.folderId) {
      await sql`
        UPDATE folders 
        SET item_count = (SELECT COUNT(*) FROM files WHERE folder_id = ${file.folderId})
        WHERE id = ${file.folderId}
      `;
    }

    return file;
  },

  async updateFile(fileId: string, updates: Partial<FileItem>): Promise<FileItem | undefined> {
    await ensurePostgresTables();
    const existing = await this.getFileById(fileId);
    if (!existing) return undefined;

    const merged = { ...existing, ...updates, updatedAt: new Date().toISOString() };
    const sql = getSql();
    const tagsJson = JSON.stringify(merged.tags || []);
    await sql`
      UPDATE files SET
        name = ${merged.name},
        folder_id = ${merged.folderId || null},
        is_restricted = ${merged.isRestricted},
        tags = ${tagsJson},
        updated_at = ${merged.updatedAt}
      WHERE id = ${fileId}
    `;

    // Recalculate folder item counts if folder changed
    if (existing.folderId !== merged.folderId) {
      if (existing.folderId) {
        await sql`
          UPDATE folders 
          SET item_count = (SELECT COUNT(*) FROM files WHERE folder_id = ${existing.folderId})
          WHERE id = ${existing.folderId}
        `;
      }
      if (merged.folderId) {
        await sql`
          UPDATE folders 
          SET item_count = (SELECT COUNT(*) FROM files WHERE folder_id = ${merged.folderId})
          WHERE id = ${merged.folderId}
        `;
      }
    }

    return merged;
  },

  async deleteFile(fileId: string): Promise<boolean> {
    await ensurePostgresTables();
    const sql = getSql();
    const file = await this.getFileById(fileId);
    const res = await sql`DELETE FROM files WHERE id = ${fileId} RETURNING id`;
    if (res.length > 0 && file) {
      await sql`
        UPDATE courses 
        SET files_count = (SELECT COUNT(*) FROM files WHERE course_id = ${file.courseId})
        WHERE id = ${file.courseId}
      `;
      if (file.folderId) {
        await sql`
          UPDATE folders 
          SET item_count = (SELECT COUNT(*) FROM files WHERE folder_id = ${file.folderId})
          WHERE id = ${file.folderId}
        `;
      }
      return true;
    }
    return false;
  },

  async incrementDownload(fileId: string): Promise<void> {
    await ensurePostgresTables();
    const sql = getSql();
    await sql`UPDATE files SET download_count = download_count + 1 WHERE id = ${fileId}`;
  },

  // Audit Logs
  async getAuditLogs(limit: number = 50): Promise<AuditLog[]> {
    await ensurePostgresTables();
    const sql = getSql();
    const rows = await sql`SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT ${limit}`;
    return rows.map(mapAuditLog);
  },

  async addAuditLog(log: Omit<AuditLog, 'id' | 'timestamp'>): Promise<AuditLog> {
    await ensurePostgresTables();
    const sql = getSql();
    const id = `audit_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const now = new Date().toISOString();
    await sql`
      INSERT INTO audit_logs (id, timestamp, user_id, user_name, action, resource_type, resource_id, details)
      VALUES (
        ${id},
        ${now},
        ${log.userId || null},
        ${log.userName || null},
        ${log.action},
        ${log.resourceType},
        ${log.resourceId || null},
        ${log.details || null}
      )
    `;
    return { id, timestamp: now, ...log };
  },

  // Google Drive Settings
  async getGoogleDriveSettings(): Promise<any> {
    await ensurePostgresTables();
    const sql = getSql();
    const rows = await sql`SELECT * FROM google_drive_settings WHERE id = 'default' LIMIT 1`;
    if (rows.length === 0) return { connected: false };
    const r = rows[0];
    return {
      connected: !!r.connected,
      accountEmail: r.account_email || undefined,
      accessToken: r.access_token || undefined,
      refreshToken: r.refresh_token || undefined,
      expiryDate: r.expiry_date ? Number(r.expiry_date) : undefined,
      rootFolderId: r.root_folder_id || undefined,
    };
  },

  async updateGoogleDriveSettings(updates: any): Promise<any> {
    await ensurePostgresTables();
    const current = await this.getGoogleDriveSettings();
    const merged = { ...current, ...updates };
    const sql = getSql();
    await sql`
      INSERT INTO google_drive_settings (
        id, connected, account_email, access_token, refresh_token, expiry_date, root_folder_id
      ) VALUES (
        'default',
        ${merged.connected || false},
        ${merged.accountEmail || null},
        ${merged.accessToken || null},
        ${merged.refreshToken || null},
        ${merged.expiryDate || null},
        ${merged.rootFolderId || null}
      )
      ON CONFLICT (id) DO UPDATE SET
        connected = EXCLUDED.connected,
        account_email = EXCLUDED.account_email,
        access_token = EXCLUDED.access_token,
        refresh_token = EXCLUDED.refresh_token,
        expiry_date = EXCLUDED.expiry_date,
        root_folder_id = EXCLUDED.root_folder_id
    `;
    return merged;
  },

  // File Blobs (Direct Persistent Storage in Postgres)
  async saveFileBlob(fileId: string, dataBase64: string, mimeType?: string): Promise<void> {
    await ensurePostgresTables();
    const sql = getSql();
    await sql`
      INSERT INTO file_blobs (file_id, data_base64, mime_type, created_at)
      VALUES (${fileId}, ${dataBase64}, ${mimeType || null}, NOW())
      ON CONFLICT (file_id) DO UPDATE SET
        data_base64 = EXCLUDED.data_base64,
        mime_type = EXCLUDED.mime_type
    `;
  },

  async getFileBlob(fileId: string): Promise<{ dataBase64: string; mimeType?: string } | null> {
    await ensurePostgresTables();
    const sql = getSql();
    const rows = await sql`SELECT data_base64, mime_type FROM file_blobs WHERE file_id = ${fileId} LIMIT 1`;
    if (rows.length === 0) return null;
    return {
      dataBase64: rows[0].data_base64,
      mimeType: rows[0].mime_type || undefined,
    };
  },

  // File Chunks (Resilient Chunked Uploads for Files of Any Size)
  async saveFileChunk(uploadId: string, chunkIndex: number, totalChunks: number, dataBase64: string): Promise<void> {
    await ensurePostgresTables();
    const sql = getSql();
    await sql`
      INSERT INTO file_chunks (upload_id, chunk_index, total_chunks, data_base64, created_at)
      VALUES (${uploadId}, ${chunkIndex}, ${totalChunks}, ${dataBase64}, NOW())
      ON CONFLICT (upload_id, chunk_index) DO UPDATE SET
        data_base64 = EXCLUDED.data_base64,
        created_at = NOW()
    `;
  },

  async getFileChunks(uploadId: string): Promise<Array<{ chunkIndex: number; dataBase64: string }>> {
    await ensurePostgresTables();
    const sql = getSql();
    const rows = await sql`
      SELECT chunk_index, data_base64 FROM file_chunks
      WHERE upload_id = ${uploadId}
      ORDER BY chunk_index ASC
    `;
    return rows.map((r: any) => ({
      chunkIndex: Number(r.chunk_index),
      dataBase64: r.data_base64,
    }));
  },

  async deleteFileChunks(uploadId: string): Promise<void> {
    await ensurePostgresTables();
    const sql = getSql();
    await sql`DELETE FROM file_chunks WHERE upload_id = ${uploadId}`;
  },

  // System Stats
  async getSystemStats(): Promise<SystemStats> {
    await ensurePostgresTables();
    const sql = getSql();
    const [coursesRes, usersRes, foldersRes, filesRes, settings] = await Promise.all([
      sql`SELECT COUNT(*) as count FROM courses`,
      sql`SELECT COUNT(*) as count FROM users`,
      sql`SELECT COUNT(*) as count FROM folders`,
      sql`SELECT COUNT(*) as count, COALESCE(SUM(size_bytes), 0) as total_size FROM files`,
      this.getGoogleDriveSettings(),
    ]);

    return {
      totalCourses: Number(coursesRes[0]?.count || 0),
      totalUsers: Number(usersRes[0]?.count || 0),
      totalFolders: Number(foldersRes[0]?.count || 0),
      totalFiles: Number(filesRes[0]?.count || 0),
      usedStorageBytes: Number(filesRes[0]?.total_size || 0),
      quotaStorageBytes: 10 * 1024 * 1024 * 1024,
      googleDriveConnected: !!settings.connected,
      googleDriveAccountEmail: settings.accountEmail,
    };
  },
};
