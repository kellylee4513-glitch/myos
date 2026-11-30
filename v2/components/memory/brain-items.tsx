'use client';
// 사업 기억 항목: 실제 저장(lib/repo) · 추가 · 사용 끄기 · 삭제. 시안의 "상품 · 내용 규칙" 카드 스타일 그대로.
// 다른 곳에서 'myai:brain-add' 이벤트(detail = 종류)를 보내면 그 종류로 입력칸에 커서를 둔다. /memory?add=customer 도 같다.
import { useEffect, useRef, useState } from 'react';
import { deleteBrainItem, saveBrainItem } from '../../lib/repo';
import { BRAIN_KIND_LABEL as KIND } from '../../lib/brain-score';
import type { BrainItem, BrainKind } from '../../lib/types';

export const BRAIN_ADD_EVENT = 'myai:brain-add';
/** detail = 방금 추가한 기억 id 목록. 목록에서 잠깐 강조한다 */
export const BRAIN_HIGHLIGHT_EVENT = 'myai:brain-highlight';
const notify = () => window.dispatchEvent(new Event('myai:data'));
const isKind = (v: unknown): v is BrainKind => typeof v === 'string' && v in KIND;

export function BrainItems({ items }: { items: BrainItem[] }) {
  const [kind, setKind] = useState<BrainKind>('customer');
  const [text, setText] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const [fresh, setFresh] = useState<string[]>([]);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const on = (e: Event) => { const ids = (e as CustomEvent).detail; if (!Array.isArray(ids)) return; setFresh(ids); clearTimeout(t); t = setTimeout(() => setFresh([]), 3000); };
    window.addEventListener(BRAIN_HIGHLIGHT_EVENT, on);
    return () => { window.removeEventListener(BRAIN_HIGHLIGHT_EVENT, on); clearTimeout(t); };
  }, []);
  useEffect(() => {
    const focus = (k: BrainKind) => { setKind(k); input.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }); input.current?.focus({ preventScroll: true }); };
    const q = new URLSearchParams(location.search).get('add');
    if (isKind(q)) focus(q);
    const on = (e: Event) => { const d = (e as CustomEvent).detail; focus(isKind(d) ? d : 'customer'); };
    window.addEventListener(BRAIN_ADD_EVENT, on);
    return () => window.removeEventListener(BRAIN_ADD_EVENT, on);
  }, []);
  const add = async (e: React.FormEvent) => { e.preventDefault(); if (!text.trim()) return; await saveBrainItem({ kind, text: text.trim(), source: '직접 입력' }); setText(''); notify(); };
  const toggle = async (i: BrainItem) => { await saveBrainItem({ ...i, enabled: !i.enabled }); notify(); };
  const remove = async (i: BrainItem) => { if (!confirm(`이 기억을 삭제할까요?\n"${i.text}"`)) return; await deleteBrainItem(i.id); notify(); };
  return (
    <article className="myai-glass x-12"><div className="myai-head"><span className="myai-icon">▤</span><h2>저장된 기억</h2><span className="x-lock">🔒 내 전용 · 다른 사용자에게 안 보임</span></div>
      <form className="myai-command" onSubmit={add} style={{ marginTop: 10 }}>
        <select aria-label="종류" value={kind} onChange={e => setKind(e.target.value as BrainKind)} style={{ background: 'transparent', color: 'inherit', border: 0, font: 'inherit' }}>
          {(Object.keys(KIND) as BrainKind[]).map(k => <option key={k} value={k} style={{ background: '#0d0b14' }}>{KIND[k]}</option>)}</select>
        <input ref={input} aria-label="기억 추가" placeholder="예: 주 고객은 퇴근 후 공부하는 30대 직장인" value={text} onChange={e => setText(e.target.value)} />
        <button type="submit" aria-label="저장">↑</button></form>
      <div className="x-grid" style={{ marginTop: 10 }}>
        {items.map(i => <div key={i.id} className={'x-mem x-4' + (fresh.includes(i.id) ? ' mi-new' : '')} style={{ opacity: i.enabled ? 1 : .5 }}><p>{i.text}</p>
          <div className="x-tags"><span className="myai-pill">{KIND[i.kind]} · {i.source ?? '직접 입력'}</span>
            <button className="myai-pill" onClick={() => toggle(i)} aria-pressed={i.enabled}>{i.enabled ? '사용 중' : '사용 안 함'}</button>
            <button className="myai-pill" onClick={() => remove(i)} aria-label={`${i.text} 삭제`}>삭제</button></div></div>)}
      </div></article>
  );
}
