'use client';
// 서버 API 주소. Next 서버로 돌 때는 같은 주소(/api/...), GitHub Pages 에서는 Supabase Edge Function(NEXT_PUBLIC_API_BASE).
import { getSupabaseBrowser } from './supabase/client';

const BASE = process.env.NEXT_PUBLIC_API_BASE ?? '';

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (BASE) {
    // Edge Function 은 로그인 토큰으로 사용자를 확인한다 (Next 서버는 쿠키로 확인)
    const sb = getSupabaseBrowser();
    const token = (await sb?.auth.getSession())?.data.session?.access_token;
    if (token) headers.set('authorization', `Bearer ${token}`);
  }
  return fetch(BASE + path, { ...init, headers });
}
