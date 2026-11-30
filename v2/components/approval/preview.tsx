'use client';
// 승인 전 미리 보기: 나갈 내용(제목·채널·스킬·예약 시간 + 최근 초안 앞부분) · 규칙 후보(피드백 → 규칙 → 이유) · 보류 이유 입력
import { useEffect, useState } from 'react';
import { SKILLS } from '../../lib/ai/skills';
import { listRuns } from '../../lib/repo';
import type { ContentTask, RuleCandidate, SkillRun } from '../../lib/types';

/** 최근 실행 기록 (myai:data 때마다 다시 읽음) */
export function useRecentRuns() {
  const [runs, setRuns] = useState<SkillRun[]>([]);
  useEffect(() => {
    const load = () => { listRuns(undefined, 50).then(setRuns).catch(() => {}); };
    load(); window.addEventListener('myai:data', load);
    return () => window.removeEventListener('myai:data', load);
  }, []);
  return runs;
}

/** 작업과 맞는 실행 결과 찾기: 스킬 이름이 같고, 제목의 따옴표 속 말이 결과에 있으면 그것, 아니면 그 스킬의 최근 결과 */
export function findRun(task: ContentTask, runs: SkillRun[]): { run: SkillRun; exact: boolean } | null {
  const skill = SKILLS.find(s => s.name === task.skill || task.skill.includes(s.name) || s.name.includes(task.skill));
  if (!skill) return null;
  const mine = runs.filter(r => r.skillId === skill.id);
  if (!mine.length) return null;
  const key = task.title.match(/["“'‘](.+?)["”'’]/)?.[1]?.trim();
  const hit = key ? mine.find(r => r.output.includes(key)) : undefined;
  return hit ? { run: hit, exact: true } : { run: mine[0], exact: false };
}

export function TaskPreview({ task, runs }: { task: ContentTask; runs: SkillRun[] }) {
  const found = findRun(task, runs);
  const skillId = SKILLS.find(s => s.name === task.skill)?.id;
  const head = found?.run.output.split('\n').filter(l => l.trim()).slice(0, 6) ?? [];
  return (
    <div className="x-prev">
      <dl className="x-prev-meta">
        <div><dt>제목</dt><dd>{task.title}</dd></div>
        <div><dt>채널</dt><dd>{task.channel || '미정'}</dd></div>
        <div><dt>스킬</dt><dd>{task.skill || '미정'}</dd></div>
        <div><dt>예약</dt><dd>{task.due ?? '일정 미정'}</dd></div>
      </dl>
      {found ? <>
        <small className="x-src">{found.exact ? '나갈 초안 · 앞부분' : '이 스킬의 최근 초안 · 이 작업과 다를 수 있어요'}</small>
        <div className="x-prev-body">{head.map((l, i) => <p key={i}>{l}</p>)}</div>
        <a className="x-src" href={`/skills${skillId ? `?skill=${skillId}` : ''}`}>전체는 My Skills 실행 기록에서 볼 수 있어요 →</a>
      </> : <p className="x-src">초안은 <a href={`/skills${skillId ? `?skill=${skillId}` : ''}`}>My Skills 실행 기록</a>에서 볼 수 있어요.</p>}
    </div>
  );
}

export function CandidatePreview({ c }: { c: RuleCandidate }) {
  return (
    <div className="x-prev">
      <dl className="x-prev-meta">
        <div><dt>피드백</dt><dd>&quot;{c.feedback}&quot;</dd></div>
        <div><dt>규칙</dt><dd>{c.text}</dd></div>
        <div><dt>이유</dt><dd>{c.reason || '—'}</dd></div>
        <div><dt>적용</dt><dd>{SKILLS.find(s => s.id === c.skillId)?.name ?? c.skillId} · 다음 실행부터</dd></div>
      </dl>
    </div>
  );
}

const CHIPS = ['너무 광고 같아요', '사실 확인 필요', '나중에'];

/** 보류 이유 입력 (선택) + 빠른 칩 → 확인 */
export function HoldForm({ onConfirm, onCancel }: { onConfirm: (reason: string) => void; onCancel: () => void }) {
  const [reason, setReason] = useState('');
  return (
    <form className="x-hold" onSubmit={e => { e.preventDefault(); onConfirm(reason.trim()); }}>
      <input aria-label="보류 이유" placeholder="보류 이유 (선택)" value={reason} onChange={e => setReason(e.target.value)} autoFocus />
      <div className="x-hold-chips">{CHIPS.map(ch => <button key={ch} type="button" className={`myai-pill x-chip${reason === ch ? ' on' : ''}`} aria-pressed={reason === ch} onClick={() => setReason(ch)}>{ch}</button>)}</div>
      <div className="myai-actions"><button type="button" className="myai-button" onClick={onCancel}>취소</button><button type="submit" className="myai-button myai-primary">보류하기</button></div>
    </form>
  );
}
