import { NextRequest, NextResponse } from 'next/server';
import { getRequestSession } from '@/lib/server/requestAuth';
import {
  dbGetFullState,
  dbListBrowserEvents,
  dbListFalsePositives,
  dbListMessagingAlerts,
  dbListScans,
  dbGetScannerSettings,
  DEFAULT_SCANNER_SETTINGS,
} from '@/lib/server/db';

export async function GET(req: NextRequest) {
  const auth = await getRequestSession(req);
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

  const role = auth.user.role;

  if (role === 'admin') {
    const full = await dbGetFullState();
    return NextResponse.json({ authenticated: true, ...full });
  }

  if (role === 'analyst') {
    const full = await dbGetFullState();
    return NextResponse.json({
      authenticated: true,
      ...full,
      auditLogs: full.auditLogs.slice(0, 25),
      backups: [],
    });
  }

  // Standard user scope: strict per-user isolation for scans, false positives, and browser events
  const [scans, falsePositives, browserEvents, messagingAlerts, scannerSettings] = await Promise.all([
    dbListScans(auth.user.id),
    dbListFalsePositives(auth.user.id),
    dbListBrowserEvents(auth.user.id),
    dbListMessagingAlerts(),
    dbGetScannerSettings(),
  ]);

  return NextResponse.json({
    authenticated: true,
    scans,
    investigations: [],
    threatIntel: [],
    falsePositives,
    cases: [],
    users: [],
    detectionRules: [],
    integrations: [],
    auditLogs: [],
    models: [],
    datasets: [],
    incidents: [],
    messagingAlerts,
    browserEvents,
    backups: [],
    scannerSettings,
    feedback: [],
  });
}
