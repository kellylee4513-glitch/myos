// 연결 키로 로그인: 대표가 가진 MYAI 연결 키(Claude 커넥터 주소의 마지막 부분)로 내 계정에 들어간다.
// 키가 맞으면 그 계정의 일회용 로그인 토큰(해시)을 돌려주고, 브라우저가 verifyOtp 로 세션을 만든다.
// (Supabase 로그인 주소 설정 없이도 동작한다. 키는 원문 저장 안 함 · 해지된 키는 거절)
import { getSupabaseAdmin } from '../../../lib/supabase/admin';
import { hashToken } from '../../../lib/mcp/store';

export const dynamic = 'force-dynamic';

const fail = (message: string, status = 400) => Response.json({ error: { message } }, { status });

export async function POST(req: Request) {
  const db = getSupabaseAdmin();
  if (!db) return fail('지금은 로그인을 쓸 수 없어요.', 503);
  let key = '';
  try { key = String(((await req.json()) as { key?: unknown }).key ?? '').trim(); } catch { /* 빈 키 */ }
  key = key.replace(/^.*\/mcp\//, ''); // 연결 주소 전체를 붙여 넣어도 된다
  if (!/^myai_[A-Za-z0-9_-]{20,}$/.test(key)) return fail('연결 키 모양이 아니에요. Claude 연결 페이지의 주소를 확인해 주세요.');
  const { data: tok } = await db.from('mcp_tokens').select('user_id, revoked_at').eq('token_hash', hashToken(key)).maybeSingle();
  if (!tok || tok.revoked_at) return fail('맞지 않거나 해지된 연결 키예요.', 401);
  const { data: u, error: ue } = await db.auth.admin.getUserById(tok.user_id as string);
  const email = u?.user?.email;
  if (ue || !email) return fail('계정을 찾지 못했어요.', 404);
  const { data: link, error: le } = await db.auth.admin.generateLink({ type: 'magiclink', email });
  const tokenHash = link?.properties?.hashed_token;
  if (le || !tokenHash) return fail('로그인을 준비하지 못했어요. 잠시 후 다시 시도해 주세요.', 500);
  return Response.json({ token_hash: tokenHash, email });
}
