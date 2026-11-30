'use client';
// 승인함: 게시·발송·규칙 승인을 한곳에서 (T03 시안 전 임시 화면 · Workplace 승인함 카드 스타일 재사용)
// 각 항목은 펼쳐서 나갈 내용을 먼저 보고, 보류는 이유(선택)를 남기고, 승인·보류 뒤 6초 동안 되돌릴 수 있다.
import { useCallback, useEffect, useState } from 'react';
import { useTasks } from '../workplace/use-tasks';
import { getCandidates, approveCandidate, holdCandidate } from '../../lib/repo';
import type { ContentTask, RuleCandidate } from '../../lib/types';
import { CandidatePreview, HoldForm, TaskPreview, useRecentRuns } from './preview';
import { Toast, useToast } from '../common/toast';

const notify = () => window.dispatchEvent(new Event('myai:data'));

export function ApprovalView() {
  const { tasks, update } = useTasks();
  const runs = useRecentRuns();
  const [cands, setCands] = useState<RuleCandidate[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [holding, setHolding] = useState<string | null>(null);
  const { toast, show, clear } = useToast();

  const loadCands = useCallback(() => { getCandidates(undefined, 'pending').then(setCands).catch(() => {}); }, []);
  useEffect(() => { loadCands(); window.addEventListener('myai:data', loadCands); return () => window.removeEventListener('myai:data', loadCands); }, [loadCands]);

  const toggle = (id: string) => { setOpen(o => (o === id ? null : id)); setHolding(null); };
  const holdBtn = (id: string) => { setHolding(id); setOpen(id); };

  const decideTask = (t: ContentTask, ok: boolean, reason = '') => {
    const prev = t.status;
    update(t.id, { status: ok ? 'sched' : 'make' });
    setOpen(null); setHolding(null);
    show({ text: ok ? '승인했어요 · 예약됨' : `보류했어요${reason ? ` · ${reason}` : ''}`, undo: () => update(t.id, { status: prev }) });
  };

  const decideCand = (c: RuleCandidate, ok: boolean, reason = '') => {
    setCands(cs => cs.filter(x => x.id !== c.id));
    setOpen(null); setHolding(null);
    (ok ? approveCandidate(c.id) : holdCandidate(c.id)).then(notify).catch(() => loadCands());
    // 규칙 승인·보류는 되돌리기를 지원하지 않는다
    show({ text: ok ? '규칙을 승인했어요 · 다음 실행부터 반영돼요' : `규칙을 보류했어요${reason ? ` · ${reason}` : ''}` });
  };

  const items = tasks.filter(t => t.status === 'appr');
  const pending = cands.filter(c => c.status === 'pending');
  const empty = !items.length && !pending.length;
  return (
    <section className="myai-page">
      <header className="myai-welcome"><h1>승인함</h1><p>게시 · 발송 · 규칙은 대표님이 확인한 것만 실행돼요.</p></header>
      <article className="myai-glass"><div className="myai-head"><span className="myai-icon">✓</span><h2>확인할 것</h2>{!empty && <span className="w-badge">{items.length + pending.length}</span>}<small style={{ marginLeft: 'auto' }}>펼쳐서 확인하고, 보류하면 이유를 남길 수 있어요</small></div>
        {empty && <p className="myai-note" style={{ padding: '18px 0' }}>확인할 게 없어요. AI 팀이 일하는 중이에요. <a className="myai-button" href="/workplace" style={{ marginLeft: 8 }}>Workplace 보기 →</a></p>}
        {items.map(t => <div key={t.id} className={`w-inbox${open === t.id ? ' open' : ''}`}>
          <div className="w-ib x-click" onClick={() => toggle(t.id)}><span className={`w-ch ${t.channel === '블로그' ? 'bl' : 'ig'}`}>{t.channel}</span><div><b>{t.title}</b><small>{t.due} · {t.skill}</small></div></div>
          <div className="myai-actions">
            <button className="myai-button" aria-expanded={open === t.id} onClick={() => toggle(t.id)}>{open === t.id ? '접기' : '미리 보기'}</button>
            <button className="myai-button" onClick={() => holdBtn(t.id)}>보류</button>
            <button className="myai-button myai-primary" onClick={() => decideTask(t, true)}>승인</button></div>
          {open === t.id && <TaskPreview task={t} runs={runs} />}
          {holding === t.id && <HoldForm onCancel={() => setHolding(null)} onConfirm={r => decideTask(t, false, r)} />}
        </div>)}
        {pending.map(c => <div key={c.id} className={`w-inbox${open === c.id ? ' open' : ''}`}>
          <div className="w-ib x-click" onClick={() => toggle(c.id)}><span className="w-ch">규칙</span><div><b>&quot;{c.text}&quot;</b><small>피드백 &quot;{c.feedback}&quot;</small></div></div>
          <div className="myai-actions">
            <button className="myai-button" aria-expanded={open === c.id} onClick={() => toggle(c.id)}>{open === c.id ? '접기' : '미리 보기'}</button>
            <button className="myai-button" onClick={() => holdBtn(c.id)}>보류</button>
            <button className="myai-button myai-primary" onClick={() => decideCand(c, true)}>승인하고 적용</button></div>
          {open === c.id && <CandidatePreview c={c} />}
          {holding === c.id && <HoldForm onCancel={() => setHolding(null)} onConfirm={r => decideCand(c, false, r)} />}
        </div>)}
      </article>
      <div className="x-guide" aria-label="승인 흐름">
        <div><i>1 · AI 팀</i><b>초안을 만들어요</b><small>스킬과 사업 기억, 승인한 규칙으로 글·DM을 준비해요.</small></div>
        <div><i>2 · 대표님</i><b>여기서 확인해요</b><small>미리 보기로 나갈 내용을 보고, 승인한 것만 예약돼요. 보류하면 이유를 남길 수 있어요.</small></div>
        <div><i>3 · 발행</i><b>정한 시간에 올라가요</b><small>게시 여부는 Workplace 보드와 My Skills 기록에 남아요.</small></div>
      </div>
      <Toast toast={toast} onClose={clear} />
    </section>
  );
}
