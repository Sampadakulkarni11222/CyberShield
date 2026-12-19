import { NextRequest, NextResponse } from 'next/server';
import { dbAddDataset, dbListDatasets, dbAddAuditLog } from '@/lib/server/db';
import { requireApiAuth, getClientIp } from '@/lib/server/requestAuth';
import { DatasetInfo } from '@/types';

export async function GET() {
  const { errorResponse } = await requireApiAuth(['admin']);
  if (errorResponse) return errorResponse;
  return NextResponse.json({ datasets: await dbListDatasets() });
}

export async function POST(req: NextRequest) {
  const { errorResponse, user } = await requireApiAuth(['admin']);
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await req.json();
    const name = String(body?.name || `Custom_Corpus_${Date.now()}.jsonl`).trim();
    const category = String(body?.category || 'URL Phishing').trim();
    const source = String(body?.source || 'Admin Manual Ingestion').trim();
    const recordCount = Number(body?.recordCount) || 12500;

    const ds: DatasetInfo = {
      id: `ds-${Date.now()}`,
      name,
      category,
      recordCount,
      validationStatus: 'processing',
      lastUpdated: new Date().toISOString(),
      duplicateRatePct: 0.4,
      unlabeledRatePct: 0.1,
      source,
    };

    const created = await dbAddDataset(ds);
    await dbAddAuditLog({
      actor: user.email,
      actorRole: user.role,
      action: 'DATASET_IMPORTED',
      target: created.name,
      status: 'success',
      ipAddress: getClientIp(req),
      details: `${created.recordCount} records (${created.category})`,
    });

    return NextResponse.json({ dataset: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to import dataset.' }, { status: 400 });
  }
}
