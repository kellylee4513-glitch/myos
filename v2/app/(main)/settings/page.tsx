// 설정 (T08 시안 전 임시 화면): 연동 상태 · 플랜 · 계정
export const dynamic = 'force-dynamic';
import { hasClaude, hasSupabase, hasToss } from '../../../lib/config';
import { ClaudeConnect } from '../../../components/settings/claude-connect';
export const metadata = { title: '설정 · MYAI OS' };
export default function Page() {
  const row = (name: string, on: boolean, how: string) => <li key={name}><small>{on ? '연결됨' : '연결 안 됨'}</small>{name}<span className={`myai-pill${on ? '' : ' myai-demo'}`} style={{ marginLeft: 'auto' }}>{on ? '사용 중' : how}</span></li>;
  return (
    <section className="myai-page">
      <header className="myai-welcome"><h1>설정</h1><p>연동, 플랜, 계정을 관리해요.</p></header>
      <article className="myai-glass"><div className="myai-head"><span className="myai-icon">⇄</span><h2>연동</h2></div>
        <ul className="myai-list">{[row('Claude (AI 실행)', hasClaude, 'API 키 필요'), row('Supabase (로그인 · 저장)', hasSupabase, '프로젝트 필요'), row('토스페이먼츠 (결제)', hasToss, '테스트 키 필요')]}</ul></article>
      <ClaudeConnect />
      <article className="myai-glass" style={{ marginTop: 12 }}><div className="myai-head"><span className="myai-icon">◇</span><h2>플랜 · 결제</h2><a className="myai-button myai-primary" href="/pricing" style={{ marginLeft: 'auto' }}>요금제 보기</a></div>
        <p className="myai-note">플랜 변경, 결제 수단, 해지는 요금제 화면에서 할 수 있어요.</p></article>
      <article className="myai-glass" style={{ marginTop: 12 }}><div className="myai-head"><span className="myai-icon">◎</span><h2>계정</h2><a className="myai-button" href="/login" style={{ marginLeft: 'auto' }}>로그인</a></div>
        <p className="myai-note">로그인하면 사업 기억과 스킬이 모든 기기에 저장돼요. 로그인 전에는 이 브라우저에만 저장돼요.</p></article>
    </section>
  );
}
