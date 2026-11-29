// 원격 MCP 엔드포인트 (Streamable HTTP, 상태 없음). Claude → 설정 → 커넥터 → 사용자 지정 커넥터 추가 에 이 주소를 넣는다.
// 주소: https://<앱 주소>/api/mcp/<토큰>   · 데모: /api/mcp/demo (샘플 데이터 읽기 전용)
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { buildMcpServer } from '../../../../lib/mcp/server';
import { storeForToken } from '../../../../lib/mcp/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function handle(req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const store = await storeForToken(token).catch(() => null);
  if (!store) return Response.json({ jsonrpc: '2.0', error: { code: -32001, message: '연결 주소가 올바르지 않거나 해지됐어요. MYAI 설정에서 새 주소를 만들어 주세요.' }, id: null }, { status: 401 });
  const server = buildMcpServer(store, process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin);
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  try { return await transport.handleRequest(req); }
  finally { void server.close(); }
}

export const POST = handle;
export const GET = handle;
export const DELETE = handle;
