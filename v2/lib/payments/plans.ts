// 요금제·크레딧 상수와 공통 도우미. 클라이언트·서버 모두에서 import 가능(비밀 값 없음).
import type { Plan, PlanId } from '../types';

export type BillingCycle = 'monthly' | 'yearly';
export type OrderKind = 'credits' | 'plan';

export const PLANS: Plan[] = [
  { id: 'free', name: '무료', monthly: 0, yearlyPerMonth: 0, credits: 30, features: ['사업 기억', '스킬 3개', '카드 등록 없음'] },
  { id: 'starter', name: '스타터', monthly: 14900, yearlyPerMonth: 12400, credits: 300, features: ['스킬 무제한', '피드백 학습', '매주 반복'] },
  { id: 'pro', name: '프로', monthly: 29900, yearlyPerMonth: 24900, credits: 1000, features: ['스타터의 모든 기능', 'Workplace AI 팀', '예약 발행', '우선 처리'] },
];

export const RECOMMENDED_PLAN: PlanId = 'pro';

export const CREDIT_PACK = { credits: 100, amount: 4900 } as const;

export function getPlan(id: string | null | undefined): Plan | undefined {
  return PLANS.find((p) => p.id === id);
}

/** 한 번 결제할 금액. 연간은 월 환산가 × 12를 한 번에 결제한다. */
export function planChargeAmount(plan: Plan, cycle: BillingCycle): number {
  return cycle === 'yearly' ? plan.yearlyPerMonth * 12 : plan.monthly;
}

export function planOrderName(plan: Plan, cycle: BillingCycle): string {
  return `MYAI OS ${plan.name} (${cycle === 'yearly' ? '연간' : '월간'})`;
}

export const CREDIT_ORDER_NAME = `MYAI 크레딧 ${CREDIT_PACK.credits}`;

/** 14900 → "14,900원" */
export function formatKRW(amount: number): string {
  return `${amount.toLocaleString('ko-KR')}원`;
}

/**
 * 토스 orderId 규칙(6~64자, 영문·숫자·-·_)에 맞는 무작위 주문번호.
 * 서버는 lib/payments/server.ts 의 signOrderId 로 금액을 담은 서명 주문번호를 만든다.
 */
export function generateOrderId(prefix = 'myai'): string {
  const rand = Array.from(globalThis.crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

/** 다음 결제일 계산 (월/연 단위) */
export function addCycle(from: Date, cycle: BillingCycle): Date {
  const d = new Date(from);
  if (cycle === 'yearly') d.setUTCFullYear(d.getUTCFullYear() + 1);
  else d.setUTCMonth(d.getUTCMonth() + 1);
  return d;
}
