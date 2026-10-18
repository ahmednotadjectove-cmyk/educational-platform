import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth/session';
import { canUserManageCourse } from '@/lib/auth/rbac';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const courseId = searchParams.get('courseId') || undefined;
  const parentFolderId = searchParams.get('parentFolderId');

  const folders = await db.getFolders(courseId, parentFolderId === 'null' ? null : parentFolderId || undefined);
  return NextResponse.json({ folders });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser(req);
  const body = await req.json();
  const { name, courseId, parentFolderId, color } = body;

  if (!name || !courseId) {
    return NextResponse.json({ error: 'Name and courseId are required.' }, { status: 400 });
  }

  if (!(await canUserManageCourse(user, courseId))) {
    return NextResponse.json(
      { error: 'Unauthorized: You do not have permission to create folders in this course.' },
      { status: 403 }
    );
  }

  const folderId = `folder_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

  const folder = await db.addFolder({
    id: folderId,
    name: name.trim(),
    courseId,
    parentFolderId: parentFolderId || null,
    createdBy: user!.id,
    color: color || '#FF6B00',
    itemCount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  await db.addAuditLog({
    userId: user!.id,
    userName: user!.name,
    action: 'CREATE_FOLDER',
    resourceType: 'FOLDER',
    resourceId: folder.id,
    details: `Created folder "${folder.name}" in course ${courseId}`,
  });

  return NextResponse.json({ success: true, folder }, { status: 201 });
}
