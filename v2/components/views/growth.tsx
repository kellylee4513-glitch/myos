// design/package-v5 #growthp 시안 그대로
export function GrowthView() {
  return (
<section id="growthp" className="myai-page">
    <header className="myai-welcome"><h1>Growth</h1><p>올린 글이 상품을 얼마나 팔았는지, 다음에 무엇을 고치면 좋은지 보여 줘요.</p></header>
    <article className="myai-glass"><div className="myai-head"><span className="myai-icon myai-mint">⌕</span><h2>무료 진단 리포트</h2><small style={{marginLeft:'auto'}}>매주 월요일 자동 · 지금 바로도 가능</small></div>
      <div className="x-url" style={{marginTop:'10px'}}><span>blog.naver.com/더오를패스 · smartstore · instagram.com/투운사합격노트</span><button className="myai-button myai-primary" data-info="Growth 진단 (Uplika 연결 후)">진단하기</button></div></article>
    <div className="x-grid">
      <article className="myai-glass x-4"><div className="myai-head"><span className="myai-icon myai-mint">↗</span><h2>진단 점수</h2></div><p className="x-big" style={{marginTop:'12px'}}>62<small style={{fontSize:'16px',color:'var(--myai-muted)'}}> / 100</small></p><p className="x-src" style={{marginTop:'6px'}}>지난주 55 → 이번 주 62 (+7)</p>
        <div className="x-row" style={{marginTop:'10px'}}><span>블로그 검색 노출</span><span>3 / 10</span></div><div className="x-row"><span>인스타 저장률</span><span>상위 12%</span></div><div className="x-row"><span>상세페이지 신뢰</span><span>후기 0개</span></div></article>
      <article className="myai-glass x-8"><div className="myai-head"><span className="myai-icon myai-mint">!</span><h2>지금 약한 점 3개 · 바로 고치기</h2></div>
        <div className="x-issue"><span className="no">1</span><div><b>블로그가 검색에 거의 안 잡혀요</b><small>"투운사 출제 비중" 검색량이 늘고 있어요 · 출처 Uplika 네이버 진단</small></div><a className="myai-button myai-primary" href="/skills?skill=blog">블로그 글 만들기</a></div>
        <div className="x-issue"><span className="no">2</span><div><b>상세페이지에 후기가 없어요</b><small>구매 전 망설이는 댓글 12건</small></div><a className="myai-button" href="/skills?skill=review-dm">후기 요청 DM</a></div>
        <div className="x-issue"><span className="no">3</span><div><b>영상 콘텐츠가 부족해요</b><small>릴스 반응은 좋은데 주 1회뿐이에요</small></div><a className="myai-button" href="/explore">AI 탐색 추천 →</a></div></article>
    </div>
    <div className="x-guide" aria-label="진단 안내">
      <div><i>매주 월요일 07:00</i><b>자동으로 다시 진단해요</b><small>지난주와 비교해 점수가 어떻게 바뀌었는지 보여 줘요.</small></div>
      <div><i>고친 만큼</i><b>점수가 올라가요</b><small>약한 점의 버튼으로 바로 고치면 다음 진단에 반영돼요.</small></div>
      <div><i>실제 숫자만</i><b>판매처에서 확인한 값</b><small>확인되지 않은 숫자는 '미측정'으로 표시해요.</small></div>
    </div>
  </section>
  );
}
