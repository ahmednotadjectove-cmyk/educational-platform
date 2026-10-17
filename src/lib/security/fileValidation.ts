export interface FileValidationResult {
  valid: boolean;
  error?: string;
  sanitizedMimeType?: string;
}

// Whitelist of allowed extensions and their expected MIME types
export const ALLOWED_EXTENSIONS_MAP: Record<string, string[]> = {
  // Documents
  pdf: ['application/pdf'],
  doc: ['application/msword'],
  docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  xls: ['application/vnd.ms-excel'],
  xlsx: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  ppt: ['application/vnd.ms-powerpoint'],
  pptx: ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  txt: ['text/plain'],
  md: ['text/markdown', 'text/plain'],
  csv: ['text/csv', 'text/plain'],

  // Media
  png: ['image/png'],
  jpg: ['image/jpeg'],
  jpeg: ['image/jpeg'],
  webp: ['image/webp'],
  gif: ['image/gif'],
  svg: ['image/svg+xml'],
  mp4: ['video/mp4'],
  mp3: ['audio/mpeg', 'audio/mp3'],
  zip: ['application/zip', 'application/x-zip-compressed'],

  // Code / Academic files
  py: ['text/x-python', 'text/plain'],
  js: ['text/javascript', 'application/javascript', 'text/plain'],
  ts: ['text/typescript', 'application/typescript', 'text/plain'],
  json: ['application/json', 'text/plain'],
  html: ['text/html'],
  css: ['text/css'],
};

// Strict blacklist of high-risk executable formats
export const BLACKLISTED_EXTENSIONS = new Set([
  'exe', 'bat', 'cmd', 'sh', 'bash', 'vbs', 'vbe', 'js.exe',
  'msi', 'scr', 'pif', 'com', 'hta', 'cpl', 'jar', 'reg',
]);

const DEFAULT_MAX_SIZE_BYTES = 50 * 1024 * 1024; // 50MB default

export function validateFileUpload(
  filename: string,
  declaredMimeType: string,
  sizeBytes: number,
  maxSizeBytes: number = DEFAULT_MAX_SIZE_BYTES
): FileValidationResult {
  // 1. Check size
  if (sizeBytes <= 0) {
    return { valid: false, error: 'File is empty (0 bytes).' };
  }
  if (sizeBytes > maxSizeBytes) {
    const maxMb = Math.round(maxSizeBytes / (1024 * 1024));
    return { valid: false, error: `File exceeds maximum allowed size of ${maxMb}MB.` };
  }

  // 2. Extract & check extension
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  if (!ext) {
    return { valid: false, error: 'Files without an extension are not allowed.' };
  }

  if (BLACKLISTED_EXTENSIONS.has(ext)) {
    return { valid: false, error: `File type .${ext} is strictly prohibited for security reasons.` };
  }

  const allowedMimes = ALLOWED_EXTENSIONS_MAP[ext];
  if (!allowedMimes) {
    return {
      valid: false,
      error: `File extension .${ext} is not supported. Please upload supported academic materials (PDF, Office documents, Images, Code, Video, ZIP).`,
    };
  }

  // 3. MIME cross-check
  // Many browsers submit generic octet-stream for some types, so we reconcile with extension
  let resolvedMime = declaredMimeType;
  if (!allowedMimes.includes(declaredMimeType) && declaredMimeType !== 'application/octet-stream') {
    // If mismatch, fall back safely to primary mapped MIME
    resolvedMime = allowedMimes[0];
  } else if (declaredMimeType === 'application/octet-stream') {
    resolvedMime = allowedMimes[0];
  }

  return {
    valid: true,
    sanitizedMimeType: resolvedMime,
  };
}
