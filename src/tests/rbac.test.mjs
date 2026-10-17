import assert from 'assert';

export function testRBAC() {
  console.log('--- Testing Role-Based Access Control (RBAC) ---');

  const adminUser = { id: 'user_admin_01', role: 'admin' };
  const instructor1 = { id: 'user_inst_01', role: 'instructor' };
  const instructor2 = { id: 'user_inst_02', role: 'instructor' };
  const student1 = { id: 'user_stud_01', role: 'student' };
  const student2 = { id: 'user_stud_02', role: 'student' };

  const courseCS301 = { id: 'course_cs301', instructorId: 'user_inst_01', isPublished: true };
  const enrollments = [{ userId: 'user_stud_01', courseId: 'course_cs301' }];

  function canManageCourse(user, course) {
    if (!user) return false;
    if (user.role === 'admin') return true;
    if (user.role === 'instructor' && course.instructorId === user.id) return true;
    return false;
  }

  function canAccessFile(user, course, file) {
    if (!course.isPublished) {
      if (!user || (user.role !== 'admin' && course.instructorId !== user.id)) return false;
    }
    if (user?.role === 'admin') return true;
    if (user?.role === 'instructor' && course.instructorId === user.id) return true;
    if (!file.isRestricted) return true;
    if (!user) return false;
    return enrollments.some((e) => e.userId === user.id && e.courseId === course.id);
  }

  // 1. Course Management checks
  assert.strictEqual(canManageCourse(adminUser, courseCS301), true, 'Admin must manage course');
  assert.strictEqual(canManageCourse(instructor1, courseCS301), true, 'Instructor 1 owns course and must manage');
  assert.strictEqual(canManageCourse(instructor2, courseCS301), false, 'Instructor 2 does not own course');
  assert.strictEqual(canManageCourse(student1, courseCS301), false, 'Student cannot manage course');
  console.log('✓ Course management authorization rules verified.');

  // 2. Unrestricted file access
  const publicFile = { id: 'f_pub', courseId: 'course_cs301', isRestricted: false };
  assert.strictEqual(canAccessFile(null, courseCS301, publicFile), true, 'Public user can access public file');
  assert.strictEqual(canAccessFile(student2, courseCS301, publicFile), true, 'Unenrolled student can access public file');
  console.log('✓ Public file access allowed for all users.');

  // 3. Restricted file access
  const restrictedFile = { id: 'f_res', courseId: 'course_cs301', isRestricted: true };
  assert.strictEqual(canAccessFile(null, courseCS301, restrictedFile), false, 'Anonymous rejected for restricted file');
  assert.strictEqual(canAccessFile(student2, courseCS301, restrictedFile), false, 'Unenrolled student rejected for restricted file');
  assert.strictEqual(canAccessFile(student1, courseCS301, restrictedFile), true, 'Enrolled student allowed for restricted file');
  assert.strictEqual(canAccessFile(adminUser, courseCS301, restrictedFile), true, 'Admin allowed for restricted file');
  assert.strictEqual(canAccessFile(instructor1, courseCS301, restrictedFile), true, 'Course instructor allowed for restricted file');
  console.log('✓ Granular restricted file permissions verified successfully.');
}
