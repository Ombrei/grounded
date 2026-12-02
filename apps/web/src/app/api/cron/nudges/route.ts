import { NextResponse } from 'next/server';
import webpush from 'web-push';
import { getSupabaseAdmin } from '@/lib/server/supabaseAdmin';
import { buildWidgetPayload, loadServerSnapshot } from '@/lib/server/stateLoader';
import { isWebPushConfigured, sendWebPush } from '@/lib/server/webPush';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const auth = request.headers.get('authorization');
    if (auth !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  const admin = getSupabaseAdmin();
  if (!admin || !isWebPushConfigured()) {
    return NextResponse.json({
      ok: true,
      sent: 0,
      note: 'Supabase admin or VAPID keys not configured; skipping cloud cron.',
    });
  }

  const snapshot = await loadServerSnapshot();
  const widget = buildWidgetPayload(snapshot.state);
  if (widget.remainingCount === 0) {
    return NextResponse.json({ ok: true, sent: 0, note: 'Nothing due right now.' });
  }

  const { data: subs } = await admin.from('push_subscriptions').select('*');
  let sent = 0;
  for (const row of subs || []) {
    try {
      await sendWebPush(row.subscription as webpush.PushSubscription, {
        title: `Grounded • ${widget.timeBucket.toUpperCase()}`,
        body: `${widget.remainingCount} gentle habit(s) waiting — try "${widget.focusHabits[0]?.title || 'a 2-min reset'}".`,
        url: '/checkin',
        badgeCount: widget.remainingCount,
      });
      sent += 1;
    } catch {
      // ignore expired endpoints
    }
  }

  return NextResponse.json({ ok: true, sent, remainingCount: widget.remainingCount });
}
