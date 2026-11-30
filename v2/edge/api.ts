// Supabase Edge Function "api" (GitHub Pages 배포용 서버). Next.js의 /api/* 를 그대로 옮긴 것.
//   POST /api/skills/run · POST /api/skills/feedback · GET/POST/DELETE /api/mcp-token · /api/mcp/<토큰>
// 빌드: npm run build:edge → edge/dist/api.js (npm 패키지는 deno.json import map 으로 연결)
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { createClient } from '@supabase/supabase-js';
import { POST as runSkill } from '../app/api/skills/run/route';
import { POST as feedback } from '../app/api/skills/feedback/route';
import { POST as keyLogin } from '../app/api/key-login/route';
import { buildMcpServer } from '../lib/mcp/server';
import { hashToken, newToken, storeForToken } from '../lib/mcp/store';

declare const Deno: { env: { get(k: string): string | undefined }; serve(h: (r: Request) => Response | Promise<Response>): void };

const APP_URL = Deno.env.get('APP_URL') || 'https://kellylee4513-glitch.github.io/myos';
const SB_URL = Deno.env.get('SUPABASE_URL')!;
const FN_BASE = `${SB_URL}/functions/v1/api`;
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, accept, mcp-session-id, mcp-protocol-version, last-event-id',
  'Access-Control-Expose-Headers': 'mcp-session-id',
};
const withCors = (r: Response) => { const h = new Headers(r.headers); for (const [k, v] of Object.entries(CORS)) h.set(k, v); return new Response(r.body, { status: r.status, headers: h }); };
const json = (b: unknown, status = 200) => Response.json(b, { status });

async function userId(req: Request): Promise<string | null> {
  const jwt = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!jwt) return null;
  const admin = createClient(SB_URL, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const { data } = await admin.auth.getUser(jwt);
  return data.user?.id ?? null;
}

async function mcpToken(req: Request) {
  const admin = createClient(SB_URL, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const uid = await userId(req);
  if (req.method === 'POST') {
    if (!uid) return json({ demo: true, url: `${FN_BASE}/mcp/demo`, message: '로그인 전이라 샘플 데이터용 데모 주소를 드려요. 로그인하면 내 데이터용 주소를 만들 수 있어요.' });
    const token = newToken();
    const { error } = await admin.from('mcp_tokens').insert({ user_id: uid, token_hash: hashToken(token), label: 'AI 앱' });
    if (error) return json({ error: { code: 'token_failed', message: '연결 주소를 만들지 못했어요.' } }, 500);
    return json({ demo: false, url: `${FN_BASE}/mcp/${token}` });
  }
  if (!uid) return json({ tokens: [] });
  if (req.method === 'DELETE') {
    const id = new URL(req.url).searchParams.get('id');
    if (id) await admin.from('mcp_tokens').update({ revoked_at: new Date().toISOString() }).eq('user_id', uid).eq('id', id);
    return json({ ok: true });
  }
  const { data } = await admin.from('mcp_tokens').select('id,label,created_at,last_used_at,revoked_at').eq('user_id', uid).order('created_at', { ascending: false });
  return json({ tokens: data ?? [] });
}

async function mcp(req: Request, token: string) {
  const store = await storeForToken(token).catch(() => null);
  if (!store) return json({ jsonrpc: '2.0', error: { code: -32001, message: '연결 주소가 올바르지 않거나 해지됐어요. MYAI 설정에서 새 주소를 만들어 주세요.' }, id: null }, 401);
  const server = buildMcpServer(store, APP_URL);
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  try { return await transport.handleRequest(req); } finally { void server.close(); }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const path = new URL(req.url).pathname.replace(/^\/(functions\/v1\/)?api/, '');
  try {
    if (path === '/skills/run' && req.method === 'POST') return withCors(await runSkill(req));
    if (path === '/skills/feedback' && req.method === 'POST') return withCors(await feedback(req));
    if (path === '/mcp-token') return withCors(await mcpToken(req));
    if (path === '/key-login' && req.method === 'POST') return withCors(await keyLogin(req));
    const m = path.match(/^\/mcp\/([^/]+)$/);
    if (m) return withCors(await mcp(req, m[1]));
    if (path === '/' || path === '') return withCors(json({ ok: true, name: 'MYAI OS API' }));
    return withCors(json({ error: { code: 'not_found', message: '없는 주소예요.' } }, 404));
  } catch (e) {
    return withCors(json({ error: { code: 'server_error', message: '서버 오류가 났어요. 잠시 후 다시 시도해 주세요.', detail: String((e as Error).message ?? e).slice(0, 200) } }, 500));
  }
});
