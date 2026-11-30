// 사업 기억 완성도: 종류별로 켜 둔 기억 수로 계산한다. 0개 0% · 1개 40% · 2개 70% · 3개 이상 100%. 전체 = 네 종류 평균.
import type { BrainItem, BrainKind } from './types';

export const BRAIN_KINDS: BrainKind[] = ['brand', 'tone', 'product', 'customer'];
export const BRAIN_KIND_LABEL: Record<BrainKind, string> = { brand: '브랜드', tone: '말투', customer: '고객', product: '상품' };
const STEP = [0, 40, 70, 100];
export const FULL_COUNT = STEP.length - 1;

export interface BrainScore { overall: number; byKind: Record<BrainKind, number>; counts: Record<BrainKind, number>; weakest: BrainKind }

export function brainScore(items: BrainItem[]): BrainScore {
  const counts = { brand: 0, tone: 0, customer: 0, product: 0 } as Record<BrainKind, number>;
  for (const i of items) if (i.enabled) counts[i.kind] += 1;
  const byKind = { brand: 0, tone: 0, customer: 0, product: 0 } as Record<BrainKind, number>;
  for (const k of BRAIN_KINDS) byKind[k] = STEP[Math.min(counts[k], FULL_COUNT)];
  const overall = Math.round(BRAIN_KINDS.reduce((s, k) => s + byKind[k], 0) / BRAIN_KINDS.length);
  // 가장 부족한 종류 (같으면 고객 → 상품 → 말투 → 브랜드 순으로 먼저 채우게 한다)
  const weakest = (['customer', 'product', 'tone', 'brand'] as BrainKind[]).reduce((a, k) => (byKind[k] < byKind[a] ? k : a), 'customer' as BrainKind);
  return { overall, byKind, counts, weakest };
}
