import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser, sanitizeUser } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);
  const response = NextResponse.json({
    user: user ? sanitizeUser(user) : null,
  });

  // If request sent a session cookie but the user no longer exists in DB, expire the cookie immediately
  const tokenCookie = req.cookies.get('nexora_session_token')?.value;
  if (tokenCookie && !user) {
    response.cookies.set('nexora_session_token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });
  }

  return response;
}
