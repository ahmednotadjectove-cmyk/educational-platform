import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth/session';
import { canUserManageCourse } from '@/lib/auth/rbac';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const course = await db.getCourseById(params.id);
  if (!course) {
    return NextResponse.json({ error: 'Course not found' }, { status: 404 });
  }

  const user = await getSessionUser(req);
  const isEnrolled = user ? await db.isUserEnrolledInCourse(user.id, course.id) : false;
  const canManage = await canUserManageCourse(user, course.id);

  return NextResponse.json({
    course: {
      ...course,
      isEnrolled,
      canManage,
    },
  });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getSessionUser(req);
  if (!(await canUserManageCourse(user, params.id))) {
    return NextResponse.json({ error: 'Unauthorized to delete this course.' }, { status: 403 });
  }

  const success = await db.deleteCourse(params.id);
  if (!success) {
    return NextResponse.json({ error: 'Course not found.' }, { status: 404 });
  }

  await db.addAuditLog({
    userId: user!.id,
    userName: user!.name,
    action: 'DELETE',
    resourceType: 'COURSE',
    resourceId: params.id,
    details: `Deleted course ${params.id}`,
  });

  return NextResponse.json({ success: true });
}
