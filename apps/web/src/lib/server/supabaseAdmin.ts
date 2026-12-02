import { createClient, SupabaseClient } from '@supabase/supabase-js';

export function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function verifyApiToken(request: Request): boolean {
  const expected = process.env.GROUNDED_API_TOKEN;
  if (!expected) return true; // Local dev convenience when token isn't configured yet
  const authHeader = request.headers.get('authorization');
  if (authHeader === `Bearer ${expected}`) return true;
  const url = new URL(request.url);
  if (url.searchParams.get('token') === expected) return true;
  return false;
}
