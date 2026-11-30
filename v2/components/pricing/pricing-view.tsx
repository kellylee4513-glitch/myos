'use client';
// 요금제 · 결제창 · 크레딧 부족 창 (design/package-v5 #pricing 시안) + 토스페이먼츠 결제위젯
import { useEffect, useRef, useState } from 'react';
import TossCheckout from './toss-checkout';
import { CREDIT_PACK, PLANS, formatKRW } from '../../lib/payments/plans';
import { getCredits } from '../../lib/repo';
import type { CreditInfo, PlanId } from '../../lib/types';

type Cycle = 'monthly' | 'yearly';
type Order = { name: string; amount: number; credit: string; kind: 'plan' | 'credits'; planId?: PlanId };
const PLAN_NAME: Record<PlanId, string> = { free: '무료', starter: '스타터', pro: '프로' };
const SUB: Record<PlanId, string> = { free: '처음 써 보는 분', starter: '매주 홍보물을 만드는 1인 판매자', pro: 'AI 팀에게 운영을 맡기고 싶은 분' };

function customerKey() {
  try { let k = localStorage.getItem('myai.v3.customerKey'); if (!k) { k = 'guest_' + crypto.randomUUID(); localStorage.setItem('myai.v3.customerKey', k); } return k; } catch { return 'guest_demo'; }
}

export function PricingView() {
  const [cycle, setCycle] = useState<Cycle>('monthly');
  const [credits, setCredits] = useState<CreditInfo>({ balance: 18, total: 30, planId: 'free' });
  const [order, setOrder] = useState<Order | null>(null);
  const [low, setLow] = useState(false);
  const [ck, setCk] = useState('guest_demo');
  useEffect(() => { getCredits().then(setCredits).catch(() => {}); setCk(customerKey()); }, []);
  const sheet = useRef<HTMLElement>(null);
  const lowRef = useRef<HTMLElement>(null);
  // 결제창·크레딧 부족 창: 열리면 창 안으로 포커스, Esc로 닫기, 닫히면 원래 버튼으로 포커스
  const opened = order ? 'order' : low ? 'low' : '';
  useEffect(() => {
    if (!opened) return;
    const back = document.activeElement as HTMLElement | null;
    (opened === 'order' ? sheet : lowRef).current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOrder(null); setLow(false); } };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); back?.focus?.(); };
  }, [opened]);

  const price = (id: PlanId) => { const p = PLANS.find(x => x.id === id)!; return cycle === 'monthly' ? p.monthly : p.yearlyPerMonth; };
  const buyPlan = (id: PlanId) => { const p = PLANS.find(x => x.id === id)!; setLow(false); setOrder({ name: PLAN_NAME[id], amount: price(id), credit: `매월 ${p.credits.toLocaleString('ko-KR')}`, kind: 'plan', planId: id }); };
  const buyCredits = () => { setLow(false); setOrder({ name: `크레딧 ${CREDIT_PACK.credits}`, amount: CREDIT_PACK.amount, credit: `+${CREDIT_PACK.credits} (한 번)`, kind: 'credits' }); };

  return (
    <section id="pricing" className="myai-page">
      <header className="myai-welcome"><h1>요금제</h1><p>필요한 만큼만 쓰세요. 카드 등록 없이 무료로 시작하고, 언제든 해지할 수 있어요.</p></header>
      <div className="p-top"><div className="t-tabs p-cycle">
        <button className={cycle === 'monthly' ? 'on' : ''} onClick={() => setCycle('monthly')}>월간</button>
        <button className={cycle === 'yearly' ? 'on' : ''} onClick={() => setCycle('yearly')}>연간 <em>2개월 무료</em></button></div>
        <span className="p-now">지금: <b>{PLAN_NAME[credits.planId]}</b> · 크레딧 <b>{credits.balance} / {credits.total}</b> 남음</span></div>

      <div className="p-plans">
        {PLANS.map(p => {
          const cur = p.id === credits.planId;
          return <article key={p.id} className={`p-plan${p.id === 'pro' ? ' best' : ''}`}>
            {p.id === 'pro' && <span className="p-badge">추천</span>}
            <h3>{PLAN_NAME[p.id]}</h3>
            <p className="p-price"><b>{formatKRW(price(p.id))}</b>{p.monthly > 0 && <small>/월</small>}</p>
            <p className="p-sub">{SUB[p.id]}</p>
            <ul><li>크레딧 {p.credits.toLocaleString('ko-KR')} / 월</li>{p.features.map(f => <li key={f}>{f}</li>)}</ul>
            {cur ? <button className="myai-button" disabled>지금 쓰는 중</button>
              : p.id === 'free' ? <button className="myai-button" disabled>기본 플랜</button>
              : <button className={`myai-button${p.id === 'pro' ? ' myai-primary' : ''}`} onClick={() => buyPlan(p.id)}>{PLAN_NAME[p.id]} 시작</button>}
          </article>;
        })}
      </div>

      <div className="x-grid" style={{ marginTop: 12 }}>
        <article className="myai-glass x-7"><div className="myai-head"><span className="myai-icon">◇</span><h2>크레딧은 이렇게 써요</h2></div>
          <table className="p-tbl"><tbody><tr><td>블로그 글 1개</td><td>5</td></tr><tr><td>릴스 대본 · 콘티</td><td>3</td></tr><tr><td>후기 요청 DM</td><td>2</td></tr><tr><td>규칙 학습 · 승인</td><td>무료</td></tr></tbody></table>
          <div className="p-topup"><span><b>크레딧 충전</b><small>+{CREDIT_PACK.credits} 크레딧 · 다 쓸 때까지 유지</small></span><button className="myai-button" onClick={buyCredits}>{formatKRW(CREDIT_PACK.amount)} 충전</button></div></article>
        <article className="myai-glass x-5"><div className="myai-head"><span className="myai-icon">?</span><h2>자주 묻는 질문</h2></div>
          <dl className="p-faq"><dt>해지는 어떻게 해요?</dt><dd>설정 → 플랜에서 바로 해지돼요. 남은 기간과 크레딧은 그대로 써요.</dd><dt>남은 크레딧은요?</dt><dd>월 크레딧은 다음 달로 넘어가지 않아요. 충전한 크레딧은 계속 유지돼요.</dd><dt>어떤 결제 수단이 되나요?</dt><dd>카드, 토스페이, 카카오페이, 네이버페이</dd></dl></article>
      </div>
      <p className="p-safe">🔒 토스페이먼츠 안전결제 · 가격은 베타 기간 동안 바뀔 수 있어요</p>
      <button className="myai-button p-demo" onClick={() => setLow(true)}>예시: 크레딧 부족 창 보기</button>

      {order && <div className="p-dim" onClick={e => e.target === e.currentTarget && setOrder(null)}><aside ref={sheet} tabIndex={-1} className="p-sheet" role="dialog" aria-modal="true" aria-label="결제">
        <div className="p-sh-top"><h3>결제하기</h3><button className="p-x" onClick={() => setOrder(null)} aria-label="닫기">✕</button></div>
        <div className="p-sum"><span className="p-sum-n"><b>{order.name}</b><small>{order.kind === 'credits' ? '한 번 결제' : cycle === 'yearly' ? '연간 구독 (월 환산)' : '월간 구독'}</small></span><b className="p-sum-p">{formatKRW(order.amount)}</b></div>
        <ul className="p-lines"><li><span>크레딧</span><b>{order.credit}</b></li><li><span>{order.kind === 'plan' && cycle === 'yearly' ? '오늘 결제 (12개월)' : '오늘 결제'}</span><b>{formatKRW(order.kind === 'plan' && cycle === 'yearly' ? order.amount * 12 : order.amount)}</b></li></ul>
        <TossCheckout orderName={`MYAI OS ${order.name}`} amount={order.kind === 'plan' && cycle === 'yearly' ? order.amount * 12 : order.amount} customerKey={ck}
          mode={order.kind === 'plan' ? 'billing' : 'one-time'} kind={order.kind} planId={order.planId} cycle={cycle} />
        <p className="p-note">{order.kind === 'credits' ? '한 번만 결제해요 · 자동으로 다시 결제되지 않아요 · 충전한 크레딧은 다 쓸 때까지 남아요' : '언제든 해지할 수 있어요 · 해지해도 남은 기간은 그대로 써요'}</p></aside></div>}

      {low && <div className="p-dim" id="credit-low" onClick={e => e.target === e.currentTarget && setLow(false)}><aside ref={lowRef} tabIndex={-1} className="p-modal" role="dialog" aria-modal="true" aria-label="크레딧 부족">
        <div className="p-sh-top"><h3>크레딧이 조금 부족해요</h3><button className="p-x" onClick={() => setLow(false)} aria-label="닫기">✕</button></div>
        <p className="p-need"><b>블로그 글 1개</b>에 <b>5 크레딧</b>이 필요한데 <b className="w">{Math.min(credits.balance, 2)} 크레딧</b> 남았어요.</p>
        <div className="p-bar"><i style={{ width: '7%' }} /></div><small>매월 1일에 다시 {credits.total} 충전돼요</small>
        <div className="p-choice"><button className="p-opt" onClick={buyCredits}><b>+{CREDIT_PACK.credits} 크레딧</b><small>{formatKRW(CREDIT_PACK.amount)} · 한 번만</small></button>
          <button className="p-opt best" onClick={() => buyPlan('starter')}><b>스타터로 올리기</b><small>매월 300 · {formatKRW(price('starter'))}</small><span className="p-badge">추천</span></button></div>
        <p className="p-note">결제가 끝나면 쓰던 작업이 바로 이어서 실행돼요.</p></aside></div>}
    </section>
  );
}
