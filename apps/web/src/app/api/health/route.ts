import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/server/supabaseAdmin';
import { isWebPushConfigured } from '@/lib/server/webPush';

export const dynamic = 'force-dynamic';

export async function GET() {
  const supabaseConfigured = Boolean(getSupabaseAdmin());
  return NextResponse.json({
    ok: true,
    app: 'grounded',
    mode: supabaseConfigured ? 'supabase' : 'local',
    webPushConfigured: isWebPushConfigured(),
    time: new Date().toISOString(),
  });
}
