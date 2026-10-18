import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth/session';
import { canUserAccessFile } from '@/lib/auth/rbac';
import { storage } from '@/lib/storage';
import { logEvent } from '@/lib/security/logger';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const fileId = searchParams.get('id');
  const preview = searchParams.get('preview') === 'true';

  if (!fileId) {
    return NextResponse.json({ error: 'File ID is required' }, { status: 400 });
  }

  const file = await db.getFileById(fileId);
  if (!file) {
    return NextResponse.json({ error: 'File not found' }, { status: 404 });
  }

  const user = await getSessionUser(req);
  const access = await canUserAccessFile(user, file);

  if (!access.allowed) {
    logEvent('AUDIT', 'FILE_ACCESS_DENIED', {
      userId: user?.id || 'anonymous',
      details: { fileId: file.id, fileName: file.name, reason: access.reason },
    });

    await db.addAuditLog({
      userId: user?.id || 'anonymous',
      userName: user?.name || 'Anonymous User',
      action: 'PERMISSION_DENIED',
      resourceType: 'FILE',
      resourceId: file.id,
      details: `Denied access to ${file.name}: ${access.reason}`,
    });

    return NextResponse.json(
      {
        error: 'Access Denied',
        reason: access.reason || 'You do not have permission to view or download this material.',
      },
      { status: 403 }
    );
  }

  try {
    const provider = storage.getProvider(file.storageProvider);
    const { stream, contentLength, mimeType } = await provider.getStream(file.storageKey);

    // Increment download counter
    await db.incrementDownload(file.id);

    await db.addAuditLog({
      userId: user?.id || 'anonymous',
      userName: user?.name || 'Anonymous',
      action: preview ? 'UPLOAD' : 'DOWNLOAD',
      resourceType: 'FILE',
      resourceId: file.id,
      details: `${preview ? 'Previewed' : 'Downloaded'} ${file.name}`,
    });

    const dispositionType = preview ? 'inline' : 'attachment';
    const safeEncodedFilename = encodeURIComponent(file.name);

    // Convert node Readable to Web ReadableStream
    const webStream = new ReadableStream({
      start(controller) {
        stream.on('data', (chunk) => controller.enqueue(chunk));
        stream.on('end', () => controller.close());
        stream.on('error', (err) => controller.error(err));
      },
    });

    const headers = new Headers();
    headers.set('Content-Type', mimeType || file.mimeType || 'application/octet-stream');
    headers.set('Content-Disposition', `${dispositionType}; filename="${safeEncodedFilename}"; filename*=UTF-8''${safeEncodedFilename}`);
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Cache-Control', 'private, max-age=3600');

    if (contentLength) {
      headers.set('Content-Length', contentLength.toString());
    }

    return new Response(webStream, {
      status: 200,
      headers,
    });
  } catch (err: any) {
    logEvent('ERROR', 'FILE_STREAM_ERROR', { error: err });
    return NextResponse.json({ error: 'Failed to stream file content: ' + err.message }, { status: 500 });
  }
}
