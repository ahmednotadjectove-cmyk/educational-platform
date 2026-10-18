import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized: Admin role required.' }, { status: 403 });
  }

  const stats = await db.getSystemStats();
  const auditLogs = await db.getAuditLogs(30);

  return NextResponse.json({
    stats,
    auditLogs,
  });
}
