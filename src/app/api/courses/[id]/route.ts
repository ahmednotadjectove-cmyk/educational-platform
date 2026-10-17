import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth/session';
import { canUserManageCourse } from '@/lib/auth/rbac';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const course = db.getCourseById(params.id);
  if (!course) {
    return NextResponse.json({ error: 'Course not found' }, { status: 404 });
  }

  const user = getSessionUser(req);
  const isEnrolled = user ? db.isUserEnrolledInCourse(user.id, course.id) : false;
  const canManage = canUserManageCourse(user, course.id);

  return NextResponse.json({
    course: {
      ...course,
      isEnrolled,
      canManage,
    },
  });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const user = getSessionUser(req);
  if (!canUserManageCourse(user, params.id)) {
    return NextResponse.json({ error: 'Unauthorized to delete this course.' }, { status: 403 });
  }

  const success = db.deleteCourse(params.id);
  if (!success) {
    return NextResponse.json({ error: 'Course not found.' }, { status: 404 });
  }

  db.addAuditLog({
    userId: user!.id,
    userName: user!.name,
    action: 'DELETE',
    resourceType: 'COURSE',
    resourceId: params.id,
    details: `Deleted course ${params.id}`,
  });

  return NextResponse.json({ success: true });
}
