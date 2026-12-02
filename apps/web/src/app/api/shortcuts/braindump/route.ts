import { NextResponse } from 'next/server';
import { getSupabaseAdmin, verifyApiToken } from '@/lib/server/supabaseAdmin';
import { loadServerSnapshot } from '@/lib/server/stateLoader';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!verifyApiToken(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { text?: string };
  const text = (body.text || '').trim();
  if (!text) {
    return NextResponse.json({ error: 'text is required' }, { status: 400 });
  }

  const snapshot = await loadServerSnapshot();
  const admin = getSupabaseAdmin();
  const id = `dump-${Date.now()}`;

  if (admin && snapshot.userId) {
    await admin.from('brain_dumps').insert({
      id,
      user_id: snapshot.userId,
      text,
      done: false,
      created_at: new Date().toISOString(),
    });
  }

  return NextResponse.json({
    ok: true,
    id,
    text,
    persistedToCloud: Boolean(admin && snapshot.userId),
  });
}
