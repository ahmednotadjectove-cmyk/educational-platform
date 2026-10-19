import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth/session';
import { canUserManageCourse } from '@/lib/auth/rbac';
import { validateFileUpload } from '@/lib/security/fileValidation';
import { sanitizeFilename } from '@/lib/security/filenameSanitizer';
import { storage } from '@/lib/storage';
import { logEvent } from '@/lib/security/logger';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const json = await req.json();
    const {
      uploadId,
      chunkIndex,
      totalChunks,
      chunkData,
      fileName,
      fileType,
      courseId,
      folderId,
      isRestricted,
      storageTarget,
      tags,
    } = json;

    if (!uploadId || chunkIndex === undefined || totalChunks === undefined || !chunkData || !fileName || !courseId) {
      return NextResponse.json({ error: 'Missing required chunk parameters.' }, { status: 400 });
    }

    if (!(await canUserManageCourse(user, courseId))) {
      return NextResponse.json(
        { error: 'Unauthorized: You do not have permission to upload materials to this course.' },
        { status: 403 }
      );
    }

    // Save individual chunk
    await db.saveFileChunk(uploadId, Number(chunkIndex), Number(totalChunks), chunkData);

    // Check if all chunks have been received
    const chunks = await db.getFileChunks(uploadId);
    if (chunks.length === Number(totalChunks)) {
      // Reassemble the full file buffer from all sorted chunks
      const fullBuffer = Buffer.concat(chunks.map((c) => Buffer.from(c.dataBase64, 'base64')));

      // Clean up temporary chunks from database
      await db.deleteFileChunks(uploadId);

      // Validate assembled file
      const validation = validateFileUpload(fileName, fileType || 'application/octet-stream', fullBuffer.length);
      if (!validation.valid) {
        return NextResponse.json({ error: validation.error }, { status: 400 });
      }

      // Sanitize filename
      const { safeName, extension } = sanitizeFilename(fileName, validation.detectedExtension);

      // Upload to chosen storage provider
      const provider = storage.getProvider(storageTarget || 'local');
      const uploadMetadata: Record<string, string> = { courseId };
      if (folderId) uploadMetadata.parentFolderId = folderId;

      const uploadResult = await provider.upload(
        fullBuffer,
        safeName,
        validation.sanitizedMimeType!,
        uploadMetadata
      );

      // Record file metadata into database
      const fileId = `file_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
      const parsedTags = Array.isArray(tags)
        ? tags
        : typeof tags === 'string'
        ? tags.split(',').map((t) => t.trim()).filter(Boolean)
        : [];

      const newFile = await db.addFile({
        id: fileId,
        name: safeName,
        originalName: fileName,
        extension,
        mimeType: validation.sanitizedMimeType!,
        sizeBytes: fullBuffer.length,
        courseId,
        folderId: folderId || null,
        uploadedBy: user.id,
        uploaderName: user.name,
        storageProvider: uploadResult.storageProvider,
        storageKey: uploadResult.storageKey,
        externalUrl: uploadResult.externalUrl,
        isRestricted: !!isRestricted,
        downloadCount: 0,
        tags: parsedTags,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      // Audit log
      await db.addAuditLog({
        userId: user.id,
        userName: user.name,
        action: 'UPLOAD',
        resourceType: 'FILE',
        resourceId: newFile.id,
        details: `Uploaded ${newFile.name} (${(newFile.sizeBytes / (1024 * 1024)).toFixed(1)} MB) to course ${courseId} via chunked ${newFile.storageProvider}`,
      });

      logEvent('INFO', 'FILE_CHUNK_UPLOAD_COMPLETED', {
        userId: user.id,
        details: { fileId: newFile.id, name: newFile.name, totalChunks },
      });

      return NextResponse.json({ success: true, completed: true, file: newFile }, { status: 201 });
    }

    return NextResponse.json({
      success: true,
      completed: false,
      chunkIndex: Number(chunkIndex),
      totalChunks: Number(totalChunks),
      receivedChunks: chunks.length,
    });
  } catch (err: any) {
    logEvent('ERROR', 'FILE_CHUNK_UPLOAD_FAILURE', { error: err });
    return NextResponse.json({ error: err.message || 'Chunk upload failed.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const uploadId = searchParams.get('uploadId');
    if (!uploadId) {
      return NextResponse.json({ error: 'uploadId parameter is required' }, { status: 400 });
    }

    await db.deleteFileChunks(uploadId);
    return NextResponse.json({ success: true, aborted: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to abort chunk upload' }, { status: 500 });
  }
}
