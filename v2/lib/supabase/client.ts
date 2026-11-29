'use client';

import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { hasSupabase, SUPABASE_ANON_KEY, SUPABASE_URL } from '../config';

let browserClient: SupabaseClient | null = null;

/** 브라우저용 Supabase 클라이언트. 환경변수가 없거나 SSR 중이면 null */
export function getSupabaseBrowser(): SupabaseClient | null {
  if (!hasSupabase || typeof window === 'undefined') return null;
  if (!browserClient) browserClient = createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return browserClient;
}
