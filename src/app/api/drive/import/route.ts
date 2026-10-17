import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth/session';
import { canUserManageCourse } from '@/lib/auth/rbac';
import { sanitizeFilename } from '@/lib/security/filenameSanitizer';

export async function POST(req: NextRequest) {
  const user = getSessionUser(req);
  if (!user || user.role === 'student') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  try {
    const { driveFileId, fileName, mimeType, sizeBytes, courseId, folderId, isRestricted, tags } =
      await req.json();

    if (!driveFileId || !courseId || !fileName) {
      return NextResponse.json({ error: 'Missing required parameters.' }, { status: 400 });
    }

    if (!canUserManageCourse(user, courseId)) {
      return NextResponse.json({ error: 'Unauthorized to add materials to this course.' }, { status: 403 });
    }

    const { safeName, extension } = sanitizeFilename(fileName);

    const fileId = `file_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const newFile = db.addFile({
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
      isDevSample: false,
    });

    db.addAuditLog({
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
