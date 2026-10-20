import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser, sanitizeUser } from '@/lib/auth/session';
import { hashPassword } from '@/lib/auth/password';
import { logEvent } from '@/lib/security/logger';

export async function GET(req: NextRequest) {
  const currentUser = await getSessionUser(req);
  if (!currentUser || currentUser.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized: Admin privileges required.' }, { status: 403 });
  }

  const allUsers = await db.getUsers();
  const users = await Promise.all(
    allUsers.map(async (u) => {
      const enrollments = await db.getUserEnrollments(u.id);
      return {
        ...sanitizeUser(u),
        enrolledCourseIds: enrollments.map((e) => e.courseId),
      };
    })
  );
  return NextResponse.json({ users });
}

export async function POST(req: NextRequest) {
  const currentUser = await getSessionUser(req);
  if (!currentUser || currentUser.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized: Only Admin can create users.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { name, username, email, password, role = 'student', department, courseIds } = body;

    if (!name || !username || !password) {
      return NextResponse.json({ error: 'Full name, username, and password are required.' }, { status: 400 });
    }

    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email ? email.trim().toLowerCase() : `${cleanUsername}@platform.local`;

    // Check if username or email already exists
    const existing = (await db.getUserByEmailOrUsername(cleanUsername)) || (await db.getUserByEmailOrUsername(cleanEmail));
    if (existing) {
      return NextResponse.json({ error: 'A user with this username or email already exists.' }, { status: 409 });
    }

    const { hash, salt } = hashPassword(password);
    const userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

    const newUser = await db.addUser({
      id: userId,
      name: name.trim(),
      username: cleanUsername,
      email: cleanEmail,
      passwordHash: hash,
      passwordSalt: salt,
      role: role as any,
      department: department?.trim() || undefined,
      createdAt: new Date().toISOString(),
    });

    // Optionally enroll in selected courses
    if (Array.isArray(courseIds) && courseIds.length > 0) {
      for (const cId of courseIds) {
        await db.enrollUser(newUser.id, cId, newUser.role);
      }
    }

    logEvent('INFO', 'CREATE_USER', {
      userId: currentUser.id,
      details: { createdUserId: newUser.id, username: newUser.username, role: newUser.role },
    });

    await db.addAuditLog({
      userId: currentUser.id,
      userName: currentUser.name,
      action: 'CREATE_USER',
      resourceType: 'USER',
      resourceId: newUser.id,
      details: `Created user ${newUser.name} (@${newUser.username}) with role ${newUser.role}`,
    });

    return NextResponse.json({ success: true, user: sanitizeUser(newUser) }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to create user' }, { status: 500 });
  }
}
