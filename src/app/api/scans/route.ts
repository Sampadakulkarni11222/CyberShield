import { NextRequest, NextResponse } from 'next/server';
import { dbListScans, dbAddScan } from '@/lib/server/db';
import { getRequestSession, requireApiAuth } from '@/lib/server/requestAuth';
import { ScanRecord } from '@/types';

export async function GET() {
  const { errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;
  return NextResponse.json({ scans: dbListScans() });
}

export async function POST(req: NextRequest) {
  const auth = await getRequestSession();
  if (!auth) {
    return NextResponse.json({ error: 'Sign in to save scan history.' }, { status: 401 });
  }
  try {
    const body = await req.json();
    const scan = body?.scan as ScanRecord | undefined;
    if (!scan || !scan.id || !scan.target) {
      return NextResponse.json({ error: 'Invalid scan payload.' }, { status: 400 });
    }
    const saved = dbAddScan(scan, auth.user.id);
    return NextResponse.json({ scan: saved }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to save scan.' }, { status: 400 });
  }
}
