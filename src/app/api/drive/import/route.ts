import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth/session';
import { canUserManageCourse } from '@/lib/auth/rbac';
import { sanitizeFilename } from '@/lib/security/filenameSanitizer';

export async function POST(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (user.role === 'student') {
    return NextResponse.json({ error: 'Unauthorized: Students cannot import course materials.' }, { status: 403 });
  }

  try {
    const { driveFileId, fileName, mimeType, sizeBytes, courseId, folderId, isRestricted, tags } =
      await req.json();

    if (!driveFileId || !courseId || !fileName) {
      return NextResponse.json({ error: 'Missing required parameters.' }, { status: 400 });
    }

    if (!(await canUserManageCourse(user, courseId))) {
      return NextResponse.json({ error: 'Unauthorized to add materials to this course.' }, { status: 403 });
    }

    const { safeName, extension } = sanitizeFilename(fileName);

    const fileId = `file_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const newFile = await db.addFile({
      id: fileId,
      name: safeName,
      originalName: fileName,
      extension: extension || 'pdf',
      mimeType: mimeType || 'application/pdf',
      sizeBytes: sizeBytes || 1024 * 1024,
      courseId,
      folderId: folderId || null,
      uploadedBy: user.id,
      uploaderName: user.name,
      storageProvider: 'google-drive',
      storageKey: driveFileId,
      externalUrl: `https://drive.google.com/file/d/${driveFileId}/view`,
      isRestricted: !!isRestricted,
      downloadCount: 0,
      tags: Array.isArray(tags) ? tags : ['Google Drive'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    await db.addAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'DRIVE_SYNC',
      resourceType: 'FILE',
      resourceId: newFile.id,
      details: `Imported Google Drive resource "${newFile.name}" into course ${courseId}`,
    });

    return NextResponse.json({ success: true, file: newFile }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: 'Failed to import Drive file: ' + err.message }, { status: 500 });
  }
}
