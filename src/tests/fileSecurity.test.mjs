import assert from 'assert';
import path from 'path';

function sanitizeFilename(originalName, fallbackExtension) {
  let clean = originalName.replace(/[\x00-\x1F\x7F]/g, '');
  clean = clean.replace(/(\.\.[\/\\]|[\/\\])/g, '');
  let rawExt = path.extname(clean).toLowerCase();
  let rawBase = rawExt ? path.basename(clean, rawExt) : clean;

  if (!rawExt && fallbackExtension) {
    rawExt = fallbackExtension.startsWith('.') ? fallbackExtension.toLowerCase() : `.${fallbackExtension.toLowerCase()}`;
  }

  let safeBase = rawBase
    .trim()
    .replace(/[^\p{L}\p{N}_\-\. ]/gu, '_')
    .replace(/\s+/g, '_')
    .substring(0, 100);

  if (!safeBase || safeBase === '.' || safeBase === '..') safeBase = 'file_' + Date.now();
  const safeExt = rawExt.replace(/[^a-zA-Z0-9.]/g, '').substring(0, 12);
  return { safeName: `${safeBase}${safeExt}`, extension: safeExt.replace('.', '') };
}

const MIME_TO_EXT_MAP = {
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'image/png': 'png',
  'text/plain': 'txt',
};

function validateFile(name, mimeType, sizeBytes, maxSizeBytes = 4.5 * 1024 * 1024) {
  if (sizeBytes <= 0) return { valid: false, error: 'Empty file' };
  if (sizeBytes > maxSizeBytes) return { valid: false, error: 'File exceeds maximum allowed size' };

  let ext = '';
  if (name.includes('.')) {
    ext = name.split('.').pop()?.toLowerCase();
  }
  if (!ext && mimeType) {
    ext = MIME_TO_EXT_MAP[mimeType] || '';
  }

  if (!ext) return { valid: false, error: 'No recognizable extension or MIME type' };

  const blacklisted = ['exe', 'bat', 'cmd', 'sh', 'vbs', 'msi', 'scr'];
  if (blacklisted.includes(ext)) return { valid: false, error: 'Blacklisted executable format' };

  const allowed = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'py', 'js', 'ts', 'txt', 'png', 'jpg', 'zip'];
  if (!allowed.includes(ext)) return { valid: false, error: 'Unsupported file extension' };

  return { valid: true, detectedExtension: ext };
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
  const exeResult = validateFile('malicious_payload.exe', 'application/x-msdownload', 1024);
  assert.strictEqual(exeResult.valid, false, 'Executable files must be rejected');
  assert.ok(exeResult.error.includes('Blacklisted'), 'Error specifies blacklist');
  console.log('✓ High-risk executable (.exe) rejected with security alert.');

  // 4. Oversized file rejection (> 4.5 MB for Vercel)
  const hugeSize = 10 * 1024 * 1024; // 10MB
  const sizeResult = validateFile('massive_dump.zip', 'application/zip', hugeSize);
  assert.strictEqual(sizeResult.valid, false, 'Files over limit must be rejected');
  console.log('✓ Oversized file upload rejected as expected.');

  // 5. Valid academic file accepted
  const validResult = validateFile('Lecture_01_Raft.pdf', 'application/pdf', 3500000);
  assert.strictEqual(validResult.valid, true, 'Valid PDF file must pass validation');
  console.log('✓ Legitimate academic material accepted.');

  // 6. Arabic filename support with and without extension
  const arabicFileWithExt = 'تقرير جرد بنطلون.xlsx';
  const sanitizedArabic = sanitizeFilename(arabicFileWithExt);
  assert.ok(sanitizedArabic.safeName.includes('تقرير'), 'Arabic characters preserved in safe name');
  assert.strictEqual(sanitizedArabic.extension, 'xlsx', 'Extension preserved');
  console.log('✓ Arabic filename with extension preserved:', sanitizedArabic.safeName);

  const arabicFileWithoutExt = 'تقرير جرد بنطلون';
  const validationArabic = validateFile(arabicFileWithoutExt, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 204800);
  assert.strictEqual(validationArabic.valid, true, 'MIME detection infers extension for Arabic file');
  assert.strictEqual(validationArabic.detectedExtension, 'xlsx', 'Detected extension is xlsx');

  const sanitizedWithInferred = sanitizeFilename(arabicFileWithoutExt, validationArabic.detectedExtension);
  assert.strictEqual(sanitizedWithInferred.safeName, 'تقرير_جرد_بنطلون.xlsx', 'Inferred extension appended to Arabic name');
  console.log('✓ Arabic filename without extension correctly inferred & sanitized:', sanitizedWithInferred.safeName);
}
