'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { TossPaymentsWidgets } from '@tosspayments/tosspayments-sdk';
import type { PlanId } from '../../lib/types';
import { CREDIT_PACK, PLANS, type BillingCycle, type OrderKind } from '../../lib/payments/plans';

export interface TossCheckoutProps {
  orderName: string;
  amount: number;
  customerKey: string;
  mode: 'one-time' | 'billing';
  /** 선택: 주문 종류를 명시. 없으면 금액으로 크레딧 충전/플랜을 추론한다. */
  kind?: OrderKind;
  planId?: PlanId;
  cycle?: BillingCycle;
}

const CLIENT_KEY = process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY || '';

function inferSpec(p: TossCheckoutProps): { kind: OrderKind; planId?: PlanId; cycle?: BillingCycle } {
  if (p.kind === 'credits') return { kind: 'credits' };
  if (p.planId) return { kind: 'plan', planId: p.planId, cycle: p.cycle ?? 'monthly' };
  if (p.mode === 'one-time' && p.amount === CREDIT_PACK.amount) return { kind: 'credits' };
  for (const plan of PLANS) {
    if (plan.id === 'free') continue;
    if (plan.monthly === p.amount) return { kind: 'plan', planId: plan.id, cycle: 'monthly' };
    if (plan.yearlyPerMonth === p.amount || plan.yearlyPerMonth * 12 === p.amount) return { kind: 'plan', planId: plan.id, cycle: 'yearly' };
  }
  return { kind: 'credits' };
}

/** 토스 customerKey 규칙(2~50자, 영문·숫자·-_=.@)에 맞지 않으면 비회원 키 사용 */
const validCustomerKey = (k: string) => /^[A-Za-z0-9\-_=.@]{2,50}$/.test(k);

export default function TossCheckout(props: TossCheckoutProps) {
  const { orderName, amount, customerKey, mode } = props;
  const label = `${amount.toLocaleString('ko-KR')}원 결제하기`;
  const uid = useId().replace(/[^A-Za-z0-9_-]/g, '');
  const methodsId = `toss-methods-${uid}`;
  const agreementId = `toss-agreement-${uid}`;
  const widgetsRef = useRef<TossPaymentsWidgets | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // 결제위젯 렌더 (단건 결제 + 키가 있을 때)
  useEffect(() => {
    if (!CLIENT_KEY || mode !== 'one-time') return;
    let cancelled = false;
    (async () => {
      try {
        const { loadTossPayments, ANONYMOUS } = await import('@tosspayments/tosspayments-sdk');
        const toss = await loadTossPayments(CLIENT_KEY);
        if (cancelled) return;
        const widgets = toss.widgets({ customerKey: validCustomerKey(customerKey) ? customerKey : ANONYMOUS });
        await widgets.setAmount({ currency: 'KRW', value: amount });
        await Promise.all([
          widgets.renderPaymentMethods({ selector: `#${methodsId}`, variantKey: 'DEFAULT' }),
          widgets.renderAgreement({ selector: `#${agreementId}`, variantKey: 'AGREEMENT' }),
        ]);
        if (cancelled) return;
        widgetsRef.current = widgets;
        setReady(true);
      } catch {
        if (!cancelled) setError('결제창을 불러오지 못했어요. 새로고침 후 다시 시도해 주세요.');
      }
    })();
    return () => { cancelled = true; widgetsRef.current = null; setReady(false); };
    // 금액 변경은 아래 effect에서 반영
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, customerKey, methodsId, agreementId]);

  useEffect(() => {
    if (ready && widgetsRef.current) widgetsRef.current.setAmount({ currency: 'KRW', value: amount }).catch(() => {});
  }, [amount, ready]);

  if (!CLIENT_KEY) {
    const demoHref = `/pricing/success?demo=1&orderName=${encodeURIComponent(orderName)}&amount=${amount}`;
    return (
      <div className="p-checkout">
        <p className="p-widget">지금은 샘플 모드라 실제 결제는 되지 않아요. 버튼을 누르면 결제 완료 화면을 미리 볼 수 있어요.</p>
        <button type="button" className="myai-button myai-primary p-go" onClick={() => { window.location.href = demoHref; }}>{label}</button>
      </div>
    );
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const successUrl = `${origin}/pricing/success`;
  const failUrl = `${origin}/pricing/fail`;

  async function pay() {
    setError('');
    setBusy(true);
    try {
      const spec = inferSpec(props);
      if (mode === 'billing') {
        if (!validCustomerKey(customerKey)) throw new Error('로그인 후 구독할 수 있어요.');
        const { loadTossPayments } = await import('@tosspayments/tosspayments-sdk');
        const toss = await loadTossPayments(CLIENT_KEY);
        const q = new URLSearchParams({ mode: 'billing', planId: spec.planId ?? '', cycle: spec.cycle ?? 'monthly' });
        await toss.payment({ customerKey }).requestBillingAuth({ method: 'CARD', successUrl: `${successUrl}?${q}`, failUrl });
        return;
      }
      const widgets = widgetsRef.current;
      if (!widgets) throw new Error('결제창을 불러오는 중이에요. 잠시 후 다시 눌러 주세요.');
      const res = await fetch('/api/payments/order', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...spec, customerKey }),
      });
      const order = (await res.json().catch(() => ({}))) as { orderId?: string; amount?: number; orderName?: string; message?: string };
      if (!res.ok || !order.orderId || !order.amount) throw new Error(order.message || '주문을 만들지 못했어요.');
      if (order.amount !== amount) await widgets.setAmount({ currency: 'KRW', value: order.amount });
      await widgets.requestPayment({ orderId: order.orderId, orderName: order.orderName || orderName, successUrl, failUrl });
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      // 사용자가 결제창을 닫은 경우는 조용히 넘어간다
      if (!/USER_CANCEL|취소/.test(msg)) setError(msg || '결제를 시작하지 못했어요.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="p-checkout">
      {mode === 'one-time' && (<><div id={methodsId} /><div id={agreementId} /></>)}
      {error && <p className="p-error" role="alert">{error}</p>}
      <button type="button" className="myai-button myai-primary p-go" onClick={pay} disabled={busy || (mode === 'one-time' && !ready)}>{label}</button>
    </div>
  );
}
