'use client';
// GitHub Pages(정적)용 결제 결과 화면. 실제 결제 승인은 서버가 필요해서, 여기서는 예시 결제만 보여준다.
import Link from 'next/link';
import { useEffect, useState } from 'react';

export default function Page() {
  const [q, setQ] = useState<URLSearchParams | null>(null);
  useEffect(() => { setQ(new URLSearchParams(location.search)); }, []);
  const fail = typeof location !== 'undefined' && location.pathname.includes('/fail');
  return (
    <main className="p-result myai-glass">
      <h1 style={{ fontSize: 22 }}>{fail ? '결제가 완료되지 않았어요' : '예시 결제가 완료됐어요 (실제 결제 없음)'}</h1>
      {q?.get('orderName') && <p>{q.get('orderName')}</p>}
      {q?.get('amount') && <p>{Number(q.get('amount')).toLocaleString('ko-KR')}원</p>}
      <div className="myai-actions"><Link className="myai-button myai-primary" href="/">홈으로</Link><Link className="myai-button" href="/pricing">요금제</Link></div>
    </main>
  );
}
