import { NextResponse } from 'next/server';
import webpush from 'web-push';
import { isWebPushConfigured, sendWebPush } from '@/lib/server/webPush';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!isWebPushConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        reason:
          'VAPID keys not configured yet. Add NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, and VAPID_SUBJECT to .env.local.',
      },
      { status: 400 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    subscription?: webpush.PushSubscription;
    title?: string;
    message?: string;
  };

  if (!body.subscription?.endpoint) {
    return NextResponse.json(
      { ok: false, reason: 'No push subscription provided from this browser.' },
      { status: 400 }
    );
  }

  await sendWebPush(body.subscription, {
    title: body.title || 'Grounded Check-in',
    body: body.message || 'Your gentle ADHD nudge is working!',
    url: '/checkin',
    badgeCount: 1,
  });

  return NextResponse.json({ ok: true });
}
