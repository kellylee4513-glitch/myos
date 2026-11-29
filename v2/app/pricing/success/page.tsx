import type { Metadata } from 'next';
import Link from 'next/link';
import { confirmPayment, issueBillingAndCharge } from '../../../lib/payments/server';
import { formatKRW } from '../../../lib/payments/plans';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'MYAI OS · 결제 결과' };

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

interface View { ok: boolean; title: string; lines: string[] }

async function resolve(sp: SP): Promise<View> {
  if (one(sp.demo) === '1') {
    const amount = Number(one(sp.amount));
    return {
      ok: true,
      title: '예시 결제가 완료됐어요 (실제 결제 없음)',
      lines: [one(sp.orderName), Number.isFinite(amount) && amount > 0 ? formatKRW(amount) : ''].filter(Boolean),
    };
  }

  if (one(sp.mode) === 'billing') {
    const res = await issueBillingAndCharge({ authKey: one(sp.authKey), customerKey: one(sp.customerKey), planId: one(sp.planId), cycle: one(sp.cycle) });
    if (!res.ok) return { ok: false, title: '구독을 시작하지 못했어요', lines: [res.message] };
    return {
      ok: true,
      title: '구독이 시작됐어요',
      lines: [res.orderName, `${formatKRW(res.amount)} 결제 완료`, `${res.credits.toLocaleString('ko-KR')} 크레딧이 충전됐어요`, res.cardLabel ? `자동결제 카드: ${res.cardLabel}` : '', '설정 → 플랜에서 언제든 해지할 수 있어요'].filter(Boolean),
    };
  }

  const paymentKey = one(sp.paymentKey), orderId = one(sp.orderId), amount = Number(one(sp.amount));
  if (!paymentKey || !orderId) return { ok: false, title: '결제 정보를 찾을 수 없어요', lines: ['요금제 화면에서 다시 시도해 주세요.'] };
  const res = await confirmPayment({ paymentKey, orderId, amount });
  if (!res.ok) return { ok: false, title: '결제를 완료하지 못했어요', lines: [res.message] };
  return {
    ok: true,
    title: '결제가 완료됐어요',
    lines: [res.orderName, `${formatKRW(res.amount)} 결제 완료`, `${res.credits.toLocaleString('ko-KR')} 크레딧이 충전됐어요`],
  };
}

export default async function PaymentSuccessPage({ searchParams }: { searchParams: Promise<SP> }) {
  const view = await resolve(await searchParams);
  return (
    <main className="p-result">
      <section className="myai-glass" aria-live="polite">
        <h1>{view.title}</h1>
        {view.lines.map((l) => <p key={l}>{l}</p>)}
        <div className="myai-actions">
          <Link className="myai-button myai-primary" href="/">홈으로</Link>
          {!view.ok && <Link className="myai-button" href="/pricing">요금제로 돌아가기</Link>}
        </div>
      </section>
    </main>
  );
}
