import { NextRequest, NextResponse } from 'next/server';
import { storage } from '@/lib/storage';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get('code');
  const error = searchParams.get('error');

  const redirectBase = req.nextUrl.origin || '';

  if (error) {
    return NextResponse.redirect(`${redirectBase}/?drive_error=${encodeURIComponent(error)}`);
  }

  if (!code) {
    return NextResponse.redirect(`${redirectBase}/?drive_error=missing_code`);
  }

  try {
    const user = await getSessionUser(req);
    const driveProvider = storage.getDrive();
    const tokenResult = await driveProvider.exchangeCodeForTokens(code);

    await db.updateGoogleDriveSettings({
      connected: true,
      accountEmail: tokenResult.email,
      accessToken: tokenResult.accessToken,
      refreshToken: tokenResult.refreshToken,
      expiryDate: tokenResult.expiryDate,
    });

    if (user) {
      await db.addAuditLog({
        userId: user.id,
        userName: user.name,
        action: 'DRIVE_SYNC',
        resourceType: 'AUTH',
        details: `Successfully authorized Google Drive account ${tokenResult.email}`,
      });
    }

    return NextResponse.redirect(`${redirectBase}/?drive_connected=true`);
  } catch (err: any) {
    console.error('[Drive Callback Error]:', err);
    return NextResponse.redirect(
      `${redirectBase}/?drive_error=${encodeURIComponent(err.message || 'oauth_failed')}`
    );
  }
}
