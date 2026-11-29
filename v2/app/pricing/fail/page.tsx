import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'MYAI OS · 결제 실패' };

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

export default async function PaymentFailPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const code = one(sp.code);
  const canceled = code === 'PAY_PROCESS_CANCELED' || code === 'USER_CANCEL';
  return (
    <main className="p-result">
      <section className="myai-glass" aria-live="polite">
        <h1>{canceled ? '결제를 취소했어요' : '결제가 완료되지 않았어요'}</h1>
        <p>{canceled ? '결제된 금액은 없어요. 필요할 때 다시 시도해 주세요.' : one(sp.message) || '잠시 후 다시 시도해 주세요.'}</p>
        {code && !canceled && <p><small>오류 코드: {code}</small></p>}
        <div className="myai-actions">
          <Link className="myai-button myai-primary" href="/pricing">다시 시도하기</Link>
          <Link className="myai-button" href="/">홈으로</Link>
        </div>
      </section>
    </main>
  );
}
