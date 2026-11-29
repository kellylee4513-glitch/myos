'use client';
// Workplace: 승인 알림 → 3D 사무실/조직도 (zip 60d8dfb1 시안) → 이번 주 일정 → 콘텐츠 보드
import { Office3D } from './office-3d';
import { TaskBoard } from './task-board';
import { useTasks } from './use-tasks';

export function WorkplaceView() {
  const { tasks, update } = useTasks();
  const approvals = tasks.filter(t => t.status === 'appr').length;
  return (
<section id="workplacep" className="myai-page">
    <header className="myai-welcome"><h1>My Workplace</h1><p>무기로 만들고 · 승인하고 · 발행하는 오늘의 작업대예요.</p></header>
    <a className="o-notice" href="/approval"><svg viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20a2 2 0 0 0 4 0" /></svg><b>대표님 확인 필요 <em>{approvals}건</em></b><span className="o-open">승인함 열기 ›</span></a>
    <Office3D tasks={tasks} />
    <TaskBoard tasks={tasks} onUpdate={update} />
    <p className="o-note">방별 도구 배정과 상태는 예시예요. 방마다 실제로 실행한 앱의 배너가 붙어요.</p>
  </section>
  );
}
