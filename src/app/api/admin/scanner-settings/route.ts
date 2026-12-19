import { NextRequest, NextResponse } from 'next/server';
import {
  dbGetScannerSettings,
  dbUpdateScannerSettings,
  dbResetScannerSettings,
  dbAddAuditLog,
} from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';

export async function GET() {
  const { errorResponse } = await requireApiAuth(['admin']);
  if (errorResponse) return errorResponse;
  return NextResponse.json({ settings: dbGetScannerSettings() });
}

export async function PUT(req: NextRequest) {
  const { errorResponse, user } = await requireApiAuth(['admin']);
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();
    const updated = dbUpdateScannerSettings(body);
    dbAddAuditLog({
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
  const { errorResponse, user } = await requireApiAuth(['admin']);
  if (errorResponse || !user) return errorResponse!;

  const defaults = dbResetScannerSettings();
  dbAddAuditLog({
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
