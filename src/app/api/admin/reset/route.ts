import { NextRequest, NextResponse } from 'next/server';
import { dbResetSeedData, dbAddAuditLog, dbGetFullState } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';

export async function POST(req: NextRequest) {
  const { errorResponse, user } = await requireApiAuth(['admin']);
  if (errorResponse || !user) return errorResponse!;

  await dbResetSeedData();
  await dbAddAuditLog({
    actor: user.email,
    actorRole: user.role,
    action: 'DATABASE_SEED_RESET',
    target: 'postgresql',
    status: 'warning',
    ipAddress: getClientIp(req),
    details: 'Administrator reset database to baseline seed state.',
  });

  return NextResponse.json({ success: true, ...(await dbGetFullState()) });
}
