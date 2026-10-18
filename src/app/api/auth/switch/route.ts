import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { signToken } from '@/lib/auth/session';

export async function POST(req: NextRequest) {
  try {
    const { userId } = await req.json();
    const user = await db.getUserById(userId);

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const token = signToken({
      userId: user.id,
      role: user.role,
      exp: Math.floor(Date.now() / 1000) + 7 * 24 * 3600,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        avatarUrl: user.avatarUrl,
      },
    });

    response.cookies.set('nexora_active_user', user.id, {
      path: '/',
      httpOnly: false,
      sameSite: 'lax',
    });

    response.cookies.set('nexora_session_token', token, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
    });

    return response;
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to switch user' }, { status: 500 });
  }
}
