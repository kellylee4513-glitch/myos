import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: '페이지를 찾을 수 없어요 · MYAI OS' };

// 404: Shell 밖에서 열린다. 결제 결과 화면과 같은 틀(p-result)을 쓴다.
export default function NotFound() {
  return (
    <main className="p-result">
      <section className="myai-glass">
        <h1>페이지를 찾을 수 없어요</h1>
        <p>주소가 바뀌었거나 없는 페이지예요.</p>
        <div className="myai-actions">
          <Link className="myai-button myai-primary" href="/">홈으로</Link>
          <Link className="myai-button" href="/workplace">Workplace로</Link>
        </div>
      </section>
    </main>
  );
}
