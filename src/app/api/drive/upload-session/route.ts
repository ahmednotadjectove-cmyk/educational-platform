import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth/session';
import { canUserManageCourse } from '@/lib/auth/rbac';
import { storage } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { fileName, mimeType, fileSize, courseId, folderId } = await req.json();

    if (!fileName || !courseId) {
      return NextResponse.json({ error: 'File name and Course ID are required.' }, { status: 400 });
    }

    if (!(await canUserManageCourse(user, courseId))) {
      return NextResponse.json(
        { error: 'Unauthorized: You do not have permission to manage materials for this course.' },
        { status: 403 }
      );
    }

    const driveProvider = storage.getDrive();
    const origin = req.headers.get('origin') || undefined;
    const result = await driveProvider.createResumableSession(
      fileName,
      mimeType || 'application/octet-stream',
      fileSize || 0,
      { parentFolderId: folderId || undefined, origin }
    );

    if (result.code === 'DRIVE_AUTH_FAILED') {
      return NextResponse.json(
        {
          error: result.error || 'Google Drive authorization failed. Please reconnect your account or use Local Storage.',
          code: 'DRIVE_AUTH_FAILED',
        },
        { status: 401 }
      );
    }

    if (result.uploadUrl) {
      return NextResponse.json({
        success: true,
        mode: 'google-drive-direct',
        uploadUrl: result.uploadUrl,
      });
    }

    // Default or fallback to chunked upload
    return NextResponse.json({
      success: true,
      mode: 'chunked',
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Failed to initiate upload session.' },
      { status: 500 }
    );
  }
}
