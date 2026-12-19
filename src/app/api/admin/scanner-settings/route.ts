import { NextRequest, NextResponse } from 'next/server';
import {
  dbGetScannerSettings,
  dbUpdateScannerSettings,
  dbResetScannerSettings,
  dbAddAuditLog,
} from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireApiAuth(['admin'], req);
  if (errorResponse) return errorResponse;
  return NextResponse.json({ settings: await dbGetScannerSettings() });
}

export async function PUT(req: NextRequest) {
  const { errorResponse, user } = await requireApiAuth(['admin'], req);
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();
    const updated = await dbUpdateScannerSettings(body);
    await dbAddAuditLog({
      actor: user.email,
      actorRole: user.role,
      action: 'SCANNER_SETTINGS_UPDATED',
      target: 'Policy Engine',
      status: 'success',
      ipAddress: getClientIp(req),
      details: `High>=${updated.highRiskThreshold}, Med>=${updated.mediumRiskThreshold}, MaxMB=${updated.maxFileSizeMb}`,
    });
    return NextResponse.json({ settings: updated });
  } catch {
    return NextResponse.json({ error: 'Failed to update scanner settings.' }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const { errorResponse, user } = await requireApiAuth(['admin'], req);
  if (errorResponse || !user) return errorResponse!;

  const defaults = await dbResetScannerSettings();
  await dbAddAuditLog({
    actor: user.email,
    actorRole: user.role,
    action: 'SCANNER_SETTINGS_RESET',
    target: 'Policy Engine',
    status: 'warning',
    ipAddress: getClientIp(req),
    details: 'Reverted scanner thresholds to factory defaults.',
  });
  return NextResponse.json({ settings: defaults });
}
