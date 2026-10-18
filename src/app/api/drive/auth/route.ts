import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth/session';
import { storage } from '@/lib/storage';

export async function GET(req: NextRequest) {
  const driveProvider = storage.getDrive();
  const authUrl = driveProvider.getAuthUrl();
  const settings = await db.getGoogleDriveSettings();

  return NextResponse.json({
    authUrl,
    settings,
  });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user || (user.role !== 'admin' && user.role !== 'instructor')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  const body = await req.json();
  const { action, email } = body;

  if (action === 'connect_mock') {
    await db.updateGoogleDriveSettings({
      connected: true,
      accountEmail: email || `${user.name.toLowerCase().replace(/[^a-z]/g, '.')}@gmail.com`,
      rootFolderId: '0BwwAOiF_J30NfmVXclstcV9mVms',
    });

    await db.addAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'DRIVE_SYNC',
      resourceType: 'AUTH',
      details: `Connected Google Drive account for ${user.email}`,
    });

    return NextResponse.json({ success: true, settings: await db.getGoogleDriveSettings() });
  }

  if (action === 'disconnect') {
    await db.updateGoogleDriveSettings({
      connected: false,
      accountEmail: undefined,
      accessToken: undefined,
      refreshToken: undefined,
    });

    await db.addAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'DRIVE_SYNC',
      resourceType: 'AUTH',
      details: `Disconnected Google Drive account`,
    });

    return NextResponse.json({ success: true, settings: await db.getGoogleDriveSettings() });
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
