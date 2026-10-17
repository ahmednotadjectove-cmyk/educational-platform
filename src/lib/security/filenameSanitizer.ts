import path from 'path';

/**
 * Sanitizes an incoming filename to prevent path traversal,
 * control character injection, and dangerous shell characters.
 */
export function sanitizeFilename(originalName: string): {
  safeName: string;
  extension: string;
  baseName: string;
} {
  // Strip null bytes and control chars
  let clean = originalName.replace(/[\x00-\x1F\x7F]/g, '');

  // Strip path separators and relative path sequences
  clean = clean.replace(/(\.\.[\/\\]|[\/\\])/g, '');

  // Extract extension
  const rawExt = path.extname(clean).toLowerCase();
  const rawBase = path.basename(clean, rawExt);

  // Normalize basename: alphanumeric, dots, hyphens, and underscores only
  let safeBase = rawBase
    .trim()
    .replace(/[^a-zA-Z0-9_\-\. ]/g, '_')
    .replace(/\s+/g, '_')
    .substring(0, 100); // Prevent overflow

  if (!safeBase || safeBase === '.' || safeBase === '..') {
    safeBase = 'file_' + Date.now();
  }

  // Sanitize extension
  const safeExt = rawExt.replace(/[^a-zA-Z0-9.]/g, '').substring(0, 12);

  const safeName = `${safeBase}${safeExt}`;

  return {
    safeName,
    extension: safeExt.replace('.', ''),
    baseName: safeBase,
  };
}

/**
 * Generates an isolated, collision-free storage key for disk or object storage.
 */
export function generateStorageKey(courseId: string, safeFilename: string): string {
  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).substring(2, 10);
  const cleanCourseId = courseId.replace(/[^a-zA-Z0-9_-]/g, '');
  return `${cleanCourseId}/${timestamp}_${randomSuffix}_${safeFilename}`;
}

/**
 * Prevents directory traversal attacks by validating that the resolved path
 * remains within the designated base directory.
 */
export function assertPathWithinBase(baseDir: string, targetPath: string): boolean {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  return resolvedTarget.startsWith(resolvedBase);
}
