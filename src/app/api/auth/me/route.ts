import { NextRequest, NextResponse } from 'next/server';
import { getSessionUser, sanitizeUser } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);

  return NextResponse.json({
    user: user ? sanitizeUser(user) : null,
  });
}
