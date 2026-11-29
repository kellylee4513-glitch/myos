import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_URL } from '../config';

// 서버 전용 파일: 클라이언트 컴포넌트에서 import 하지 않는다.
let adminClient: SupabaseClient | null = null;

/** service role 여부 (서버 전용) */
export const hasSupabaseAdmin = (): boolean => !!(SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

/**
 * service role 클라이언트. RLS를 우회하므로 서버(Route Handler)에서만 사용한다.
 * 결제·구독·크레딧 기록(subscriptions, payments, credit_ledger, apply_credits) 전용. 키가 없으면 null.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  if (typeof document !== 'undefined') return null; // 브라우저 차단 (Deno Edge 에는 window 가 있어서 document 로 판별)
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !key) return null;
  if (!adminClient) {
    adminClient = createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return adminClient;
}
