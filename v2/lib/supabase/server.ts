import { createServerClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { hasSupabase, SUPABASE_ANON_KEY, SUPABASE_URL } from '../config';

/** 서버 컴포넌트·Route Handler 용 (사용자 세션 쿠키 사용, RLS 적용). 환경변수가 없으면 null */
export async function getSupabaseServer(): Promise<SupabaseClient | null> {
  if (!hasSupabase) return null;
  const cookieStore = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(list) {
        try {
          list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // 서버 컴포넌트에서는 쿠키를 쓸 수 없다. 세션 갱신은 Route Handler/프록시에서 처리된다.
        }
      },
    },
  });
}

/** 현재 로그인 사용자 id (없으면 null) */
export async function getServerUserId(): Promise<string | null> {
  const supabase = await getSupabaseServer();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}
