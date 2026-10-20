import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser, sanitizeUser } from '@/lib/auth/session';
import { hashPassword } from '@/lib/auth/password';

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const currentUser = await getSessionUser(req);
  if (!currentUser || currentUser.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized: Admin privileges required.' }, { status: 403 });
  }

  if (params.id === currentUser.id) {
    return NextResponse.json({ error: 'You cannot delete your own admin account.' }, { status: 400 });
  }

  const userToDelete = await db.getUserById(params.id);
  if (!userToDelete) {
    return NextResponse.json({ error: 'User not found.' }, { status: 404 });
  }

  await db.deleteUser(params.id);

  await db.addAuditLog({
    userId: currentUser.id,
    userName: currentUser.name,
    action: 'DELETE_USER',
    resourceType: 'USER',
    resourceId: params.id,
    details: `Deleted user ${userToDelete.name} (@${userToDelete.username || userToDelete.email}) - Access permanently revoked`,
  });

  return NextResponse.json({
    success: true,
    message: `User ${userToDelete.name} deleted and access permanently revoked.`,
  });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const currentUser = await getSessionUser(req);
  if (!currentUser || currentUser.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized: Admin privileges required.' }, { status: 403 });
  }

  const userToUpdate = await db.getUserById(params.id);
  if (!userToUpdate) {
    return NextResponse.json({ error: 'User not found.' }, { status: 404 });
  }

  try {
    const body = await req.json();
    const updates: Partial<typeof userToUpdate> = {};

    if (body.password) {
      const { hash, salt } = hashPassword(body.password);
      updates.passwordHash = hash;
      updates.passwordSalt = salt;
    }
    if (body.role && ['admin', 'instructor', 'student'].includes(body.role)) {
      updates.role = body.role;
    }
    if (body.name) {
      updates.name = body.name.trim();
    }

    const updated = await db.updateUser(params.id, updates);

    // Update course enrollments if provided
    if (Array.isArray(body.courseIds)) {
      const allCourses = await db.getCourses();
      for (const course of allCourses) {
        if (body.courseIds.includes(course.id)) {
          await db.enrollUser(params.id, course.id, (updates.role || userToUpdate.role) as any);
        } else {
          await db.unenrollUser(params.id, course.id);
        }
      }
    }

    return NextResponse.json({ success: true, user: updated ? sanitizeUser(updated) : null });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Update failed' }, { status: 500 });
  }
}
