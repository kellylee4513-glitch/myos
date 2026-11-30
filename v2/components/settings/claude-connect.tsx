'use client';
// 설정 → "내 AI에 MYAI 연결" (원격 MCP 커넥터). 연결 주소(url)는 앱 탭과 따로 두어 탭을 바꿔도 남는다. 사용자의 Claude·ChatGPT 등 구독으로 MYAI 스킬을 실행한다. 주소 하나를 모든 앱에 쓴다.
import { useEffect, useState } from 'react';
import { apiFetch } from '../../lib/api';

type App = 'claude' | 'chatgpt' | 'other';
const APPS: Record<App, { name: string; steps: string[]; note: string }> = {
  claude: { name: 'Claude', steps: ['아래 버튼으로 연결 주소 만들기', 'Claude → 설정 → 커넥터 → 사용자 지정 커넥터 추가', '이름 "MYAI OS", 주소 붙여 넣기 → 추가'], note: 'Free 요금제는 커넥터 1개까지, Pro·Max는 여러 개 연결할 수 있어요.' },
  chatgpt: { name: 'ChatGPT', steps: ['아래 버튼으로 연결 주소 만들기', 'ChatGPT → 설정 → 앱(커넥터) → 고급 설정 → "개발자 모드" 켜기 (직접 만든 앱을 추가할 수 있게 해 주는 스위치예요)', '앱 만들기 → 이름 "MYAI OS", 서버 주소 칸에 붙여 넣기, 인증 "없음" → 만들기'], note: '개인 요금제(Plus)는 읽기만 될 수 있어요(검색·지시문 받기). 결과 저장까지 하려면 비즈니스 요금제가 필요할 수 있어요. 메뉴 이름은 앱 버전에 따라 조금 달라요.' },
  other: { name: '기타 앱', steps: ['아래 버튼으로 연결 주소 만들기', 'Cursor · Claude Desktop · Gemini CLI 등에서 "MCP" 또는 "커넥터" 설정 열기', '원격(주소로 연결) 서버 추가 → 주소 붙여 넣기. 설정 파일이면 {"url": "<주소>"}'], note: '외부 AI 앱을 주소로 연결하는 기능(MCP)을 지원하는 앱이면 같은 주소로 연결돼요.' },
};

type Tok = { id: string; created_at: string; last_used_at: string | null; revoked_at: string | null };

export function ClaudeConnect() {
  const [app, setApp] = useState<App>('claude');
  const [url, setUrl] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [tokens, setTokens] = useState<Tok[]>([]);
  const loadTokens = () => apiFetch('/api/mcp-token').then(r => r.json()).then(j => setTokens(j.tokens ?? [])).catch(() => {});
  useEffect(() => { loadTokens(); }, []);
  const revoke = async (id: string) => { await apiFetch('/api/mcp-token?id=' + id, { method: 'DELETE' }); loadTokens(); };
  const make = async () => {
    setBusy(true); setNote('');
    try {
      const r = await apiFetch('/api/mcp-token', { method: 'POST' });
      const j = await r.json();
      if (!r.ok) throw new Error(j?.error?.message ?? '잠시 후 다시 시도해 주세요.');
      setUrl(j.url); loadTokens(); setNote(j.demo ? j.message : '이 주소는 지금 한 번만 보여요. 잃어버리면 새로 만들면 돼요.');
    } catch (e) { setNote((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <article className="myai-glass" style={{ marginTop: 12 }}>
      <div className="myai-head"><span className="myai-icon">✦</span><h2>내 AI에 MYAI 연결</h2><span className="myai-pill myai-mint" style={{ marginLeft: 'auto' }}>AI 비용 0 · 내 구독 사용</span></div>
      <p className="myai-note" style={{ marginTop: 6 }}>쓰던 AI 채팅창에서 &quot;MYAI 블로그 글 스킬로 이번 주 글 써 줘&quot;라고 하면, MYAI의 사업 기억과 승인한 규칙을 가져와 그 AI가 써요. 결과와 피드백은 MYAI에 저장되고, 규칙은 승인함에서 승인한 것만 반영돼요.</p>
      <div className="t-tabs" role="tablist" style={{ display: 'inline-flex', marginTop: 10 }}>
        {(Object.keys(APPS) as App[]).map(a => <button key={a} role="tab" aria-selected={app === a} className={app === a ? 'on' : ''} onClick={() => setApp(a)}>{APPS[a].name}</button>)}
      </div>
      <ol style={{ margin: '10px 0 0', paddingLeft: 20, display: 'grid', gap: 4, fontSize: 13 }}>
        {APPS[app].steps.map(s => <li key={s}>{s}</li>)}
      </ol>
      <p className="x-src" style={{ marginTop: 6 }}>{APPS[app].note}</p>
      <div className="myai-actions" style={{ marginTop: 10, flexWrap: 'wrap' }}>
        <button className="myai-button myai-primary" onClick={make} disabled={busy}>{busy ? '만드는 중…' : url ? '새 주소 만들기' : '연결 주소 만들기'}</button>
        {url && <><code className="myai-inset" style={{ padding: '8px 12px', fontSize: 12, wordBreak: 'break-all', flex: 1, minWidth: 220 }}>{url}</code>
          <button className="myai-button" onClick={() => { navigator.clipboard?.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? '복사됨' : '복사'}</button></>}
      </div>
      {url && /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(url) && <p className="x-src" style={{ marginTop: 6 }}>이 주소는 내 컴퓨터에서만 열려요. 배포된 사이트에서 만들면 Claude가 접속할 수 있어요.</p>}
      {note && <p className="myai-note" style={{ marginTop: 8 }}>{note}</p>}
      {tokens.length > 0 && <ul className="myai-list" style={{ marginTop: 10 }}>{tokens.map(k => <li key={k.id}><small>{new Date(k.created_at).toLocaleDateString('ko-KR')}</small>연결 주소 · {k.revoked_at ? '해지됨' : k.last_used_at ? `마지막 사용 ${new Date(k.last_used_at).toLocaleDateString('ko-KR')}` : '아직 사용 안 함'}
        {!k.revoked_at && <button className="myai-button" style={{ marginLeft: 'auto' }} onClick={() => revoke(k.id)}>해지</button>}</li>)}</ul>}
    </article>
  );
}
