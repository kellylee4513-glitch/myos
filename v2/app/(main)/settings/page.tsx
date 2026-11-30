// 설정 (T08 시안 전 임시 화면): 연동 상태 · 플랜 · 계정
export const dynamic = 'force-dynamic';
import { hasClaude, hasSupabase, hasToss } from '../../../lib/config';
import { ClaudeConnect } from '../../../components/settings/claude-connect';
export const metadata = { title: '설정 · MYAI OS' };
export default function Page() {
  // 판매자에게 보이는 말로: 연결 상태 + 지금 어떻게 동작하는지
  const row = (name: string, on: boolean, desc: string, pill: string, action?: React.ReactNode) => <li key={name}><small>{desc}</small>{name}
    <span style={{ marginLeft: 'auto', display: 'inline-flex', gap: 8, alignItems: 'center' }}>{action}<span className={`myai-pill${on ? '' : ' x-off'}`}>{pill}</span></span></li>;
  return (
    <section className="myai-page">
      <header className="myai-welcome"><h1>설정</h1><p>연동, 플랜, 계정을 관리해요.</p></header>
      <article className="myai-glass"><div className="myai-head"><span className="myai-icon">⇄</span><h2>연동</h2></div>
        <ul className="myai-list">{[
          row('AI 글쓰기', hasClaude, hasClaude ? '스킬을 누르면 AI가 바로 글을 써요' : '지금은 정해진 예시 글로 보여 줘요', hasClaude ? '연결됨' : '샘플로 동작 중'),
          row('로그인·저장', hasSupabase, hasSupabase ? '로그인하면 기기 사이에 저장돼요' : '지금은 이 브라우저에만 저장돼요', hasSupabase ? '사용할 수 있어요' : '준비 중', hasSupabase ? <a className="myai-button" href="/login">로그인</a> : null),
          row('결제', hasToss, hasToss ? '카드·간편결제로 요금제를 바꿀 수 있어요' : '지금은 예시 결제만 볼 수 있어요', hasToss ? '연결됨' : '출시 전이에요'),
        ]}</ul></article>
      <ClaudeConnect />
      <article className="myai-glass" style={{ marginTop: 12 }}><div className="myai-head"><span className="myai-icon">◇</span><h2>플랜 · 결제</h2><a className="myai-button myai-primary" href="/pricing" style={{ marginLeft: 'auto' }}>요금제 보기</a></div>
        <p className="myai-note">플랜 변경, 결제 수단, 해지는 요금제 화면에서 할 수 있어요.</p></article>
      <article className="myai-glass" style={{ marginTop: 12 }}><div className="myai-head"><span className="myai-icon">◎</span><h2>계정</h2><a className="myai-button" href="/login" style={{ marginLeft: 'auto' }}>로그인</a></div>
        <p className="myai-note">로그인하면 사업 기억과 스킬이 모든 기기에 저장돼요. 로그인 전에는 이 브라우저에만 저장돼요.</p></article>
    </section>
  );
}
