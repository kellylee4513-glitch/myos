'use client';
// design/package-v5 #workplacep 시안: 승인 알림 → AI 조직도/사무실 → 이번 주 일정 보드
import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { TaskBoard } from './task-board';
import { useTasks } from './use-tasks';

export function WorkplaceView() {
  const root = useRef<HTMLElement>(null);
  const router = useRouter();
  const { tasks, update } = useTasks();
  const approvals = tasks.filter(t => t.status === 'appr').length;

  // 조직도/사무실 탭, 방 선택 → 아래 상세 (시안 스크립트를 그대로 옮김)
  useEffect(() => {
    const el = root.current!;
    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      const tog = t.closest('.g-tog button') as HTMLElement | null;
      if (tog) {
        el.querySelectorAll('.g-tog button').forEach(x => x.classList.toggle('on', x === tog));
        (el.querySelector('.g-org') as HTMLElement).hidden = tog.dataset.gv !== 'org';
        (el.querySelector('.o-scene') as HTMLElement).hidden = tog.dataset.gv !== 'office';
        el.querySelectorAll<HTMLElement>('.o-band').forEach(b => { b.hidden = tog.dataset.gv !== 'office'; });
        return;
      }
      const r = t.closest('.o-room,.g-node,.o-band') as HTMLElement | null;
      if (!r) return;
      if (r.hasAttribute('data-go-approve') && r.getAttribute('aria-pressed') === 'true') { router.push('/approval'); return; }
      el.querySelectorAll('.o-room,.g-node,.o-band').forEach(x => x.setAttribute('aria-pressed', String(x === r)));
      for (const k of ['title', 'role', 'tool', 'state']) el.querySelector('#o-' + k)!.textContent = r.dataset[k] ?? '';
      el.querySelector('#o-text')!.textContent = r.dataset.detail ?? '';
    };
    el.addEventListener('click', onClick);
    return () => el.removeEventListener('click', onClick);
  }, [router]);

  return (
<section id="workplacep" className="myai-page" ref={root}>
    <header className="myai-welcome"><h1>My Workplace</h1><p>무기로 만들고 · 승인하고 · 발행하는 오늘의 작업대예요.</p></header>
    <a className="o-notice" href="/approval"><svg viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20a2 2 0 0 0 4 0" /></svg><b>대표님 확인 필요 <em>{approvals}건</em></b><span className="o-open">승인함 열기 ›</span></a>
    <article className="myai-glass o-card"><div className="myai-head"><span className="myai-icon"><svg viewBox="0 0 24 24" className="o-hic"><path d="M6 3h8l4 4v14H6z" /><path d="M9 12h6M9 16h4" /></svg></span><h2>투운사 PDF 홍보 주간</h2><div className="t-tabs g-tog" style={{marginLeft:'auto'}}><button className="on" data-gv="office">사무실</button><button data-gv="org">조직도</button></div></div>
      <div className="g-org" hidden aria-label="AI 조직도">
        <div className="g-row"><button className="g-node ceo" aria-pressed="false" data-title="대표실 · 2건 대기" data-role="최종 승인" data-tool="사람 (대표님)" data-state="2건 대기" data-detail="블로그 초안과 후기 요청 DM을 확인해 주세요. 승인한 것만 발행돼요." data-go-approve><span className="g-ic"><svg viewBox="0 0 24 24"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" /></svg></span><span className="g-tx"><b>대표실</b><small>나 · 최종 승인</small></span><em className="g-st appr"><i></i>2건 대기</em></button></div><div className="g-v"></div>
        <div className="g-row"><button className="g-node sec" aria-pressed="false" data-title="비서실 · 보고 3건" data-role="총괄 · 업무 배분" data-tool="MYAI" data-state="보고 3건" data-detail="이번 주 홍보 계획을 다섯 팀에 나눠 주고, 끝난 일을 대표실에 보고해요."><span className="g-ic"><img src="/assets/orb.webp" alt="" /></span><span className="g-tx"><b>비서실</b><small>MYAI 총괄 · 일 나눠 주기 · 보고</small></span><em className="g-st done"><i></i>보고 3건</em></button></div><div className="g-v"></div>
        <div className="g-bus"></div>
        <div className="g-teams"><button className="g-node done" aria-pressed="false" data-title="진단팀 · 완료" data-role="진단" data-tool="Uplika (샘플 배정)" data-state="완료" data-detail="지난주 콘텐츠 성과를 확인했어요. 이번 주 영상이 부족해요."><span className="g-ic"><img src="/apps/icon-uplika.png" alt="" /></span><span className="g-tx"><b>진단팀</b><small>성과·키워드 진단</small></span><em className="g-st done"><i></i>완료</em></button><button className="g-node done" aria-pressed="false" data-title="기획팀 · 완료" data-role="기획" data-tool="ChatGPT (샘플 배정)" data-state="완료" data-detail="블로그와 릴스 홍보 방향, 콘티 3개를 정리했어요."><span className="g-ic"><img src="/apps/icon-chatgpt.png" alt="" /></span><span className="g-tx"><b>기획팀</b><small>콘티 3개</small></span><em className="g-st done"><i></i>완료</em></button><button className="g-node now" aria-pressed="true" data-title="제작팀 · 작업 중" data-role="제작" data-tool="Higgsfield · CapCut (샘플 배정)" data-state="작업 중" data-detail="블로그 초안과 릴스 대본을 준비 중이에요. 규칙 5개 적용."><span className="g-ic"><img src="/apps/icon-higgsfield.png" alt="" /><img src="/apps/icon-capcut.png" alt="" /></span><span className="g-tx"><b>제작팀</b><small>블로그 · 릴스</small></span><em className="g-st now"><svg className="o-spin" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" opacity=".25" /><path d="M12 3a9 9 0 0 1 9 9" /></svg>작업 중</em></button><button className="g-node wait" aria-pressed="false" data-title="발행팀 · 예약 대기" data-role="발행" data-tool="Uplika 예약 발행 (샘플 배정)" data-state="예약 대기" data-detail="대표님 승인 후 예약 발행으로 넘어가요."><span className="g-ic"><img src="/apps/icon-uplika.png" alt="" /></span><span className="g-tx"><b>발행팀</b><small>인스타 · 블로그 예약</small></span><em className="g-st wait"><i></i>예약 대기</em></button><button className="g-node wait" aria-pressed="false" data-title="고객팀 · 대기" data-role="고객 응대 · 후기" data-tool="도구 미정" data-state="대기" data-detail="후기 요청 DM 초안이 대표실 승인을 기다려요."><span className="g-ic"><svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z" /></svg></span><span className="g-tx"><b>고객팀</b><small>후기 요청 DM 12명</small></span><em className="g-st wait"><i></i>대기</em></button></div>
        <div className="g-bus up"></div>
        <div className="g-row"><button className="g-node lib" aria-pressed="false" data-title="자료실 · 사업 기억 72%" data-role="모든 팀이 쓰는 기억" data-tool="MYAI 사업 기억" data-state="72% 채움" data-detail="브랜드·말투·상품·고객 정보를 다섯 팀이 함께 써요. 고객 정보를 채우면 결과가 더 좋아져요."><span className="g-ic"><svg viewBox="0 0 24 24"><path d="M5 4h4v16H5zM10 4h4v16h-4zM15.5 4.5l3.8 1-3.6 15-3.8-1z" /></svg></span><span className="g-tx"><b>자료실</b><small>사업 기억 · 모든 팀이 함께 써요</small></span><span className="g-mem"><span>브랜드 95%</span><span>말투 80%</span><span>상품 85%</span><span className="low">고객 40%</span></span><em className="g-st done"><i></i>72%</em></button></div>
      </div>
      <button className="o-band sec" aria-pressed="false" data-title="비서실 · 보고 3건" data-role="총괄 · 업무 배분" data-tool="MYAI" data-state="보고 3건" data-detail="이번 주 홍보 계획을 팀에 나눠 주고, 끝난 일을 대표실에 보고해요."><img src="/assets/orb.webp" alt="" /><b>비서실</b><span>MYAI 총괄 · 이번 주 일 5개를 팀에 나눠 줬어요</span><em className="g-st done"><i></i>보고 3건</em></button><div className="o-scene" aria-label="AI 사무실"><img className="o-bg" src="/assets/workplace/office-background.webp" alt="" /><button className="o-room done" style={{'--x':'22%','--y':'26%'} as React.CSSProperties} aria-pressed="false" data-title="진단팀 · 완료" data-role="진단" data-tool="Uplika (샘플 배정)" data-state="완료" data-detail="지난주 콘텐츠 성과를 확인했어요. 이번 주 영상이 부족해요."><span className="o-lab"><span className="o-ics"><img src="/apps/icon-uplika.png" alt="" /></span><span className="o-nm">진단팀</span><em className="o-st"><i></i>완료</em></span></button><button className="o-room done" style={{'--x':'46%','--y':'15%'} as React.CSSProperties} aria-pressed="false" data-title="기획팀 · 완료" data-role="기획" data-tool="ChatGPT (샘플 배정)" data-state="완료" data-detail="블로그와 릴스 홍보 방향, 콘티 3개를 정리했어요."><span className="o-lab"><span className="o-ics"><img src="/apps/icon-chatgpt.png" alt="" /></span><span className="o-nm">기획팀</span><em className="o-st"><i></i>완료</em></span></button><button className="o-room now" style={{'--x':'74%','--y':'25%'} as React.CSSProperties} aria-pressed="false" data-title="제작팀 · 작업 중" data-role="제작" data-tool="Higgsfield · CapCut (샘플 배정)" data-state="작업 중" data-detail="블로그 초안과 릴스 대본을 준비 중이에요. 규칙 5개 적용."><span className="o-lab"><span className="o-ics"><img src="/apps/icon-higgsfield.png" alt="" /><img src="/apps/icon-capcut.png" alt="" /></span><span className="o-nm">제작팀</span><em className="o-st"><svg className="o-spin" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" opacity=".25" /><path d="M12 3a9 9 0 0 1 9 9" /></svg>작업 중</em></span></button><button className="o-room appr ceo" style={{'--x':'46%','--y':'50%'} as React.CSSProperties} aria-pressed="true" data-title="대표실 · 2건 대기" data-role="최종 승인" data-tool="사람 (대표님)" data-state="2건 대기" data-detail="블로그 초안과 후기 요청 DM을 확인해 주세요. 승인한 것만 발행돼요. 한 번 더 누르면 승인함으로 가요." data-go-approve><span className="o-lab"><span className="o-nm">👑 대표실</span><em className="o-st"><i></i>2건 대기</em></span></button><button className="o-room wait" style={{'--x':'76%','--y':'55%'} as React.CSSProperties} aria-pressed="false" data-title="발행팀 · 예약 대기" data-role="발행" data-tool="Uplika 예약 발행 (샘플 배정)" data-state="예약 대기" data-detail="대표님 승인 후 실제 발행 서비스로 넘어가요."><span className="o-lab"><span className="o-ics"><img src="/apps/icon-uplika.png" alt="" /></span><span className="o-nm">발행팀</span><em className="o-st"><i></i>예약 대기</em></span></button></div>
      <button className="o-band lib" aria-pressed="false" data-title="자료실 · 사업 기억 72%" data-role="모든 팀이 쓰는 기억" data-tool="MYAI 사업 기억" data-state="72% 채움" data-detail="브랜드·말투·상품·고객 정보를 모든 팀이 함께 써요. 고객 정보를 채우면 결과가 더 좋아져요."><b>📚 자료실</b><span>사업 기억 · 브랜드 95 · 말투 80 · 상품 85 · <em className="low">고객 40</em></span><em className="g-st done"><i></i>72%</em></button><section className="o-detail" aria-live="polite"><div><h3 id="o-title">대표실 · 2건 대기</h3><p id="o-text">블로그 초안과 후기 요청 DM을 확인해 주세요. 승인한 것만 발행돼요. 한 번 더 누르면 승인함으로 가요.</p></div>
        <dl><dt>역할</dt><dd id="o-role">최종 승인</dd><dt>도구</dt><dd id="o-tool">사람 (대표님)</dd><dt>상태</dt><dd id="o-state">2건 대기</dd></dl></section>
    </article>
    
    <TaskBoard tasks={tasks} onUpdate={update} />
    <p className="o-note">방별 도구 배정과 상태는 예시예요. 방마다 실제로 실행한 앱의 배너가 붙어요.</p>
  </section>
  );
}
