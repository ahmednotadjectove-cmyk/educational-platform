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
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    // Rate limit upload attempts
    const rateLimit = checkRateLimit(`upload_${user.id}`, 30, 60000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: `Too many upload requests. Try again in ${rateLimit.resetInSeconds} seconds.` },
        { status: 429 }
      );
    }

    let fileBuffer: Buffer;
    let fileName: string;
    let fileType: string;
    let fileSize: number;
    let courseId: string;
    let folderId: string | null = null;
    let isRestricted = false;
    let storageTarget: 'local' | 'google-drive' = 'local';
    let tags: string[] = [];

    const contentType = req.headers.get('content-type') || '';

    if (contentType.includes('application/json')) {
      const json = await req.json();
      fileName = json.fileName;
      fileType = json.fileType || 'application/octet-stream';
      fileSize = json.fileSize || 0;
      courseId = json.courseId;
      folderId = json.folderId || null;
      isRestricted = !!json.isRestricted;
      storageTarget = json.storageTarget || 'local';
      tags = Array.isArray(json.tags)
        ? json.tags
        : typeof json.tags === 'string'
        ? json.tags.split(',').map((t: string) => t.trim()).filter(Boolean)
        : [];

      // Direct registration for files streamed directly to Google Drive
      if (json.driveFileId) {
        if (!fileName || !courseId) {
          return NextResponse.json({ error: 'File and Course ID are required.' }, { status: 400 });
        }
        if (!(await canUserManageCourse(user, courseId))) {
          return NextResponse.json(
            { error: 'Unauthorized: You do not have permission to upload materials to this course.' },
            { status: 403 }
          );
        }
        // Verify file integrity on Google Drive before database registration
        const driveProvider = storage.getDrive();
        const verifyResult = await driveProvider.verifyDriveFile(json.driveFileId, fileSize ? Number(fileSize) : undefined);

        if (!verifyResult.valid) {
          // Clean up incomplete / corrupted file from Google Drive
          try {
            await driveProvider.delete(json.driveFileId);
          } catch (delErr) {
            console.warn('[Files API] Incomplete file cleanup error:', delErr);
          }

          logEvent('WARN', 'FILE_INTEGRITY_FAILURE', {
            userId: user.id,
            details: { driveFileId: json.driveFileId, error: verifyResult.error },
          });

          return NextResponse.json(
            {
              error: verifyResult.error || 'Upload verification failed: Google Drive file is incomplete or corrupted.',
              code: 'FILE_INTEGRITY_MISMATCH',
              actualSize: verifyResult.actualSize,
              expectedSize: fileSize,
            },
            { status: 400 }
          );
        }

        const verifiedSizeBytes = verifyResult.actualSize || Number(fileSize) || 0;
        const { safeName, extension } = sanitizeFilename(fileName);
        const fileId = `file_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
        const newFile = await db.addFile({
          id: fileId,
          name: safeName,
          originalName: fileName,
          extension: extension || 'bin',
          mimeType: verifyResult.mimeType || fileType,
          sizeBytes: verifiedSizeBytes,
          courseId,
          folderId: folderId || null,
          uploadedBy: user.id,
          uploaderName: user.name,
          storageProvider: 'google-drive',
          storageKey: json.driveFileId,
          externalUrl: `https://drive.google.com/file/d/${json.driveFileId}/view`,
          isRestricted,
          downloadCount: 0,
          tags,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });

        await db.addAuditLog({
          userId: user.id,
          userName: user.name,
          action: 'UPLOAD',
          resourceType: 'FILE',
          resourceId: newFile.id,
          details: `Uploaded ${newFile.name} (${(newFile.sizeBytes / (1024 * 1024)).toFixed(1)} MB) to course ${courseId} via Google Drive direct session`,
        });

        logEvent('INFO', 'FILE_UPLOAD_SUCCESS', {
          userId: user.id,
          details: { fileId: newFile.id, name: newFile.name, provider: 'google-drive' },
        });

        return NextResponse.json({ success: true, file: newFile }, { status: 201 });
      }

      fileBuffer = Buffer.from(json.fileData || '', 'base64');
    } else {
      const formData = await req.formData();
      const file = formData.get('file') as File | null;
      if (!file) {
        return NextResponse.json({ error: 'File is required' }, { status: 400 });
      }
      fileName = file.name;
      fileType = file.type || 'application/octet-stream';
      fileSize = file.size;
      courseId = formData.get('courseId') as string;
      folderId = (formData.get('folderId') as string | null) || null;
      isRestricted = formData.get('isRestricted') === 'true';
      storageTarget = (formData.get('storageTarget') as 'local' | 'google-drive') || 'local';
      const tagsRaw = formData.get('tags') as string | null;
      tags = tagsRaw ? tagsRaw.split(',').map((t) => t.trim()).filter(Boolean) : [];
      fileBuffer = Buffer.from(await file.arrayBuffer());
    }

    if (!fileName || !courseId) {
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
    const validation = validateFileUpload(fileName, fileType, fileSize);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    // 2. Safe Filename Sanitization (preserving Arabic/Unicode and inferred extension)
    const { safeName, extension } = sanitizeFilename(fileName, validation.detectedExtension);

    // 3. Storage Provider Upload
    const provider = storage.getProvider(storageTarget);
    const uploadMetadata: Record<string, string> = { courseId };
    if (folderId) uploadMetadata.parentFolderId = folderId;

    const uploadResult = await provider.upload(fileBuffer, safeName, validation.sanitizedMimeType!, uploadMetadata);

    // 4. Record to Database
    const fileId = `file_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const newFile = await db.addFile({
      id: fileId,
      name: safeName,
      originalName: fileName,
      extension,
      mimeType: validation.sanitizedMimeType!,
      sizeBytes: fileSize,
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
