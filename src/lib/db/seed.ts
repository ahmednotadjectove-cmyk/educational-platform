import { User, Course, Folder, FileItem, CourseEnrollment } from '../types';
import { hashPassword } from '../auth/password';

const { hash, salt } = hashPassword('admin123');

export const INITIAL_ADMIN: User = {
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

export const INITIAL_USERS: User[] = [INITIAL_ADMIN];
export const INITIAL_COURSES: Course[] = [];
export const INITIAL_FOLDERS: Folder[] = [];
export const INITIAL_FILES: FileItem[] = [];
export const INITIAL_ENROLLMENTS: CourseEnrollment[] = [];
