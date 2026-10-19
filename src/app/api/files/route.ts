import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth/session';
import { canUserManageCourse, canUserAccessFile } from '@/lib/auth/rbac';
import { validateFileUpload } from '@/lib/security/fileValidation';
import { sanitizeFilename } from '@/lib/security/filenameSanitizer';
import { storage } from '@/lib/storage';
import { checkRateLimit } from '@/lib/security/rateLimiter';
import { logEvent } from '@/lib/security/logger';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const courseId = searchParams.get('courseId') || undefined;
  const folderId = searchParams.get('folderId');
  const search = searchParams.get('search') || undefined;
  const tag = searchParams.get('tag') || undefined;

  const user = await getSessionUser(req);
  const files = await db.getFiles({
    courseId,
    folderId: folderId === 'null' ? null : folderId || undefined,
    search,
    tag,
  });

  // Evaluate access permissions for the current user
  const enrichedFiles = await Promise.all(
    files.map(async (file) => {
      const accessCheck = await canUserAccessFile(user, file);
      return {
        ...file,
        hasAccess: accessCheck.allowed,
        accessRestrictionReason: accessCheck.reason,
      };
    })
  );

  return NextResponse.json({ files: enrichedFiles });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  // Rate limit upload attempts
  const rateLimit = checkRateLimit(`upload_${user.id}`, 20, 60000);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: `Too many upload requests. Try again in ${rateLimit.resetInSeconds} seconds.` },
      { status: 429 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const courseId = formData.get('courseId') as string | null;
    const folderId = (formData.get('folderId') as string | null) || null;
    const isRestricted = formData.get('isRestricted') === 'true';
    const storageTarget = (formData.get('storageTarget') as 'local' | 'google-drive') || 'local';
    const tagsRaw = formData.get('tags') as string | null;
    const tags = tagsRaw ? tagsRaw.split(',').map((t) => t.trim()).filter(Boolean) : [];

    if (!file || !courseId) {
      return NextResponse.json({ error: 'File and Course ID are required.' }, { status: 400 });
    }

    // Role-based upload check
    if (!(await canUserManageCourse(user, courseId))) {
      return NextResponse.json(
        { error: 'Unauthorized: You do not have permission to upload materials to this course.' },
        { status: 403 }
      );
    }

    // 1. Validation
    const validation = validateFileUpload(file.name, file.type, file.size);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    // 2. Safe Filename Sanitization (preserving Arabic/Unicode and inferred extension)
    const { safeName, extension } = sanitizeFilename(file.name, validation.detectedExtension);

    // 3. Storage Provider Upload
    const buffer = Buffer.from(await file.arrayBuffer());
    const provider = storage.getProvider(storageTarget);
    const uploadMetadata: Record<string, string> = { courseId };
    if (folderId) uploadMetadata.parentFolderId = folderId;

    const uploadResult = await provider.upload(buffer, safeName, validation.sanitizedMimeType!, uploadMetadata);

    // 4. Record to Database
    const fileId = `file_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const newFile = await db.addFile({
      id: fileId,
      name: safeName,
      originalName: file.name,
      extension,
      mimeType: validation.sanitizedMimeType!,
      sizeBytes: file.size,
      courseId,
      folderId: folderId || null,
      uploadedBy: user.id,
      uploaderName: user.name,
      storageProvider: uploadResult.storageProvider,
      storageKey: uploadResult.storageKey,
      externalUrl: uploadResult.externalUrl,
      isRestricted,
      downloadCount: 0,
      tags,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // 5. Audit Logging
    await db.addAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'UPLOAD',
      resourceType: 'FILE',
      resourceId: newFile.id,
      details: `Uploaded ${newFile.name} (${(newFile.sizeBytes / 1024).toFixed(1)} KB) to course ${courseId} via ${newFile.storageProvider}`,
    });

    logEvent('INFO', 'FILE_UPLOAD_SUCCESS', {
      userId: user.id,
      details: { fileId: newFile.id, name: newFile.name, provider: newFile.storageProvider },
    });

    return NextResponse.json({ success: true, file: newFile }, { status: 201 });
  } catch (err: any) {
    logEvent('ERROR', 'FILE_UPLOAD_FAILURE', { error: err });
    return NextResponse.json({ error: err.message || 'File upload failed.' }, { status: 500 });
  }
}
