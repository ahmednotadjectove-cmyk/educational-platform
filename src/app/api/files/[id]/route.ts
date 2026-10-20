import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth/session';
import { canUserManageCourse, canUserAccessFile } from '@/lib/auth/rbac';
import { storage } from '@/lib/storage';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const file = await db.getFileById(params.id);
  if (!file) {
    return NextResponse.json({ error: 'File not found.' }, { status: 404 });
  }

  const user = await getSessionUser(req);
  const accessCheck = await canUserAccessFile(user, file);

  return NextResponse.json({
    file: {
      ...file,
      hasAccess: accessCheck.allowed,
      accessRestrictionReason: accessCheck.reason,
    },
  });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const file = await db.getFileById(params.id);
  if (!file) {
    return NextResponse.json({ error: 'File not found.' }, { status: 404 });
  }

  const user = await getSessionUser(req);
  if (!(await canUserManageCourse(user, file.courseId))) {
    return NextResponse.json({ error: 'Unauthorized to modify this file.' }, { status: 403 });
  }

  const body = await req.json();
  const updates: Partial<typeof file> = {};

  if (typeof body.isRestricted === 'boolean') {
    updates.isRestricted = body.isRestricted;
  }
  if (Array.isArray(body.tags)) {
    updates.tags = body.tags;
  }
  if (typeof body.name === 'string' && body.name.trim()) {
    updates.name = body.name.trim();
  }
  if (body.folderId !== undefined) {
    updates.folderId = body.folderId === 'null' || !body.folderId ? null : body.folderId;
  }

  const updatedFile = await db.updateFile(params.id, updates);

  await db.addAuditLog({
    userId: user!.id,
    userName: user!.name,
    action: 'UPLOAD', // Update event
    resourceType: 'FILE',
    resourceId: params.id,
    details: `Updated file settings for ${file.name}: ${JSON.stringify(updates)}`,
  });

  return NextResponse.json({ success: true, file: updatedFile });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const file = await db.getFileById(params.id);
  if (!file) {
    return NextResponse.json({ error: 'File not found.' }, { status: 404 });
  }

  const user = await getSessionUser(req);
  if (!(await canUserManageCourse(user, file.courseId))) {
    return NextResponse.json({ error: 'Unauthorized to delete this file.' }, { status: 403 });
  }

  // Delete from storage provider
  try {
    const provider = storage.getProvider(file.storageProvider);
    await provider.delete(file.storageKey);
  } catch (err) {
    console.warn('Storage cleanup warning during delete:', err);
  }

  await db.deleteFile(params.id);

  await db.addAuditLog({
    userId: user!.id,
    userName: user!.name,
    action: 'DELETE',
    resourceType: 'FILE',
    resourceId: params.id,
    details: `Deleted file ${file.name} from course ${file.courseId}`,
  });

  return NextResponse.json({ success: true });
}
