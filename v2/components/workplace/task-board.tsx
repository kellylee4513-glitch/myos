'use client';
// 이번 주 일정: 노션 Creator's Companion식 보드 · 목록 · 캘린더 + 사이드 보기 (design/package-v5 시안)
import { useEffect, useRef, useState } from 'react';
import type { ContentTask, TaskStatus } from '../../lib/types';
import { addTask } from '../../lib/repo';

const S: Record<TaskStatus, string> = { idea: '아이디어', make: '만드는 중', appr: '승인 대기', sched: '예약됨', done: '게시됨' };
const BOARD: TaskStatus[] = ['idea', 'make', 'appr', 'sched', 'done'];
const LIST: TaskStatus[] = ['appr', 'make', 'sched', 'idea', 'done'];
// 캘린더는 샘플 주간이다. 실제 오늘 날짜가 이 안에 있을 때만 '오늘'로 표시한다.
const DAYS = ['월 24', '화 25', '수 26', '목 27', '금 28', '토 29', '일 30'];
const CHANNELS = ['전체', '인스타', '블로그', 'DM', '스마트스토어'];
const WEEK = '일월화수목금토';
function isRealToday(d: string) {
  const now = new Date();
  return WEEK[now.getDay()] === d.slice(0, 1) && String(now.getDate()) === d.slice(2);
}
const dueText = (t: ContentTask) => {
  if (t.status === 'idea' && (!t.due || t.due === '아이디어')) return '게시일: 정하지 않음';
  const due = t.due ?? '';
  const m = due.match(/^(\S \d+) · 오늘$/);
  return m && !isRealToday(m[1]) ? m[1] : due;
};
// 작업의 스킬 이름 → 스킬 화면 id (lib/ai/skills.ts)
function skillId(t: ContentTask) {
  const k = t.skill || t.channel;
  if (k.includes('블로그')) return 'blog';
  if (k.includes('릴스')) return 'reels';
  if (k.includes('DM')) return 'review-dm';
  return '';
}
const skillHref = (t: ContentTask) => {
  const id = skillId(t);
  const q = new URLSearchParams(id ? { skill: id, topic: t.title } : { topic: t.title });
  return '/skills?' + q.toString();
};
const repeatKey = (id: string) => 'myai.v3.ui.repeat.' + id;
const openKeys = (open: () => void) => (e: React.KeyboardEvent) => {
  if (e.target !== e.currentTarget) return;
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
};

function Icon({ t }: { t: ContentTask }) {
  const p = { viewBox: '0 0 24 24' };
  if (t.status === 'idea') return <svg {...p}><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" /></svg>;
  if (t.channel === '블로그') return <svg {...p}><path d="M5 4h10l4 4v12H5z" /><path d="M9 12h6M9 16h4" /></svg>;
  if (t.channel === 'DM') return <svg {...p}><path d="M4 5h16v11H9l-5 4z" /></svg>;
  if (t.skill.includes('카드')) return <svg {...p}><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M4 15l5-4 4 3 3-2 4 3" /></svg>;
  if (t.channel === '스마트스토어') return <svg {...p}><path d="M5 8h14l-1 12H6z" /><path d="M9 8a3 3 0 0 1 6 0" /></svg>;
  return <svg {...p}><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M10 9.5v5l4-2.5z" /></svg>;
}

export function TaskBoard({ tasks, onUpdate, onAdded }: { tasks: ContentTask[]; onUpdate: (id: string, patch: Partial<ContentTask>) => void; onAdded?: () => void }) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ title: '', channel: '인스타' });
  const submit = async (e: React.FormEvent) => { e.preventDefault(); if (!draft.title.trim()) return; await addTask({ title: draft.title.trim(), channel: draft.channel, skill: '', status: 'idea', due: '아이디어' }); setDraft({ title: '', channel: draft.channel }); setAdding(false); onAdded?.(); window.dispatchEvent(new Event('myai:data')); };
  const [view, setView] = useState<'board' | 'list' | 'cal'>('board');
  const [ch, setCh] = useState('전체');
  const [peek, setPeek] = useState<string | null>(null);
  const shown = tasks.filter(t => ch === '전체' || t.channel === ch);
  const sel = tasks.find(t => t.id === peek);
  const peekRef = useRef<HTMLElement>(null);
  const [repeat, setRepeat] = useState(false);
  useEffect(() => {
    if (!peek) return;
    try { setRepeat(localStorage.getItem(repeatKey(peek)) === '1'); } catch { setRepeat(false); }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPeek(null); };
    const onDown = (e: PointerEvent) => {
      const el = e.target as Element | null;
      if (!el || peekRef.current?.contains(el) || el.closest('[data-peek]')) return;
      setPeek(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown); };
  }, [peek]);
  const toggleRepeat = () => {
    if (!sel) return;
    const next = !repeat;
    setRepeat(next);
    try { if (next) localStorage.setItem(repeatKey(sel.id), '1'); else localStorage.removeItem(repeatKey(sel.id)); } catch { /* 저장 못 해도 화면은 바뀐다 */ }
  };
  const open = (id: string) => ({ 'data-peek': '', role: 'button', tabIndex: 0, onClick: () => setPeek(id), onKeyDown: openKeys(() => setPeek(id)) });
  const today = DAYS.find(isRealToday);

  const action = (t: ContentTask) => {
    if (t.status === 'appr') return <button className="myai-button myai-primary" onClick={e => { e.stopPropagation(); onUpdate(t.id, { status: 'sched' }); }}>승인</button>;
    if (t.status === 'make') return <span className="t-prog"><b style={{ width: `${t.progress ?? 0}%` }} /></span>;
    if (t.status === 'idea') return <button className="myai-button" onClick={e => { e.stopPropagation(); onUpdate(t.id, { status: 'make', progress: 10 }); }}>만들기</button>;
    if (t.status === 'sched') return <button className="myai-button" onClick={e => { e.stopPropagation(); onUpdate(t.id, { status: 'done', posted: 'as_is' }); }}>게시했어요</button>;
    return <button className="myai-button t-posted" disabled>✓ 게시함</button>;
  };

  return (
    <>
      <h3 className="w-sub">콘텐츠 보드</h3>
      <div className="t-bar2">
        <div className="t-tabs" role="tablist">
          {(['board', 'list', 'cal'] as const).map(v => <button key={v} role="tab" aria-selected={view === v} className={view === v ? 'on' : ''} onClick={() => setView(v)}>{{ board: '보드', list: '목록', cal: '캘린더' }[v]}</button>)}
        </div>
        <div className="t-filter">{CHANNELS.map(c => <span key={c} role="button" tabIndex={0} aria-pressed={ch === c} className={ch === c ? 'on' : ''} onClick={() => setCh(c)} onKeyDown={openKeys(() => setCh(c))}>{c}</span>)}</div>
        <button className="myai-button myai-primary" style={{ marginLeft: 'auto' }} onClick={() => setAdding(a => !a)}>＋ 새 콘텐츠</button>
      </div>
      {adding && <form className="myai-command" onSubmit={submit} style={{ marginBottom: 10 }}>
        <select className="t-chsel" aria-label="채널" value={draft.channel} onChange={e => setDraft({ ...draft, channel: e.target.value })}>{CHANNELS.slice(1).map(c => <option key={c}>{c}</option>)}</select>
        <input autoFocus aria-label="새 콘텐츠 제목" placeholder="예: 시험 D-14 공부법 릴스" value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} />
        <button type="submit" aria-label="아이디어로 추가">↑</button></form>}

      {view === 'board' && <div className="t-view t-board">
        {BOARD.map(s => {
          const rs = shown.filter(t => t.status === s);
          return <div key={s} className={`t-col ${s}`}><div className="t-ch2"><span className="t-dot" />{S[s]}<em>{rs.length}</em></div>
            {rs.map(t => <div key={t.id} className={`t-card ${t.status}${peek === t.id ? ' sel' : ''}`} {...open(t.id)} aria-label={`${t.title} 자세히 보기`}>
              <div className="t-ct"><span className="t-ic"><Icon t={t} /></span><span className="t-ch">{t.channel}</span></div>
              <b>{t.title}</b><small>{t.skill || '스킬: 정하지 않음'}</small>
              <div className="t-cf"><span className="t-date">{dueText(t)}</span>{(s === 'appr' || s === 'make' || s === 'idea') && action(t)}</div>
            </div>)}
            {s === 'idea' && <button className="t-addc" onClick={() => setAdding(true)}>＋ 아이디어 기록</button>}
          </div>;
        })}
      </div>}

      {view === 'list' && <div className="t-view">
        {LIST.map(s => {
          const rs = shown.filter(t => t.status === s);
          return [<div key={s} className={`t-group ${s}`}><span className="t-dot" />{S[s]} <em>{rs.length}</em></div>,
            ...rs.map(t => <div key={t.id} className={`t-row ${t.status}`} {...open(t.id)}><span className="t-dot" /><span className="t-ic"><Icon t={t} /></span><b>{t.title}</b><span className="t-skill">{t.skill || '스킬: 정하지 않음'}</span><span className="t-ch">{t.channel}</span><span className="t-date">{dueText(t)}</span><span className="t-act">{action(t)}</span></div>)];
        })}
      </div>}

      {view === 'cal' && <p className="x-src t-sample">샘플 주간이에요 · 예시 일정이라 실제 날짜와 달라요.</p>}
      {view === 'cal' && <div className="t-view t-cal">
        {DAYS.map(d => {
          const isToday = d === today;
          return <div key={d} className={`t-day${isToday ? ' today' : ''}`}><span>{d}{isToday ? ' · 오늘' : ''}</span>
            {shown.filter(t => t.due?.startsWith(d.slice(0, 1) + ' ' + d.slice(2))).map(t => <p key={t.id} className={t.status} {...open(t.id)}><span className="t-ic"><Icon t={t} /></span><b>{t.title}</b><small>{S[t.status]}</small></p>)}
          </div>;
        })}
      </div>}

      {sel && <aside ref={peekRef} className="t-peek" aria-label={sel.title}>
        <div className="t-pk-top"><button type="button" className="t-pk-x" onClick={() => setPeek(null)} aria-label="닫기">→|</button><small>사이드 보기 · Esc로 닫기</small></div>
        <div className="t-ic t-pk-ic"><Icon t={sel} /></div><h3>{sel.title}</h3>
        <dl className="t-props"><dt>상태</dt><dd><span className={`t-pill ${sel.status}`}><span className="t-dot" />{S[sel.status]}</span></dd><dt>채널</dt><dd>{sel.channel}</dd><dt>스킬</dt><dd>{sel.skill ? <a href={skillHref(sel)}>✎ {sel.skill}</a> : '정하지 않음'}</dd><dt>게시일</dt><dd>{sel.status === 'idea' ? '정하지 않음' : dueText(sel)}</dd>
          <dt>매주 반복</dt><dd><button type="button" role="switch" aria-checked={repeat} aria-label="매주 반복" className={`t-tog${repeat ? ' on' : ''}`} onClick={toggleRepeat}><i /></button> {repeat ? '매주 월요일 새 초안을 만들어요' : '꺼짐'}</dd></dl>
        <div className="t-pk-act">
          {sel.status === 'appr' && <><button className="myai-button" onClick={() => onUpdate(sel.id, { status: 'make' })}>보류 · 이유 남기기</button><button className="myai-button myai-primary" onClick={() => onUpdate(sel.id, { status: 'sched' })}>승인하고 예약</button></>}
          {sel.status === 'sched' && <><button className="myai-button" onClick={() => onUpdate(sel.id, { status: 'done', posted: 'edited' })}>고쳐서 게시했어요</button><button className="myai-button myai-primary" onClick={() => onUpdate(sel.id, { status: 'done', posted: 'as_is' })}>그대로 게시했어요</button></>}
          {sel.status === 'done' && <button className="myai-button t-posted" disabled>✓ 게시 기록됨</button>}
          {(sel.status === 'idea' || sel.status === 'make') && <a className="myai-button myai-primary" href={skillHref(sel)}>스킬로 만들기</a>}
        </div>
        <p className="t-pk-foot">게시 후 <b>&quot;게시했어요&quot;</b>를 누르면 이번 주 게시 기록에 남아요.</p>
      </aside>}
    </>
  );
}
