import { NextRequest, NextResponse } from 'next/server';
import { dbAddThreatIntel, dbListThreatIntel, dbAddAuditLog } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';
import { ThreatIntelIndicator } from '@/types';

export async function GET() {
  const { errorResponse } = await requireApiAuth(['analyst', 'admin']);
  if (errorResponse) return errorResponse;
  return NextResponse.json({ threatIntel: await dbListThreatIntel() });
}

export async function POST(req: NextRequest) {
  const { errorResponse, user } = await requireApiAuth(['analyst', 'admin']);
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();
    const indicator = String(body?.indicator || '').trim();
    if (!indicator) {
      return NextResponse.json({ error: 'Indicator value is required.' }, { status: 400 });
    }

    const item: ThreatIntelIndicator = {
      id: `ioc-${Date.now()}`,
      indicator,
      type: body?.type || 'domain',
      risk: body?.risk || 'high',
      source: String(body?.source || `${user.name} (SOC Manual Entry)`),
      status: body?.status || 'active',
      confidenceScore: Math.max(10, Math.min(100, Number(body?.confidenceScore) || 92)),
      lastUpdated: new Date().toISOString(),
      associatedCampaign: body?.associatedCampaign ? String(body.associatedCampaign).trim() : undefined,
      notes: String(body?.notes || 'Added manually by SOC analyst for active threat blocking.').trim(),
    };

    const created = await dbAddThreatIntel(item);
    await dbAddAuditLog({
      actor: user.email,
      actorRole: user.role,
      action: 'THREAT_INTEL_ADDED',
      target: created.indicator,
      status: 'success',
      ipAddress: getClientIp(req),
      details: `${created.type} (${created.risk})`,
    });

    return NextResponse.json({ threatIntel: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to create IOC.' }, { status: 400 });
  }
}
