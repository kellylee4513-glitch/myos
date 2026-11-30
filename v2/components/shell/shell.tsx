'use client';
// 공통 화면 틀: 왼쪽 메뉴 · 상단 · 오른쪽 MYAI 비서 · 모바일 하단 탭 (design/package-v5 시안 그대로)
import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useShellData } from './use-shell-data';
import { assistantReply, quickRecord } from '../../lib/assistant/reply';

const NAV: Record<string, string> = { '/': 'home', '/memory': 'memory', '/approval': 'approval', '/workplace': 'workplacep', '/skills': 'skillsp', '/growth': 'growthp', '/explore': 'explore', '/settings': 'settings', '/pricing': 'pricing' };

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const { approvals, credits, demo } = useShellData();
  const [info, setInfo] = useState<string | null>(null);

  // 현재 메뉴 표시
  useEffect(() => {
    const cur = NAV[path] ?? NAV['/' + path.split('/')[1]];
    root.current?.querySelectorAll<HTMLElement>('[data-nav]').forEach(a => a.dataset.nav === cur ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    root.current?.querySelector('#assistant')?.classList.remove('is-open');
    window.scrollTo(0, 0);
  }, [path]);

  // 시안의 공통 동작: 링크 · 비서 열기 · 추천 질문 · 안내창 · 필터 · 가로 넘기기
  useEffect(() => {
    const el = root.current!;
    const say = (text: string) => {
      const m = el.querySelector('#chat-message') as HTMLElement | null;
      el.querySelector('#assistant')?.classList.add('is-open');
      if (!m) return;
      m.style.whiteSpace = 'pre-line'; m.textContent = '생각 중…';
      assistantReply(text).then(r => { m.textContent = r; }).catch(() => { m.textContent = '잠시 후 다시 물어봐 주세요.'; });
    };
    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      // 비서 창은 평소 닫혀 있다: 열린 상태에서 바깥을 누르면 닫는다
      const rail = el.querySelector('#assistant');
      if (rail?.classList.contains('is-open') && !t.closest('#assistant, [data-assistant], [data-prompt], [data-record], [data-chat]')) rail.classList.remove('is-open');
      const a = t.closest('a[href^="/"]') as HTMLAnchorElement | null;
      if (a && !e.metaKey && !e.ctrlKey && a.target !== '_blank') { e.preventDefault(); router.push(a.getAttribute('href')!); return; }
      const b = t.closest('button') as HTMLButtonElement | null;
      if (!b) return;
      if (b.hasAttribute('data-assistant')) el.querySelector('#assistant')?.classList.toggle('is-open');
      if (b.dataset.info) setInfo(b.dataset.info);
      if (b.dataset.prompt) say(b.dataset.prompt);
      if (b.dataset.go) router.push(b.dataset.go);
      if (b.hasAttribute('data-record')) { el.querySelector('#assistant')?.classList.add('is-open'); (el.querySelector('.myai-record textarea') as HTMLTextAreaElement | null)?.focus(); }
      if (b.hasAttribute('data-add')) { b.textContent = '내 무기에 추가됨'; b.disabled = true; }
      if (b.dataset.filter) {
        el.querySelectorAll('[data-filter]').forEach(i => i.setAttribute('aria-pressed', String(i === b)));
        el.querySelectorAll<HTMLElement>('[data-category]').forEach(card => { card.hidden = b.dataset.filter !== '추천' && !card.dataset.category!.split(' ').includes(b.dataset.filter!); });
      }
      if (b.classList.contains('a-nav')) { const r = b.parentElement?.querySelector('.a-rail') as HTMLElement | null; r?.scrollBy({ left: (b.classList.contains('r') ? 1 : -1) * r.clientWidth * .6, behavior: 'smooth' }); }
    };
    const onSubmit = (e: SubmitEvent) => {
      const f = e.target as HTMLFormElement;
      if (f.hasAttribute('data-chat')) { e.preventDefault(); const i = f.querySelector('input')!; if (i.value.trim()) say(i.value.trim()); f.reset(); }
      if (f.classList.contains('myai-record')) {
        e.preventDefault(); const v = f.querySelector('textarea')!.value.trim(); const s = el.querySelector('#record-status');
        if (v) quickRecord(v).then(k => { if (s) s.textContent = `사업 기억(${k})에 저장했어요.`; }).catch(() => { if (s) s.textContent = '저장하지 못했어요.'; });
        f.reset();
      }
    };
    el.addEventListener('click', onClick);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') el.querySelector('#assistant')?.classList.remove('is-open'); };
    window.addEventListener('keydown', onKey); el.addEventListener('submit', onSubmit);
    return () => { el.removeEventListener('click', onClick); window.removeEventListener('keydown', onKey); el.removeEventListener('submit', onSubmit); };
  }, [router]);

  return (
    <div className="myai-shell" ref={root}>
<aside className="myai-sidebar">
  <a className="myai-brand" href="/"><img src="/assets/star.webp" alt="" /><span><strong>MYAI OS</strong><small>내 사업 성장 AI</small></span></a>
  <nav aria-label="주 메뉴">
    <p className="myai-section-label">오늘</p>
    <a href="/" data-nav="home"><span className="myai-icon">⌂</span><span>홈<small>브리핑 · 오늘 할 일</small></span></a>
    <a href="/memory" data-nav="memory"><span className="myai-icon">◎</span><span>사업 기억<small>브랜드·말투·상품</small></span><span className="myai-pill myai-count">72%</span></a>
    <a href="/approval" data-nav="approval"><span className="myai-icon">✓</span><span>승인함<small>내가 확인할 것</small></span><span className="myai-count">{approvals}</span></a>
    <p className="myai-section-label">내 사업 공간</p>
    <a href="/workplace" data-nav="workplacep"><span className="myai-icon myai-blue">▣</span><span>My Workplace<small>오늘의 작업대</small></span></a>
    <a href="/skills" data-nav="skillsp"><span className="myai-icon myai-rose">✦</span><span>My Skills<small>내가 쓰는 무기</small></span></a>
    <a href="/growth" data-nav="growthp"><span className="myai-icon myai-mint">↗</span><span>My Growth<small>내 사업 분석</small></span></a>
    <p className="myai-section-label">발견</p>
    <a href="/explore" data-nav="explore"><span className="myai-icon">◇</span><span>AI 탐색<small>새 AI 써 보기</small></span></a>
    <p className="myai-section-label">계정</p>
    
    <a href="/settings" data-nav="settings"><span className="myai-icon">⚙</span><span>설정<small>연동 · 계정</small></span></a>
  </nav>
  <a className="myai-plan myai-glass" href="/pricing"><small>{demo ? '샘플 플랜 · ' : ''}{credits.planName}</small><strong>크레딧 {credits.balance} / {credits.monthly}</strong><small className="p-up">업그레이드 →</small></a>
</aside>
<main className="myai-main">
<header className="myai-top">
    <a className="myai-brand myai-mobile-brand" href="/"><img src="/assets/star.webp" alt="" /><strong>MYAI OS</strong></a>
    <button className="myai-search" data-info="검색"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg> 기억, 템플릿, 결과물 검색 <kbd>⌘ K</kbd></button>
    {demo && <span className="myai-pill myai-demo">샘플 데이터</span>}
    <button className="myai-orb" data-assistant aria-label="MYAI 비서 열기"><img src="/assets/orb.webp" alt="" /></button>
  </header>
{children}
</main>
<aside className="myai-rail" id="assistant" aria-label="MYAI 비서">
  <section className="myai-glass myai-assistant">
    <div className="myai-head"><img src="/assets/orb.webp" alt="" /><span><h2>MYAI</h2><small>내 사업을 기억하는 AI</small></span><button className="myai-close" data-assistant aria-label="비서 닫기">×</button></div>
    <div className="myai-chat" aria-live="polite"><p className="myai-inset" id="chat-message">좋은 아침이에요. 오늘은 블로그 글 하나만 승인하면 이번 주 작업이 끝나요.</p><button data-prompt="오늘 할 일 알려줘">오늘 할 일 알려줘</button><button data-prompt="이번 주 홍보 계획 짜줘">이번 주 홍보 계획 짜줘</button><button data-prompt="새로 쓸 만한 AI 있어?">새로 쓸 만한 AI 있어?</button></div>
    <form className="myai-command" data-chat><input aria-label="비서에게 질문" placeholder="무엇이든 물어보세요…" required /><button type="submit" aria-label="보내기">↑</button></form>
  </section>
  <section className="myai-glass"><div className="myai-head"><span className="myai-icon">✎</span><h2>빠른 기록</h2></div><form className="myai-record"><textarea aria-label="빠른 기록" placeholder="고객 문의, 아이디어, 링크를 기록하세요" required></textarea><button type="submit" className="myai-button myai-primary">저장</button></form><p id="record-status" className="myai-note" role="status"></p></section>
</aside>
<nav className="myai-bottom" aria-label="모바일 메뉴"><a href="/" data-nav="home">⌂ 홈</a><a href="/approval" data-nav="approval">✓ 승인함{approvals > 0 && <b className="myai-count" style={{ marginLeft: 4 }}>{approvals}</b>}</a><button className="myai-orb" data-assistant aria-label="AI 비서 열기"><img src="/assets/orb.webp" alt="" /></button><a href="/workplace" data-nav="workplacep">▦ 이번 주</a><a href="/settings" data-nav="settings">⚙ 설정</a></nav>
      {info && <div className="p-dim" style={{ justifyContent: 'center', alignItems: 'center' }} onClick={() => setInfo(null)}><div className="p-modal" role="dialog" aria-label={info}><div className="p-sh-top"><h3>{info}</h3><button className="p-x" onClick={() => setInfo(null)} aria-label="닫기">✕</button></div><p className="p-need">이 기능은 다음 업데이트에서 연결돼요.</p></div></div>}
    </div>
  );
}
