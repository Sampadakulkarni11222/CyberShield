import { NextRequest, NextResponse } from 'next/server';
import { dbFindUserById, dbUpdateUser, dbAddAuditLog } from '@/lib/server/db';
import { hashPassword } from '@/lib/server/password';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const { errorResponse, user: adminUser } = await requireApiAuth(['admin']);
  if (errorResponse || !adminUser) return errorResponse!;

  const targetUser = await dbFindUserById(params.id);
  if (!targetUser) {
    return NextResponse.json({ error: 'User account not found.' }, { status: 404 });
  }

  const tempPassword = 'Demo@1234';
  const passwordHash = await hashPassword(tempPassword);
  await dbUpdateUser(targetUser.id, { passwordHash });

  await dbAddAuditLog({
    actor: adminUser.email,
    actorRole: adminUser.role,
    action: 'ADMIN_PASSWORD_RESET',
    target: targetUser.email,
    status: 'success',
    ipAddress: getClientIp(req),
    details: 'Temporary credential hash updated by administrator.',
  });

  return NextResponse.json({
    success: true,
    email: targetUser.email,
    message: `Password reset processed for ${targetUser.email}.`,
  });
}
