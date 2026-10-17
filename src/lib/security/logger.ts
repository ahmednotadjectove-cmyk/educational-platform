export type LogLevel = 'INFO' | 'WARN' | 'ERROR' | 'AUDIT';

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  action: string;
  userId?: string;
  details?: Record<string, unknown> | string;
  error?: string;
  ip?: string;
}

export function logEvent(
  level: LogLevel,
  action: string,
  payload: {
    userId?: string;
    details?: Record<string, unknown> | string;
    error?: unknown;
    ip?: string;
  } = {}
) {
  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    action,
    userId: payload.userId,
    details: payload.details,
    ip: payload.ip,
    error: payload.error instanceof Error ? payload.error.stack || payload.error.message : typeof payload.error === 'string' ? payload.error : undefined,
  };

  const output = `[${entry.timestamp}] [${entry.level}] [${entry.action}] ${entry.userId ? `(User: ${entry.userId}) ` : ''}${JSON.stringify(entry.details || {})}${entry.error ? ` ERROR: ${entry.error}` : ''}`;

  if (level === 'ERROR') {
    console.error(output);
  } else if (level === 'WARN') {
    console.warn(output);
  } else {
    console.log(output);
  }

  return entry;
}
