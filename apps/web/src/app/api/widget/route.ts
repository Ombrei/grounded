import { NextResponse } from 'next/server';
import { verifyApiToken } from '@/lib/server/supabaseAdmin';
import { buildWidgetPayload, loadServerSnapshot } from '@/lib/server/stateLoader';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!verifyApiToken(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const snapshot = await loadServerSnapshot();
  const payload = buildWidgetPayload(snapshot.state);
  return NextResponse.json({
    ...payload,
    source: snapshot.source,
  });
}
