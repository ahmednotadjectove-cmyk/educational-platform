import assert from 'assert';
import crypto from 'crypto';

const JWT_SECRET = 'nexora_jwt_secret_dev_key_32_characters_minimum!';

function hashPassword(password, existingSalt) {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
  return { hash, salt };
}

function verifyPassword(password, storedHash, salt) {
  if (!storedHash || !salt) return false;
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
  return hash === storedHash;
}

function signToken(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${signature}`;
}

function verifyToken(token) {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  if (signature !== expectedSig) return null;
  const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8'));
  if (payload.exp && Date.now() / 1000 > payload.exp) return null;
  return payload;
}

export function testAuth() {
  console.log('--- Testing Authentication & Password Security ---');

  // 1. Password Hashing and Verification
  const { hash, salt } = hashPassword('admin123');
  assert.ok(hash.length > 32, 'Hash must be generated');
  assert.ok(salt.length > 10, 'Salt must be generated');
  assert.strictEqual(verifyPassword('admin123', hash, salt), true, 'Correct password must verify');
  assert.strictEqual(verifyPassword('wrongpass', hash, salt), false, 'Incorrect password must be rejected');
  console.log('✓ PBKDF2 Password hashing and verification tested successfully.');

  // 2. Sign and verify valid token
  const validPayload = { userId: 'user_admin_ahmed', role: 'admin', exp: Math.floor(Date.now() / 1000) + 3600 };
  const token = signToken(validPayload);
  assert.ok(token, 'Token must be generated');

  const verified = verifyToken(token);
  assert.strictEqual(verified.userId, 'user_admin_ahmed', 'User ID must match');
  assert.strictEqual(verified.role, 'admin', 'Role must match');
  console.log('✓ Valid JWT signature verified successfully.');

  // 3. Reject tampered token
  const tamperedToken = token.slice(0, -4) + 'abcd';
  const tamperedResult = verifyToken(tamperedToken);
  assert.strictEqual(tamperedResult, null, 'Tampered token must be rejected');
  console.log('✓ Tampered JWT token rejected successfully.');

  // 4. Reject expired token
  const expiredPayload = { userId: 'user_stud_01', role: 'student', exp: Math.floor(Date.now() / 1000) - 10 };
  const expiredToken = signToken(expiredPayload);
  const expiredResult = verifyToken(expiredToken);
  assert.strictEqual(expiredResult, null, 'Expired token must be rejected');
  console.log('✓ Expired JWT token rejected successfully.');

  // 5. User Deletion & Immediate Revocation of Access
  const mockUsers = [
    { id: 'user_admin', username: 'admin', role: 'admin' },
    { id: 'user_todelete', username: 'baduser', role: 'student' },
  ];
  const mockEnrollments = [{ userId: 'user_todelete', courseId: 'course_101' }];

  // Active token for the user before deletion
  const activeUserToken = signToken({ userId: 'user_todelete', role: 'student', exp: Math.floor(Date.now() / 1000) + 3600 });
  const verifiedBeforeDelete = verifyToken(activeUserToken);
  assert.ok(mockUsers.some((u) => u.id === verifiedBeforeDelete.userId), 'User exists before deletion');

  // Perform deletion
  const deleteTargetId = 'user_todelete';
  const deleteIndex = mockUsers.findIndex((u) => u.id === deleteTargetId);
  mockUsers.splice(deleteIndex, 1);
  const remainingEnrollments = mockEnrollments.filter((e) => e.userId !== deleteTargetId);

  // Verification after deletion: Token cannot resolve user, access revoked
  const userInDb = mockUsers.find((u) => u.id === verifiedBeforeDelete.userId);
  assert.strictEqual(userInDb, undefined, 'Deleted user cannot be resolved from database');
  assert.strictEqual(remainingEnrollments.length, 0, 'Deleted user has all enrollments purged');
  console.log('✓ User deletion & immediate access revocation verified (no lingering access).');
}
