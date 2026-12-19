import { NextResponse } from 'next/server';
import { getRequestSession } from '@/lib/server/requestAuth';
import { dbGetFullState, DEFAULT_SCANNER_SETTINGS } from '@/lib/server/db';

export async function GET() {
  const auth = await getRequestSession();
  if (!auth) {
    return NextResponse.json({
      authenticated: false,
      scans: [],
      investigations: [],
      threatIntel: [],
      falsePositives: [],
      cases: [],
      users: [],
      detectionRules: [],
      integrations: [],
      auditLogs: [],
      models: [],
      datasets: [],
      incidents: [],
      messagingAlerts: [],
      browserEvents: [],
      backups: [],
      scannerSettings: DEFAULT_SCANNER_SETTINGS,
      feedback: [],
    });
  }

  const full = dbGetFullState();
  const role = auth.user.role;

  if (role === 'admin') {
    return NextResponse.json({ authenticated: true, ...full });
  }

  if (role === 'analyst') {
    return NextResponse.json({
      authenticated: true,
      ...full,
      auditLogs: full.auditLogs.slice(0, 25),
      backups: [],
    });
  }

  // Standard user scope
  return NextResponse.json({
    authenticated: true,
    scans: full.scans,
    investigations: [],
    threatIntel: [],
    falsePositives: full.falsePositives,
    cases: [],
    users: [],
    detectionRules: [],
    integrations: [],
    auditLogs: [],
    models: [],
    datasets: [],
    incidents: [],
    messagingAlerts: full.messagingAlerts,
    browserEvents: full.browserEvents,
    backups: [],
    scannerSettings: full.scannerSettings,
    feedback: [],
  });
}
