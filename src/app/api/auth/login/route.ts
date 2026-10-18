import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { signToken, sanitizeUser } from '@/lib/auth/session';
import { verifyPassword } from '@/lib/auth/password';
import { checkRateLimit } from '@/lib/security/rateLimiter';
import { logEvent } from '@/lib/security/logger';

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for') || '127.0.0.1';
    const rateCheck = checkRateLimit(`login_${ip}`, 100, 60000);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: `Too many login attempts. Please try again in ${rateCheck.resetInSeconds} seconds.` },
        { status: 429 }
      );
    }

    const { identifier, password } = await req.json();

    if (!identifier || !password) {
      return NextResponse.json({ error: 'Please provide both username/email and password.' }, { status: 400 });
    }

    const cleanIdentifier = String(identifier).trim();
    const cleanPassword = String(password).trim();

    // Find user by email or username
    const user = await db.getUserByEmailOrUsername(cleanIdentifier);

    if (!user) {
      logEvent('AUDIT', 'LOGIN_FAILED', { details: { identifier: cleanIdentifier, reason: 'User not found' } });
      return NextResponse.json({ error: 'Invalid username/email or password.' }, { status: 401 });
    }

    // Cryptographic PBKDF2 verification against stored hash and salt
    const isValid = verifyPassword(cleanPassword, user.passwordHash, user.passwordSalt);

    if (!isValid) {
      logEvent('AUDIT', 'LOGIN_FAILED', { userId: user.id, details: { identifier: cleanIdentifier, reason: 'Password mismatch' } });
      return NextResponse.json({ error: 'Invalid username/email or password.' }, { status: 401 });
    }

    // Generate secure session token (7 days)
    const token = signToken({
      userId: user.id,
      role: user.role,
      exp: Math.floor(Date.now() / 1000) + 7 * 24 * 3600,
    });

    logEvent('INFO', 'LOGIN_SUCCESS', { userId: user.id, details: { role: user.role } });

    await db.addAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'LOGIN',
      resourceType: 'AUTH',
      details: `User ${user.name} (${user.role}) logged in successfully`,
    });

    const response = NextResponse.json({
      success: true,
      user: sanitizeUser(user),
    });

    response.cookies.set('nexora_session_token', token, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 7 * 24 * 3600,
    });

    return response;
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Login failed' }, { status: 500 });
  }
}
