'use client';
// Workplace 3D 사무실 (ChatGPT zip 60d8dfb1 + 다듬은 시안). 팀 방은 최대 8개, 자리(slot) 고정.
// 대표실 배지·이번 주 일정은 실제 작업 데이터, 팀은 lib/repo(Supabase 또는 이 브라우저)에 저장한다.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ContentTask, TeamApp, TeamStatus, WorkplaceTeam } from '../../lib/types';
import { SAMPLE_TEAMS, TEAM_LIMIT, TEAM_SLOTS } from '../../lib/samples';
import { deleteTeam, listTeams, saveTeam } from '../../lib/repo';

const APPS: Record<TeamApp, { icon: string; image?: string }> = {
  Claude: { icon: '✳' },
  Higgsfield: { icon: '◈', image: '/apps/icon-higgsfield.png' },
  MYAI: { icon: '✦' },
};
const STATUSES: TeamStatus[] = ['대기', '작업 중', '완료', '예약 대기'];
// 자료실 수치: 사이드바 "사업 기억 72%"와 같은 시안 값
const SCORES = ['브랜드 95%', '말투 80%', '상품 85%', '고객 40%'];

type RoomProps = { kind?: string; name: string; status?: string; icon: string; image?: string; slot?: string; robot?: boolean; onClick: () => void; children?: React.ReactNode };
function Room({ kind = '', name, status = '', icon, image, slot, robot, onClick, children }: RoomProps) {
  return (
    <button type="button" className={'room ' + kind} data-slot={slot} onClick={onClick}>
      <span className="label">
        {image ? <img className="icon" src={image} alt="" /> : <span className="icon">{icon}</span>}
        <strong>{name}</strong>
        <span className="state" data-s={status}>{status}</span>
      </span>
      {robot && <img className="team-robot" src="/assets/workplace/robot.webp" alt="" />}
      {children}
    </button>
  );
}

export function Office3D({ tasks }: { tasks: ContentTask[] }) {
  const router = useRouter();
  const [teams, setTeams] = useState<WorkplaceTeam[]>(SAMPLE_TEAMS);
  const [mode, setMode] = useState<'office' | 'org'>('office');
  const [detail, setDetail] = useState('방을 선택하면 작업을 확인하고 팀 설정을 바꿀 수 있어요.');
  const [editing, setEditing] = useState<{ team?: WorkplaceTeam; slot?: WorkplaceTeam['slot'] } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  const [flash, setFlash] = useState(0);
  // 방을 누르면 아래 안내 줄을 화면 안으로 가져오고 잠깐 빛나게 한다 (화면이 낮으면 안 보여서)
  const show = useCallback((msg: string) => { setDetail(msg); setFlash(n => n + 1); }, []);
  useEffect(() => {
    const el = detailRef.current;
    if (!flash || !el) return;
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  }, [flash]);

  const reload = useCallback(() => { listTeams().then(setTeams).catch(() => {}); }, []);
  useEffect(() => { reload(); }, [reload]);
  useEffect(() => { if (editing) dialog.current?.showModal(); else dialog.current?.close(); }, [editing]);

  const appr = tasks.filter(t => t.status === 'appr');
  const pick = (s: ContentTask['status']) => tasks.find(t => t.status === s);
  const schedule = [['만드는 중', pick('make')], ['승인 대기', pick('appr')], ['예약 대기', pick('sched')]] as const;

  const vacant = TEAM_SLOTS.filter(s => !teams.some(t => t.slot === s));
  const full = teams.length >= TEAM_LIMIT;

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get('name') ?? '').trim();
    if (!name || !editing) return;
    const base = { name, app: f.get('app') as TeamApp, status: f.get('status') as TeamStatus };
    try {
      if (editing.team) await saveTeam({ ...editing.team, ...base });
      else {
        const slot = editing.slot ?? vacant[0];
        if (!slot || full) return;
        await saveTeam({ ...base, note: '', slot });
      }
      setEditing(null); reload();
    } catch (err) { show((err as Error).message); setEditing(null); }
  };
  const onRemove = async () => {
    const t = editing?.team;
    if (!t || !confirm(`‘${t.name}’ 방을 삭제할까요?`)) return;
    try { await deleteTeam(t.id); } catch (err) { show((err as Error).message); }
    setEditing(null); reload();
  };

  const ceo = <Room kind="ceo" name="대표실" status={`${appr.length}건 대기`} icon="♕" onClick={() => {
    if (detail.startsWith('승인 대기')) { router.push('/approval'); return; }
    show(appr.length ? `승인 대기 ${appr.length}건 · ${appr.map(t => t.title).join(' · ')} · 한 번 더 누르면 승인함으로 가요.` : '승인 대기 0건 · 지금은 확인할 게 없어요.');
  }} />;
  const sec = <Room kind="secretary" name="비서실" status="운영 중" icon="✦" onClick={() => show('비서실 · 팀별 작업 현황을 확인해요.')} />;
  const teamRooms = teams.map(t => {
    const app = APPS[t.app] ?? APPS.MYAI;
    return <Room key={t.id} kind={t.status === '작업 중' ? 'active' : ''} name={t.name} status={t.status} icon={app.icon} image={app.image} slot={t.slot} robot
      onClick={() => { setDetail([t.name, t.app, t.status, t.note].filter(Boolean).join(' · ')); setEditing({ team: t }); }} />;
  });

  return (
    <div className="w3d">
      <div className="w3d-top">
        <p className="w3d-flow"><b>업무 순서</b><span className="d">진단</span><i>→</i><span className="d">기획</span><i>→</i><span className="n">제작 중</span><i>→</i><span className="g">대표실 승인</span><i>→</i><span>발행</span></p>
        <button id="add" disabled={full} title={full ? '기존 팀을 정리한 뒤 추가할 수 있어요.' : ''} onClick={() => !full && setEditing({})}>
          {full ? `팀 방 ${TEAM_LIMIT}/${TEAM_LIMIT} · 최대` : `+ 팀 추가 · ${teams.length}/${TEAM_LIMIT}`}
        </button>
      </div>
      <section className="office">
        <div className="bar"><h2 className="sr-only">AI 사무실</h2>
          <div><button aria-pressed={mode === 'office'} onClick={() => setMode('office')}>사무실</button> <button aria-pressed={mode === 'org'} onClick={() => setMode('org')}>조직도</button></div></div>
        <div id="rooms" className={mode}>
          <div className="fixed">{ceo}{sec}</div>
          <div className="team-grid">
            {teamRooms}
            {vacant.map(s => <Room key={s} kind="vacant" name="빈 공간" icon="+" slot={s} onClick={() => setEditing({ slot: s })} />)}
          </div>
          <Room kind="library" name="공용 자료실" icon="▤" onClick={() => show('공용 자료실 · 고객 정보 채우기 · 현재 40%')}>
            <span className="scores">{SCORES.map(s => <span key={s}>{s}</span>)}</span>
          </Room>
        </div>
        <div className="mlist">{ceo}{sec}{teams.map((t, i) => <span key={t.id} style={{ display: 'contents' }}>{teamRooms[i]}</span>)}</div>
        <div id="detail" ref={detailRef} role="status">{detail}</div>
      </section>
      <section><h2 style={{ margin: '4px 0 10px' }}>이번 주 일정</h2>
        <div className="schedule">{schedule.map(([label, t]) => <div key={label}>{label}<br /><b>{t?.title ?? '없음'}</b></div>)}</div>
      </section>
      <dialog ref={dialog} className="w3d-dialog" aria-label="팀 방 설정" onClose={() => setEditing(null)}>
        {editing && <form method="dialog" onSubmit={onSubmit} key={editing.team?.id ?? editing.slot ?? 'new'}>
          <h2>팀 방 설정</h2>
          {editing.team ? <p className="w3d-doing"><b>하는 일</b> {editing.team.note || '아직 정한 일이 없어요.'} · {editing.team.status}</p>
            : <p className="w3d-doing">새 팀 방을 만들어요. 이름과 쓸 앱을 정해 주세요.</p>}
          <label>팀 이름 <input name="name" maxLength={18} required defaultValue={editing.team?.name ?? ''} /></label>
          <label>앱 <select name="app" defaultValue={editing.team?.app ?? 'MYAI'}>{(Object.keys(APPS) as TeamApp[]).map(a => <option key={a}>{a}</option>)}</select></label>
          <label>상태 <select name="status" defaultValue={editing.team?.status ?? '대기'}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></label>
          <div className="actions">
            {editing.team && <button id="remove" className="w3d-danger" type="button" onClick={onRemove}>팀 삭제</button>}
            <button type="button" onClick={() => setEditing(null)}>닫기</button>
            <button type="submit" className="w3d-save">저장</button>
          </div>
        </form>}
      </dialog>
    </div>
  );
}
