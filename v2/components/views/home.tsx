// design/package-v5 #home 시안 그대로
export function HomeView() {
  return (
<section id="home" className="myai-page">
    <header className="myai-welcome"><h1>Good morning, Suhyeon<span>.</span></h1><p>오늘 무엇을 성장시킬까요?</p></header>
    <form className="myai-command" data-chat><span aria-hidden="true">✦</span><input aria-label="AI 요청" placeholder="투운사 PDF 이번 주 홍보 계획 세워 줘" required /><button type="submit" aria-label="보내기">↗</button></form>
    <div className="myai-home-top">
      <article className="myai-glass myai-brief">
        <div className="myai-head"><span className="myai-icon">☼</span><h2>아침 브리핑</h2><small>오늘 07:00</small></div>
        <div className="myai-brief-body"><small className="myai-kicker">어제 결과</small><h3>PDF 3건 판매, 릴스 저장 +38%.<br />오늘은 블로그 글 1개면 충분해요.</h3><a className="myai-button" href="/workplace">오늘 할 일 보기 →</a></div>
        <img src="/assets/crystal.webp" alt="" />
      </article>
      <article id="approval" className="myai-glass myai-approval">
        <div className="myai-head"><span className="myai-icon">✓</span><h2>승인함</h2><span className="myai-pill myai-count">2건</span></div>
        <div className="myai-inset"><small>블로그 글 · 금 09:00 발행 예정</small><p><strong>투운사 출제 비중, 어디부터 공부할까?</strong></p><div className="myai-actions"><button className="myai-button" data-info="블로그 글 수정">수정</button><button className="myai-button myai-primary" data-review>승인 · 발행</button></div></div>
      </article>
    </div>
    <div className="myai-cards">
      <article id="workplace" className="myai-glass x-wp"><div className="myai-head"><span className="myai-icon myai-blue">▣</span><h2>My Workplace</h2><span className="x-tag">오늘의 작업대</span></div><ul className="myai-list"><li><small>완료</small>릴스 ‘퇴근 후 1시간’ 제작</li><li><small>지금</small>블로그 ‘출제 비중’ 승인 대기</li><li><small>목 21시</small>인스타 릴스 예약 발행</li></ul><button className="myai-button" data-go="workplacep">작업대 열기 →</button></article>
      <article id="skills" className="myai-glass x-sk"><div className="myai-head"><span className="myai-icon myai-rose">✦</span><h2>My Skills</h2><span className="x-tag">내가 쓰는 무기</span></div><div className="myai-tiles"><button data-info="블로그 글">블로그 글</button><button data-info="릴스 기획">릴스 기획</button><button data-info="릴스 영상">릴스 영상</button><button data-info="판매용 PDF">판매용 PDF</button><button data-info="인스타 운영">인스타 운영</button><a href="/explore">+ 무기 추가</a></div></article>
      <article id="growth" className="myai-glass x-gr"><div className="myai-head"><span className="myai-icon myai-mint">↗</span><h2>My Growth</h2><span className="x-tag">내 사업 분석</span></div><p className="myai-score"><strong>62</strong> <small>진단 점수 / 100</small></p><ul className="myai-list"><li>블로그 검색 노출 약함 <span className="myai-pill">3/10</span></li><li>이번 달 매출 1,248,000원 <span className="myai-pill myai-mint">▲ 12%</span></li></ul></article>
    </div>
    <article className="myai-glass x-memo"><div className="x-ring">72%</div><div><div className="myai-head" style={{gap:'8px'}}><h2 style={{fontSize:'15px'}}>사업 기억</h2><small>모든 결과물에 자동 적용</small></div><div className="chips"><span className="myai-pill">브랜드 95%</span><span className="myai-pill">말투 80%</span><span className="myai-pill">상품 85%</span><span className="myai-pill" style={{color:'#f4c171',borderColor:'#6e5733'}}>고객 40% · 2개만 더</span></div></div><div className="myai-actions"><button className="myai-button">빠른 기록</button><a className="myai-button myai-primary" href="/memory">고객 정보 채우기</a></div></article>
    <article className="myai-glass myai-recommend"><span className="myai-icon">◇</span><div><h2>AI 탐색 추천</h2><p>Growth에서 찾은 개선점 · 영상 콘텐츠를 늘려 보세요.</p></div><a className="myai-button" href="/explore">추천 보기 →</a></article>
  </section>
  );
}
