'use client';
// 사업 기억 → "Claude·ChatGPT에서 가져오기": 쓰던 AI가 이미 아는 내 사업 정보를 한 번에 받아 항목으로 나눠 저장한다.
// 질문은 새 탭(?q=)으로 보내고 클립보드에도 복사한다. 답 해석은 lib/memory-import (순수 함수).
import { useState } from 'react';
import { deleteBrainItem, saveBrainItem } from '../../lib/repo';
import { BRAIN_KIND_LABEL as KIND, BRAIN_KINDS, brainScore } from '../../lib/brain-score';
import { IMPORT_EXAMPLE, IMPORT_PROMPT, importLink, parseMemoryImport, type ImportItem } from '../../lib/memory-import';
import type { BrainItem, BrainKind } from '../../lib/types';
import { BRAIN_HIGHLIGHT_EVENT } from './brain-items';

type App = 'claude' | 'chatgpt';
const NAME: Record<App, string> = { claude: 'Claude', chatgpt: 'ChatGPT' };
type Row = ImportItem & { on: boolean; id: number };
const notify = () => window.dispatchEvent(new Event('myai:data'));
// 내용 칸: 글 길이에 맞춰 높이가 늘어난다
const grow = (el: HTMLTextAreaElement | null) => { if (el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; } };

export function MemoryImport({ items, prominent }: { items: BrainItem[]; prominent: boolean }) {
  const [app, setApp] = useState<App | null>(null);
  const [copied, setCopied] = useState(false);
  const [raw, setRaw] = useState('');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [msg, setMsg] = useState('');
  const [done, setDone] = useState<{ ids: string[]; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const open = async (a: App) => {
    setApp(a); setMsg('');
    window.open(importLink(a), '_blank', 'noopener');
    try { await navigator.clipboard.writeText(IMPORT_PROMPT); setCopied(true); } catch { setCopied(false); }
  };
  const split = (text = raw) => {
    const r = parseMemoryImport(text, items).map((i, id) => ({ ...i, on: i.checked, id }));
    setRows(r.length ? r : null); setDone(null);
    setMsg(r.length ? '' : `나눌 항목을 찾지 못했어요. 이런 줄로 붙여 넣어 주세요: ${IMPORT_EXAMPLE}`);
  };
  const edit = (id: number, patch: Partial<Row>) => setRows(rs => rs && rs.map(r => (r.id === id ? { ...r, ...patch } : r)));
  const all = (on: boolean) => setRows(rs => rs && rs.map(r => ({ ...r, on })));
  const cancel = () => { setRows(null); setRaw(''); setMsg(''); };
  const picked = rows?.filter(r => r.on && r.text.trim()) ?? [];
  const save = async () => {
    if (!picked.length) return;
    setBusy(true);
    try {
      const source = app ? `${NAME[app]}에서 가져옴` : 'AI에서 가져옴';
      const saved: BrainItem[] = [];
      for (const r of picked) saved.push(await saveBrainItem({ kind: r.kind, text: r.text.replace(/\s+/g, ' ').trim(), source }));
      const before = brainScore(items).overall, after = brainScore([...items, ...saved]).overall;
      notify();
      const ids = saved.map(s => s.id);
      setTimeout(() => window.dispatchEvent(new CustomEvent(BRAIN_HIGHLIGHT_EVENT, { detail: ids })), 50);
      setDone({ ids, text: `${saved.length}개 저장했어요 · 완성도 ${before}% → ${after}%` });
      setMsg(''); setRows(null); setRaw('');
    } catch (e) { setMsg((e as Error).message || '저장하지 못했어요. 잠시 후 다시 해 주세요.'); } finally { setBusy(false); }
  };
  const undo = async () => {
    if (!done) return;
    setBusy(true);
    try { for (const id of done.ids) await deleteBrainItem(id); notify(); setDone(null); setMsg(`방금 가져온 ${done.ids.length}개를 지웠어요.`); }
    catch { setMsg('되돌리지 못했어요. 아래 목록에서 직접 삭제해 주세요.'); } finally { setBusy(false); }
  };
  const allOn = !!rows?.length && rows.every(r => r.on);

  return (
    <article className={`myai-glass x-12 mi-card${prominent ? ' mi-hot' : ''}`} aria-labelledby="mi-title">
      <div className="myai-head"><span className="myai-icon">⇣</span><h2 id="mi-title">Claude·ChatGPT에서 가져오기</h2>{prominent && <span className="myai-pill myai-mint" style={{ marginLeft: 'auto' }}>한 번에 채우기</span>}</div>
      <p className="myai-note" style={{ marginTop: 6 }}>쓰던 AI가 이미 아는 내 사업 정보를 한 번에 가져와요. 질문을 보내고, 받은 답을 아래에 붙여 넣으면 끝이에요.</p>
      <div className="myai-actions" style={{ marginTop: 10 }}>
        <button className="myai-button myai-primary" onClick={() => open('claude')}>Claude에서 가져오기 ↗</button>
        <button className="myai-button" onClick={() => open('chatgpt')}>ChatGPT에서 가져오기 ↗</button>
      </div>
      {app && <p className="myai-inset mi-callout" role="status">{copied ? `새 탭의 ${NAME[app]}에서 질문을 보내 주세요. 질문 칸이 비어 있으면 붙여 넣기(Ctrl+V / ⌘V) 하면 돼요. 받은 답은 아래에 붙여 넣어 주세요.` : `새 탭의 ${NAME[app]}에서 질문을 보내고, 받은 답을 아래에 붙여 넣어 주세요.`}</p>}
      <div className="mi-paste">
        <textarea className="myai-inset" aria-label="AI 답 붙여 넣기" rows={4} value={raw} placeholder={`AI 답 붙여 넣기\n예: ${IMPORT_EXAMPLE}`}
          onChange={e => setRaw(e.target.value)} onPaste={e => { const t = e.clipboardData.getData('text'); if (t && !raw.trim()) setTimeout(() => split(t), 0); }} />
        <div className="myai-actions"><button className="myai-button" onClick={() => split()} disabled={!raw.trim()}>항목 나누기</button></div>
      </div>
      {rows && <div className="mi-list">
        <div className="mi-bar"><small>{rows.length}개를 찾았어요 · 종류마다 4개까지 미리 체크했어요</small>
          <button type="button" className="myai-pill" onClick={() => all(!allOn)}>{allOn ? '전체 해제' : '전체 선택'}</button></div>
        {BRAIN_KINDS.filter(k => rows.some(r => r.kind === k)).map(k => <fieldset key={k} className="mi-group"><legend>{KIND[k]}</legend>
          {rows.filter(r => r.kind === k).map(r => <div key={r.id} className="x-mem mi-row" style={{ opacity: r.on ? 1 : .6 }}>
            <input type="checkbox" checked={r.on} onChange={e => edit(r.id, { on: e.target.checked })} aria-label={`${r.text} 저장`} />
            <textarea className="mi-text" rows={1} ref={grow} value={r.text} maxLength={120} onChange={e => { grow(e.target); edit(r.id, { text: e.target.value }); }} aria-label={`${KIND[k]} 내용`} />
            <div className="mi-meta">
              <select className="mi-kind" aria-label="종류 바꾸기" value={r.kind} onChange={e => edit(r.id, { kind: e.target.value as BrainKind })}>
                {BRAIN_KINDS.map(o => <option key={o} value={o}>{KIND[o]}</option>)}</select>
              {r.dup ? <span className="myai-pill">이미 있어요</span> : r.similar ? <span className="myai-pill">비슷한 기억 있어요</span> : null}
            </div>
          </div>)}</fieldset>)}
        <div className="myai-actions"><button className="myai-button myai-primary" onClick={save} disabled={busy || !picked.length}>{busy ? '저장하는 중…' : `체크한 ${picked.length}개 저장`}</button>
          <button className="myai-button" onClick={cancel}>취소</button></div>
      </div>}
      {done && <div className="myai-inset mi-callout mi-ok" role="status"><b>{done.text}</b>
        <button className="myai-button" onClick={undo} disabled={busy}>방금 가져온 {done.ids.length}개 되돌리기</button></div>}
      {msg && <p className="myai-note" role="status" style={{ marginTop: 8 }}>{msg}</p>}
    </article>
  );
}
