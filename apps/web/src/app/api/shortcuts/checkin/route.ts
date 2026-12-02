import { NextResponse } from 'next/server';
import { verifyApiToken } from '@/lib/server/supabaseAdmin';
import { buildWidgetPayload, loadServerSnapshot } from '@/lib/server/stateLoader';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!verifyApiToken(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const snapshot = await loadServerSnapshot();
  const widget = buildWidgetPayload(snapshot.state);

  const lines =
    widget.focusHabits.length === 0
      ? 'All Right Now habits are complete. Great momentum!'
      : widget.focusHabits
          .slice(0, 3)
          .map((h, i) => `${i + 1}. ${h.title} (${h.label})`)
          .join('\n');

  const briefingText = `Grounded (${widget.timeBucket}) — Momentum ${widget.momentumScore}%. ${widget.remainingCount} habits right now:\n${lines}`;

  return NextResponse.json({
    ok: true,
    briefingText,
    ...widget,
  });
}
