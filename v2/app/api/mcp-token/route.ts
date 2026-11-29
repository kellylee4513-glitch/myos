// 로그인한 사용자의 Claude 커넥터 연결 주소 만들기. 토큰 원문은 이 응답에서 한 번만 보여준다.
import { getSupabaseAdmin } from '../../../lib/supabase/admin';
import { getServerUserId } from '../../../lib/supabase/server';
import { hashToken, newToken } from '../../../lib/mcp/store';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const origin = process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin;
  const uid = await getServerUserId();
  const db = getSupabaseAdmin();
  if (!uid || !db) return Response.json({ demo: true, url: `${origin}/api/mcp/demo`, message: '로그인 전이라 샘플 데이터용 데모 주소를 드려요. 로그인하면 내 데이터용 주소를 만들 수 있어요.' });
  const token = newToken();
  const { error } = await db.from('mcp_tokens').insert({ user_id: uid, token_hash: hashToken(token), label: 'Claude' });
  if (error) return Response.json({ error: { code: 'token_failed', message: '연결 주소를 만들지 못했어요. 잠시 후 다시 시도해 주세요.' } }, { status: 500 });
  return Response.json({ demo: false, url: `${origin}/api/mcp/${token}` });
}
