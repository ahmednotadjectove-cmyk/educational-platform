import { NextRequest } from 'next/server';
import { User, UserRole } from '../types';
import { db } from '../db';
import crypto from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET || 'nexora_jwt_secret_dev_key_32_characters_minimum!';
const COOKIE_NAME = process.env.COOKIE_NAME || 'nexora_session_token';

export function signToken(payload: { userId: string; role: UserRole; exp: number }): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${signature}`;
}

export function verifyToken(token: string): { userId: string; role: UserRole } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const [header, body, signature] = parts;
    const expectedSig = crypto
      .createHmac('sha256', JWT_SECRET)
      .update(`${header}.${body}`)
      .digest('base64url');

    if (signature !== expectedSig) return null;

    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8'));
    if (payload.exp && Date.now() / 1000 > payload.exp) {
      return null;
    }

    return payload;
  } catch (e) {
    return null;
  }
}

/**
 * Resolves current user strictly from request cookies or authorization headers.
 * Returns null if unauthenticated.
 */
export async function getSessionUser(req?: NextRequest): Promise<User | null> {
  if (!req) return null;

  const tokenCookie = req.cookies.get(COOKIE_NAME)?.value;
  const authHeader = req.headers.get('authorization')?.replace('Bearer ', '');
  const token = tokenCookie || authHeader;

  if (token) {
    const payload = verifyToken(token);
    if (payload?.userId) {
      const user = await db.getUserById(payload.userId);
      return user || null;
    }
  }

  return null;
}

export function sanitizeUser(user: User): Omit<User, 'passwordHash' | 'passwordSalt'> {
  const { passwordHash, passwordSalt, ...safe } = user;
  return safe;
}
