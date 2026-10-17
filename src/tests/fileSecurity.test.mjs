import assert from 'assert';
import path from 'path';

function sanitizeFilename(originalName) {
  let clean = originalName.replace(/[\x00-\x1F\x7F]/g, '');
  clean = clean.replace(/(\.\.[\/\\]|[\/\\])/g, '');
  const rawExt = path.extname(clean).toLowerCase();
  const rawBase = path.basename(clean, rawExt);
  let safeBase = rawBase
    .trim()
    .replace(/[^a-zA-Z0-9_\-\. ]/g, '_')
    .replace(/\s+/g, '_')
    .substring(0, 100);
  if (!safeBase || safeBase === '.' || safeBase === '..') safeBase = 'file_' + Date.now();
  const safeExt = rawExt.replace(/[^a-zA-Z0-9.]/g, '').substring(0, 12);
  return { safeName: `${safeBase}${safeExt}`, extension: safeExt.replace('.', '') };
}

function validateFile(name, sizeBytes, maxSizeBytes = 50 * 1024 * 1024) {
  if (sizeBytes <= 0) return { valid: false, error: 'Empty file' };
  if (sizeBytes > maxSizeBytes) return { valid: false, error: 'File exceeds maximum allowed size' };
  const ext = name.split('.').pop()?.toLowerCase();
  const blacklisted = ['exe', 'bat', 'cmd', 'sh', 'vbs', 'msi', 'scr'];
  if (blacklisted.includes(ext)) return { valid: false, error: 'Blacklisted executable format' };
  const allowed = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'py', 'js', 'ts', 'txt', 'png', 'jpg', 'zip'];
  if (!allowed.includes(ext)) return { valid: false, error: 'Unsupported file extension' };
  return { valid: true };
}

export function testFileSecurity() {
  console.log('--- Testing File Security & Upload Validation ---');

  // 1. Path traversal injection
  const dangerousName = '../../../../etc/passwd';
  const { safeName } = sanitizeFilename(dangerousName);
  assert.ok(!safeName.includes('..'), 'Path traversal sequence must be removed');
  assert.ok(!safeName.includes('/'), 'Path slashes must be removed');
  console.log('✓ Directory traversal sequences neutralized:', safeName);

  // 2. Control characters & null bytes
  const nullByteName = 'lecture\x00_notes.pdf';
  const sanitizedNull = sanitizeFilename(nullByteName);
  assert.ok(!sanitizedNull.safeName.includes('\x00'), 'Null bytes stripped');
  console.log('✓ Null-byte character injection stripped.');

  // 3. Blacklisted executable rejection
  const exeResult = validateFile('malicious_payload.exe', 1024);
  assert.strictEqual(exeResult.valid, false, 'Executable files must be rejected');
  assert.ok(exeResult.error.includes('Blacklisted'), 'Error specifies blacklist');
  console.log('✓ High-risk executable (.exe) rejected with security alert.');

  // 4. Oversized file rejection
  const hugeSize = 100 * 1024 * 1024; // 100MB
  const sizeResult = validateFile('massive_dump.zip', hugeSize);
  assert.strictEqual(sizeResult.valid, false, 'Files over limit must be rejected');
  console.log('✓ Oversized file upload rejected as expected.');

  // 5. Valid academic file accepted
  const validResult = validateFile('Lecture_01_Raft.pdf', 4500000);
  assert.strictEqual(validResult.valid, true, 'Valid PDF file must pass validation');
  console.log('✓ Legitimate academic material accepted.');
}
