'use client';
// 사업 기억 → "Claude·ChatGPT에서 가져오기": 쓰던 AI가 이미 아는 내 사업 정보를 한 번에 받아 항목으로 나눠 저장한다.
// 질문은 새 탭(?q=)으로 보내고 클립보드에도 복사한다. 답 해석은 lib/memory-import (순수 함수).
import { useState } from 'react';
import { saveBrainItem } from '../../lib/repo';
import { BRAIN_KIND_LABEL as KIND, BRAIN_KINDS, brainScore } from '../../lib/brain-score';
import { IMPORT_EXAMPLE, IMPORT_PROMPT, importLink, parseMemoryImport, type ImportItem } from '../../lib/memory-import';
import type { BrainItem } from '../../lib/types';

type App = 'claude' | 'chatgpt';
const NAME: Record<App, string> = { claude: 'Claude', chatgpt: 'ChatGPT' };
type Row = ImportItem & { on: boolean };

export function MemoryImport({ items, prominent }: { items: BrainItem[]; prominent: boolean }) {
  const [app, setApp] = useState<App | null>(null);
  const [copied, setCopied] = useState(false);
  const [raw, setRaw] = useState('');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const open = async (a: App) => {
    setApp(a); setMsg('');
    window.open(importLink(a), '_blank', 'noopener');
    try { await navigator.clipboard.writeText(IMPORT_PROMPT); setCopied(true); } catch { setCopied(false); }
  };
  const split = (text = raw) => {
    const r = parseMemoryImport(text, items).map(i => ({ ...i, on: !i.dup }));
    setRows(r.length ? r : null);
    setMsg(r.length ? '' : `나눌 항목을 찾지 못했어요. 이런 줄로 붙여 넣어 주세요: ${IMPORT_EXAMPLE}`);
  };
  const edit = (i: number, patch: Partial<Row>) => setRows(rs => rs && rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const picked = rows?.filter(r => r.on && r.text.trim()) ?? [];
  const save = async () => {
    if (!picked.length) return;
    setBusy(true);
    try {
      const source = `${NAME[app ?? 'claude']}에서 가져옴`;
      const saved: BrainItem[] = [];
      for (const r of picked) saved.push(await saveBrainItem({ kind: r.kind, text: r.text.trim(), source }));
      const before = brainScore(items).overall, after = brainScore([...items, ...saved]).overall;
      window.dispatchEvent(new Event('myai:data'));
      setMsg(`${saved.length}개 저장했어요 · 완성도 ${before}% → ${after}%`);
      setRows(null); setRaw('');
    } catch (e) { setMsg((e as Error).message || '저장하지 못했어요. 잠시 후 다시 해 주세요.'); } finally { setBusy(false); }
  };

  return (
    <article className={`myai-glass x-12 mi-card${prominent ? ' mi-hot' : ''}`} aria-labelledby="mi-title">
      <div className="myai-head"><span className="myai-icon">⇣</span><h2 id="mi-title">Claude·ChatGPT에서 가져오기</h2>{prominent && <span className="myai-pill myai-mint" style={{ marginLeft: 'auto' }}>한 번에 채우기</span>}</div>
      <p className="myai-note" style={{ marginTop: 6 }}>쓰던 AI가 이미 아는 내 사업 정보를 한 번에 가져와요. 질문을 보내고, 받은 답을 아래에 붙여 넣으면 끝이에요.</p>
      <div className="myai-actions" style={{ marginTop: 10 }}>
        <button className="myai-button myai-primary" onClick={() => open('claude')}>Claude에서 가져오기 ↗</button>
        <button className="myai-button" onClick={() => open('chatgpt')}>ChatGPT에서 가져오기 ↗</button>
      </div>
      {app && <p className="x-src" role="status" style={{ marginTop: 6 }}>{copied ? `새 탭의 ${NAME[app]}에서 질문을 보내 주세요. 질문이 비어 있으면 붙여 넣기(Ctrl+V / ⌘V) 하면 돼요.` : `새 탭의 ${NAME[app]}에서 질문을 보내 주세요.`}</p>}
      <div className="mi-paste">
        <textarea className="myai-inset" aria-label="AI 답 붙여 넣기" rows={4} value={raw} placeholder={`AI 답 붙여 넣기\n예: ${IMPORT_EXAMPLE}`}
          onChange={e => setRaw(e.target.value)} onPaste={e => { const t = e.clipboardData.getData('text'); if (t && !raw.trim()) setTimeout(() => split(t), 0); }} />
        <div className="myai-actions"><button className="myai-button" onClick={() => split()} disabled={!raw.trim()}>항목 나누기</button></div>
      </div>
      {rows && <div className="mi-list">
        {BRAIN_KINDS.filter(k => rows.some(r => r.kind === k)).map(k => <fieldset key={k} className="mi-group"><legend>{KIND[k]}</legend>
          {rows.map((r, i) => r.kind !== k ? null : <label key={i} className="x-mem mi-row" style={{ opacity: r.on ? 1 : .55 }}>
            <input type="checkbox" checked={r.on} onChange={e => edit(i, { on: e.target.checked })} aria-label={`${r.text} 저장`} />
            <input className="mi-text" value={r.text} maxLength={120} onChange={e => edit(i, { text: e.target.value })} aria-label={`${KIND[k]} 내용`} />
            {r.dup && <span className="myai-pill">이미 있어요</span>}
          </label>)}</fieldset>)}
        <div className="myai-actions"><button className="myai-button myai-primary" onClick={save} disabled={busy || !picked.length}>{busy ? '저장하는 중…' : `체크한 ${picked.length}개 저장`}</button>
          <button className="myai-button" onClick={() => setRows(null)}>취소</button></div>
      </div>}
      {msg && <p className="myai-note" role="status" style={{ marginTop: 8 }}>{msg}</p>}
    </article>
  );
}
