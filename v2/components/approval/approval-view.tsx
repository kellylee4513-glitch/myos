'use client';
// 승인함: 게시·발송·규칙 승인을 한곳에서 (T03 시안 전 임시 화면 · Workplace 승인함 카드 스타일 재사용)
import { useEffect, useState } from 'react';
import { useTasks } from '../workplace/use-tasks';
import type { RuleCandidate } from '../../lib/types';

type Repo = { getCandidates?: (skillId: string) => Promise<RuleCandidate[]>; approveCandidate?: (id: string) => Promise<unknown>; holdCandidate?: (id: string) => Promise<unknown> };

export function ApprovalView() {
  const { tasks, update } = useTasks();
  const [cands, setCands] = useState<RuleCandidate[]>([]);
  useEffect(() => { import('../../lib/repo').then(async (m: Repo) => setCands((await m.getCandidates?.('blog')) ?? [])).catch(() => {}); }, []);
  const decide = (c: RuleCandidate, ok: boolean) => {
    setCands(cs => cs.map(x => x.id === c.id ? { ...x, status: ok ? 'approved' : 'held' } : x));
    import('../../lib/repo').then((m: Repo) => ok ? m.approveCandidate?.(c.id) : m.holdCandidate?.(c.id)).then(() => window.dispatchEvent(new Event('myai:data'))).catch(() => {});
  };
  const items = tasks.filter(t => t.status === 'appr');
  const pending = cands.filter(c => c.status === 'pending');
  const empty = !items.length && !pending.length;
  return (
    <section className="myai-page">
      <header className="myai-welcome"><h1>승인함</h1><p>게시 · 발송 · 규칙은 대표님이 확인한 것만 실행돼요.</p></header>
      <article className="myai-glass"><div className="myai-head"><span className="myai-icon">✓</span><h2>확인할 것</h2>{!empty && <span className="w-badge">{items.length + pending.length}</span>}<small style={{ marginLeft: 'auto' }}>보류하면 이유를 AI가 배워요</small></div>
        {empty && <p className="myai-note" style={{ padding: '18px 0' }}>확인할 게 없어요. AI 팀이 일하는 중이에요. <a className="myai-button" href="/workplace" style={{ marginLeft: 8 }}>Workplace 보기 →</a></p>}
        {items.map(t => <div key={t.id} className="w-inbox"><div className="w-ib"><span className={`w-ch ${t.channel === '블로그' ? 'bl' : 'ig'}`}>{t.channel}</span><div><b>{t.title}</b><small>{t.due} · {t.skill}</small></div></div>
          <div className="myai-actions"><button className="myai-button" onClick={() => update(t.id, { status: 'make' })}>보류</button><button className="myai-button myai-primary" onClick={() => update(t.id, { status: 'sched' })}>승인</button></div></div>)}
        {pending.map(c => <div key={c.id} className="w-inbox"><div className="w-ib"><span className="w-ch">규칙</span><div><b>&quot;{c.text}&quot;</b><small>피드백 &quot;{c.feedback}&quot; · {c.reason}</small></div></div>
          <div className="myai-actions"><button className="myai-button" onClick={() => decide(c, false)}>보류</button><button className="myai-button myai-primary" onClick={() => decide(c, true)}>승인하고 적용</button></div></div>)}
      </article>
      <div className="x-guide" aria-label="승인 흐름">
        <div><i>1 · AI 팀</i><b>초안을 만들어요</b><small>스킬과 사업 기억, 승인한 규칙으로 글·DM을 준비해요.</small></div>
        <div><i>2 · 대표님</i><b>여기서 확인해요</b><small>승인한 것만 예약되고, 보류하면 이유를 다음 초안에 반영해요.</small></div>
        <div><i>3 · 발행</i><b>정한 시간에 올라가요</b><small>게시 여부는 Workplace 보드와 My Skills 기록에 남아요.</small></div>
      </div>
    </section>
  );
}
