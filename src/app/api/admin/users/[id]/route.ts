import { NextRequest, NextResponse } from 'next/server';
import { dbUpdateUser, dbAddAuditLog } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { errorResponse, user } = await requireApiAuth(['admin']);
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();
    const updated = await dbUpdateUser(params.id, body);
    if (!updated) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    await dbAddAuditLog({
      actor: user.email,
      actorRole: user.role,
      action: 'ADMIN_USER_UPDATED',
      target: updated.email,
      status: 'success',
      ipAddress: getClientIp(req),
      details: `Role: ${updated.role} | Status: ${updated.status}`,
    });

    const { passwordHash: _pw, ...publicUser } = updated;
    return NextResponse.json({ user: publicUser });
  } catch {
    return NextResponse.json({ error: 'Failed to update user.' }, { status: 400 });
  }
}
