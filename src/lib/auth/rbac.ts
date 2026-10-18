import { User, Course, FileItem } from '../types';
import { db } from '../db';

export type PermissionAction =
  | 'VIEW_COURSE'
  | 'CREATE_COURSE'
  | 'EDIT_COURSE'
  | 'DELETE_COURSE'
  | 'CREATE_FOLDER'
  | 'DELETE_FOLDER'
  | 'UPLOAD_FILE'
  | 'DOWNLOAD_FILE'
  | 'PREVIEW_FILE'
  | 'DELETE_FILE'
  | 'MANAGE_USERS'
  | 'SYNC_GOOGLE_DRIVE';

/**
 * Validates whether a user can perform an administrative or course operation
 */
export async function canUserManageCourse(user: User | null | undefined, courseId: string): Promise<boolean> {
  if (!user) return false;
  if (user.role === 'admin') return true;

  const course = await db.getCourseById(courseId);
  if (!course) return false;

  // Instructors can manage courses they lead
  if (user.role === 'instructor' && course.instructorId === user.id) {
    return true;
  }

  return false;
}

/**
 * Validates file access with granular rules:
 * - Admin: Full access to all files
 * - Instructor: Full access if instructor of course, or to non-restricted files
 * - Student:
 *    - Unrestricted file: Allowed if published course
 *    - Restricted file: ONLY if actively enrolled in that specific course
 * - Anonymous/Public: ONLY non-restricted files in published courses
 */
export async function canUserAccessFile(
  user: User | null | undefined,
  file: FileItem
): Promise<{ allowed: boolean; reason?: string }> {
  const course = await db.getCourseById(file.courseId);
  if (!course || !course.isPublished) {
    if (!user || (user.role !== 'admin' && course?.instructorId !== user?.id)) {
      return { allowed: false, reason: 'Course is not published or does not exist.' };
    }
  }

  // Admins always have access
  if (user?.role === 'admin') {
    return { allowed: true };
  }

  // Course instructor has full access
  if (user?.role === 'instructor' && course?.instructorId === user.id) {
    return { allowed: true };
  }

  // If file is not restricted, any authenticated or public user can access published course material
  if (!file.isRestricted) {
    return { allowed: true };
  }

  // File is restricted: requires student enrollment or higher
  if (!user) {
    return { allowed: false, reason: 'Authentication required to access restricted course materials.' };
  }

  const isEnrolled = await db.isUserEnrolledInCourse(user.id, file.courseId);
  if (isEnrolled) {
    return { allowed: true };
  }

  return {
    allowed: false,
    reason: 'Access Restricted: You must be actively enrolled in this course to access this material.',
  };
}

/**
 * Validates if user can upload files or create folders in a course
 */
export async function canUserUpload(user: User | null | undefined, courseId: string): Promise<boolean> {
  return canUserManageCourse(user, courseId);
}

/**
 * Validates system administration permissions (users, storage settings, audit logs)
 */
export function canUserAdministerSystem(user: User | null | undefined): boolean {
  return user?.role === 'admin';
}
