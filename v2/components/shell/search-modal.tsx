'use client';
// 전체 검색 창 (⌘K / Ctrl+K). 안내창과 같은 .p-dim + .p-modal 모양.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { loadSearchIndex, searchIndex, SEARCH_GROUPS, type SearchIndex } from '../../lib/search';

export function SearchModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState('');
  const [ix, setIx] = useState<SearchIndex | null>(null);
  const [cur, setCur] = useState(0);

  useEffect(() => { input.current?.focus(); loadSearchIndex().then(setIx).catch(() => setIx({ brain: [], skills: [], tasks: [], runs: [] })); }, []);
  const hits = useMemo(() => (ix ? searchIndex(ix, q) : []), [ix, q]);
  useEffect(() => { setCur(0); }, [q]);

  const go = (href: string) => { onClose(); router.push(href); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setCur(c => Math.min(c + 1, hits.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setCur(c => Math.max(c - 1, 0)); }
    else if (e.key === 'Enter' && hits[cur]) { e.preventDefault(); go(hits[cur].href); }
  };

  return (
    <div className="p-dim" style={{ justifyContent: 'center', alignItems: 'flex-start', paddingTop: '12vh' }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="p-modal fa-search" role="dialog" aria-modal="true" aria-label="검색">
        <div className="p-sh-top"><h3>검색</h3><button className="p-x" onClick={onClose} aria-label="닫기">✕</button></div>
        <div className="myai-command"><span aria-hidden="true">⌕</span>
          <input ref={input} value={q} onChange={e => setQ(e.target.value)} onKeyDown={onKey} placeholder="기억, 스킬, 작업, 결과물 검색" aria-label="검색어"
            role="combobox" aria-expanded={hits.length > 0} aria-controls="fa-search-list" aria-activedescendant={hits[cur] ? 'fa-hit-' + hits[cur].key : undefined} /></div>
        <div id="fa-search-list" role="listbox" aria-label="검색 결과" className="fa-results">
          {!q.trim() && <p className="myai-note">사업 기억, 스킬, 작업, 실행 기록에서 찾아요. 예: 고객, 릴스, 블로그</p>}
          {q.trim() && !ix && <p className="myai-note">불러오는 중…</p>}
          {q.trim() && ix && !hits.length && <p className="myai-note">&lsquo;{q.trim()}&rsquo;에 맞는 결과가 없어요.</p>}
          {SEARCH_GROUPS.map(g => {
            const list = hits.filter(h => h.group === g);
            if (!list.length) return null;
            return <div key={g} role="group" aria-label={g}><p className="myai-section-label">{g}</p>
              {list.map(h => { const i = hits.indexOf(h); return (
                <button key={h.key} id={'fa-hit-' + h.key} role="option" aria-selected={i === cur} className="fa-hit" onMouseEnter={() => setCur(i)} onClick={() => go(h.href)}>
                  <span>{h.title}</span>{h.sub && <small>{h.sub}</small>}</button>); })}
            </div>;
          })}
        </div>
        <p className="myai-note">↑↓ 이동 · Enter 열기 · Esc 닫기</p>
      </div>
    </div>
  );
}
