'use client';
// 설정 → "내 Claude에 MYAI 연결" (원격 MCP 커넥터). 사용자의 Claude 구독으로 MYAI 스킬을 실행한다.
import { useState } from 'react';

export function ClaudeConnect() {
  const [url, setUrl] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const make = async () => {
    setBusy(true); setNote('');
    try {
      const r = await fetch('/api/mcp-token', { method: 'POST' });
      const j = await r.json();
      if (!r.ok) throw new Error(j?.error?.message ?? '잠시 후 다시 시도해 주세요.');
      setUrl(j.url); setNote(j.demo ? j.message : '이 주소는 지금 한 번만 보여요. 잃어버리면 새로 만들면 돼요.');
    } catch (e) { setNote((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <article className="myai-glass" style={{ marginTop: 12 }}>
      <div className="myai-head"><span className="myai-icon">✦</span><h2>내 Claude에 MYAI 연결</h2><span className="myai-pill myai-mint" style={{ marginLeft: 'auto' }}>AI 비용 0 · 내 구독 사용</span></div>
      <p className="myai-note" style={{ marginTop: 6 }}>Claude 채팅창에서 &quot;MYAI 블로그 글 스킬로 이번 주 글 써 줘&quot;라고 하면, MYAI의 사업 기억과 승인한 규칙을 가져와 내 Claude가 써요. 결과와 피드백은 MYAI에 저장되고, 규칙은 승인함에서 승인한 것만 반영돼요.</p>
      <ol style={{ margin: '10px 0 0', paddingLeft: 20, display: 'grid', gap: 4, fontSize: 13 }}>
        <li>아래 버튼으로 연결 주소 만들기</li>
        <li>Claude → 설정 → 커넥터 → 사용자 지정 커넥터 추가</li>
        <li>이름 &quot;MYAI OS&quot;, 주소 붙여 넣기 → 추가 (Free 요금제는 커넥터 1개까지)</li>
      </ol>
      <div className="myai-actions" style={{ marginTop: 10, flexWrap: 'wrap' }}>
        <button className="myai-button myai-primary" onClick={make} disabled={busy}>{busy ? '만드는 중…' : url ? '새 주소 만들기' : '연결 주소 만들기'}</button>
        {url && <><code className="myai-inset" style={{ padding: '8px 12px', fontSize: 12, wordBreak: 'break-all', flex: 1, minWidth: 220 }}>{url}</code>
          <button className="myai-button" onClick={() => { navigator.clipboard?.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? '복사됨' : '복사'}</button></>}
      </div>
      {note && <p className="myai-note" style={{ marginTop: 8 }}>{note}</p>}
      <p className="x-src" style={{ marginTop: 8 }}>ChatGPT는 개발자 모드에서 연결할 수 있지만, 개인 요금제는 읽기 전용일 수 있어요.</p>
    </article>
  );
}
