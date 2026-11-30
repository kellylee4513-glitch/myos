'use client';
// 홈 카드 중 실제 데이터로 바뀌는 부분: 승인함 · 오늘의 작업대 (시안 마크업 그대로)
import { useState } from 'react';
import { useTasks } from '../workplace/use-tasks';
import { TaskPreview, useRecentRuns } from '../approval/preview';
import { Toast, useToast } from '../common/toast';
import type { ContentTask } from '../../lib/types';

const STATUS: Record<string, string> = { idea: '아이디어', make: '지금', appr: '승인 대기', sched: '예약', done: '완료' };

export function HomeApproval() {
  const { tasks, update } = useTasks();
  const runs = useRecentRuns();
  const [open, setOpen] = useState(false);
  const { toast, show, clear } = useToast();
  const items = tasks.filter(t => t.status === 'appr');
  const first = items[0];
  const approve = (t: ContentTask) => {
    const prev = t.status;
    update(t.id, { status: 'sched' }); setOpen(false);
    show({ text: '승인했어요 · 예약됨', undo: () => update(t.id, { status: prev }) });
  };
  return (
    <article id="approval" className="myai-glass myai-approval">
      <div className="myai-head"><span className="myai-icon">✓</span><h2>승인함</h2><span className="myai-pill myai-count">게시 {items.length}건</span></div>
      {first ? <div className="myai-inset"><small>{first.skill} · {first.due ?? '일정 미정'}</small><p><strong>{first.title}</strong></p>
        {open && <TaskPreview task={first} runs={runs} />}
        <div className="myai-actions"><a className="myai-button" href="/approval">전체 보기</a><button className="myai-button" aria-expanded={open} onClick={() => setOpen(o => !o)}>{open ? '접기' : '미리 보기'}</button><button className="myai-button myai-primary" onClick={() => approve(first)}>승인 · 예약</button></div></div>
        : <div className="myai-inset"><small>확인할 게 없어요</small><p><strong>AI 팀이 이번 주 작업을 만드는 중이에요.</strong></p><div className="myai-actions"><a className="myai-button" href="/workplace">작업대 보기</a></div></div>}
      <Toast toast={toast} onClose={clear} />
    </article>
  );
}

export function HomeWorkplace() {
  const { tasks } = useTasks();
  const pick = ['done', 'appr', 'sched'].map(s => tasks.find(t => t.status === s)).filter(Boolean).slice(0, 3);
  return (
    <ul className="myai-list">{pick.map(t => <li key={t!.id}><small>{t!.status === 'sched' ? (t!.due ?? '예약') : STATUS[t!.status]}</small>{t!.title}</li>)}</ul>
  );
}
