import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth/session';
import { canUserManageCourse } from '@/lib/auth/rbac';

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const folder = db.getFolderById(params.id);
  if (!folder) {
    return NextResponse.json({ error: 'Folder not found.' }, { status: 404 });
  }

  const user = getSessionUser(req);
  if (!canUserManageCourse(user, folder.courseId)) {
    return NextResponse.json({ error: 'Unauthorized to delete this folder.' }, { status: 403 });
  }

  db.deleteFolder(folder.id);

  db.addAuditLog({
    userId: user!.id,
    userName: user!.name,
    action: 'DELETE',
    resourceType: 'FOLDER',
    resourceId: folder.id,
    details: `Deleted folder "${folder.name}" and all sub-contents`,
  });

  return NextResponse.json({ success: true });
}
