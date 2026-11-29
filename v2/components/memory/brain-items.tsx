'use client';
// 사업 기억 항목: 실제 저장(lib/repo) · 추가 · 사용 끄기 · 삭제. 시안의 "상품 · 내용 규칙" 카드 스타일 그대로.
import { useEffect, useState } from 'react';
import { deleteBrainItem, getBrain, saveBrainItem } from '../../lib/repo';
import type { BrainItem, BrainKind } from '../../lib/types';

const KIND: Record<BrainKind, string> = { brand: '브랜드', tone: '말투', customer: '고객', product: '상품' };

export function BrainItems() {
  const [items, setItems] = useState<BrainItem[]>([]);
  const [kind, setKind] = useState<BrainKind>('customer');
  const [text, setText] = useState('');
  const load = () => getBrain().then(setItems).catch(() => {});
  useEffect(() => { load(); }, []);
  const add = async (e: React.FormEvent) => { e.preventDefault(); if (!text.trim()) return; await saveBrainItem({ kind, text: text.trim(), source: '직접 입력' }); setText(''); load(); };
  const toggle = async (i: BrainItem) => { await saveBrainItem({ ...i, enabled: !i.enabled }); load(); };
  const remove = async (i: BrainItem) => { await deleteBrainItem(i.id); load(); };
  return (
    <article className="myai-glass x-12"><div className="myai-head"><span className="myai-icon">▤</span><h2>저장된 기억</h2><span className="x-lock">🔒 내 전용 · 다른 사용자에게 안 보임</span></div>
      <form className="myai-command" onSubmit={add} style={{ marginTop: 10 }}>
        <select aria-label="종류" value={kind} onChange={e => setKind(e.target.value as BrainKind)} style={{ background: 'transparent', color: 'inherit', border: 0, font: 'inherit' }}>
          {(Object.keys(KIND) as BrainKind[]).map(k => <option key={k} value={k} style={{ background: '#0d0b14' }}>{KIND[k]}</option>)}</select>
        <input aria-label="기억 추가" placeholder="예: 주 고객은 퇴근 후 공부하는 30대 직장인" value={text} onChange={e => setText(e.target.value)} />
        <button type="submit" aria-label="저장">↑</button></form>
      <div className="x-grid" style={{ marginTop: 10 }}>
        {items.map(i => <div key={i.id} className="x-mem x-4" style={{ opacity: i.enabled ? 1 : .5 }}><p>{i.text}</p>
          <div className="x-tags"><span className="myai-pill">{KIND[i.kind]} · {i.source ?? '직접 입력'}</span>
            <button className="myai-pill" onClick={() => toggle(i)}>{i.enabled ? '사용 중' : '사용 안 함'}</button>
            <button className="myai-pill" onClick={() => remove(i)} aria-label={`${i.text} 삭제`}>삭제</button></div></div>)}
      </div></article>
  );
}
