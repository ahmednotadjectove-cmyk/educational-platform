import { NextRequest, NextResponse } from 'next/server';
import { storage } from '@/lib/storage';
import { getSessionUser } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (user.role === 'student') {
    return NextResponse.json({ error: 'Unauthorized to access Google Drive integration.' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const folderId = searchParams.get('folderId') || 'root';

  try {
    const driveProvider = storage.getDrive();
    const items = await driveProvider.listDriveFiles(folderId);
    return NextResponse.json({ items });
  } catch (err: any) {
    return NextResponse.json({ error: 'Failed to list Google Drive files: ' + err.message }, { status: 500 });
  }
}
