// 환경변수 존재 여부. 값이 없으면 각 기능은 샘플/로컬 모드로 동작한다.
// NEXT_PUBLIC_* 는 빌드 시 인라인되므로 브라우저에서도 안전하게 읽힌다.

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const TOSS_CLIENT_KEY = process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY ?? '';

/** Supabase(인증·DB) 사용 가능 여부. 클라이언트/서버 공통 */
export const hasSupabase: boolean = !!(SUPABASE_URL && SUPABASE_ANON_KEY);

/** Claude API 키 존재 여부. 서버(Route Handler)에서만 의미가 있다. 브라우저에서는 항상 false */
export const hasClaude: boolean = !!process.env.ANTHROPIC_API_KEY;

/** 토스페이먼츠 클라이언트 키 존재 여부 */
export const hasToss: boolean = !!TOSS_CLIENT_KEY;
