import { BrainItems } from '../memory/brain-items';
// design/package-v5 #memory 시안 그대로
export function MemoryView() {
  return (
<section id="memory" className="myai-page">
    <header className="myai-welcome"><h1>사업 기억</h1><p>모든 글·영상·PDF에 자동으로 적용되는 내 사업 정보예요.</p></header>
    <div className="x-grid">
      <article className="myai-glass x-5"><div className="myai-head"><span className="myai-icon">◎</span><h2>완성도</h2><small style={{marginLeft:'auto'}}>72%</small></div>
        <div style={{display:'flex',gap:'16px',alignItems:'center',marginTop:'10px'}}><div className="x-ring">72%</div><p style={{fontSize:'13px'}}>고객 정보 2개만 더 알려주면<br />제안이 훨씬 정확해져요.</p></div>
        <div className="x-bars" style={{marginTop:'14px'}}><div className="x-bar"><span>브랜드</span><i><b style={{width:'95%'}}></b></i><span>95%</span></div><div className="x-bar"><span>말투</span><i><b style={{width:'80%'}}></b></i><span>80%</span></div><div className="x-bar"><span>상품</span><i><b style={{width:'85%'}}></b></i><span>85%</span></div><div className="x-bar low"><span>고객</span><i><b style={{width:'40%'}}></b></i><span>40%</span></div></div>
        <div className="myai-actions" style={{marginTop:'14px'}}><button className="myai-button myai-primary">고객 정보 채우기</button><button className="myai-button">빠른 기록으로 추가</button></div></article>
      <article className="myai-glass x-7"><div className="myai-head"><span className="myai-icon myai-rose">◆</span><h2>브랜드 가이드</h2><span className="myai-pill" style={{marginLeft:'auto'}}>모든 결과물에 적용</span></div>
        <div className="x-row"><span>색</span><div className="x-sw"><i style={{background:'#000'}}></i><i style={{background:'#fff'}}></i><i style={{background:'#ffd400'}}></i><i style={{background:'#1b2a4a'}}></i><i style={{background:'#c9a44c'}}></i></div></div>
        <div className="x-row"><span>제목 글꼴</span><span className="x-font">차이 활짝체</span></div>
        <div className="x-row"><span>소개글</span><span>"퇴근 후 1시간으로 자격증 합격하기"</span></div>
        <div className="x-row"><span>말투</span><span>친근한 존댓말 · 전문 용어는 쉽게 · 이모지 1~2개</span></div>
        <div className="x-row"><span>피하는 표현</span><span>"무조건 합격", "오늘만 특가"</span></div></article>
      <BrainItems />
    </div>
  </section>
  );
}
