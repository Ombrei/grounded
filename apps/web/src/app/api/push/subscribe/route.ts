import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/server/supabaseAdmin';
import { loadServerSnapshot } from '@/lib/server/stateLoader';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    subscription?: { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
  } | null;

  const sub = body?.subscription;
  if (!sub?.endpoint) {
    return NextResponse.json({ error: 'Invalid push subscription' }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  const snapshot = await loadServerSnapshot();

  if (admin && snapshot.userId) {
    await admin.from('push_subscriptions').upsert(
      {
        user_id: snapshot.userId,
        endpoint: sub.endpoint,
        subscription: sub,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'endpoint' }
    );
  }

  return NextResponse.json({
    ok: true,
    storedInCloud: Boolean(admin && snapshot.userId),
  });
}
