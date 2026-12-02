import { NextResponse } from 'next/server';
import { CompletionLevel, computeXpForLog, getLocalDateKey } from '@grounded/shared';
import { getSupabaseAdmin, verifyApiToken } from '@/lib/server/supabaseAdmin';
import { loadServerSnapshot } from '@/lib/server/stateLoader';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!verifyApiToken(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    habitId?: string;
    level?: CompletionLevel;
    note?: string;
  };

  if (!body.habitId) {
    return NextResponse.json({ error: 'habitId is required' }, { status: 400 });
  }

  const level: CompletionLevel = body.level || 'minimum';
  const snapshot = await loadServerSnapshot();
  const xpEarned = computeXpForLog(level, snapshot.state.progress.lowBatteryMode);
  const dateKey = getLocalDateKey();

  const admin = getSupabaseAdmin();
  if (admin && snapshot.userId) {
    await admin.from('habit_logs').insert({
      id: `log-${Date.now()}`,
      user_id: snapshot.userId,
      habit_id: body.habitId,
      date_key: dateKey,
      level,
      xp_earned: xpEarned,
      note: body.note ?? null,
      completed_at: new Date().toISOString(),
    });
    await admin
      .from('profiles')
      .update({ xp: snapshot.state.progress.xp + xpEarned })
      .eq('id', snapshot.userId);
  }

  return NextResponse.json({
    ok: true,
    habitId: body.habitId,
    level,
    xpEarned,
    dateKey,
    persistedToCloud: Boolean(admin && snapshot.userId),
  });
}
