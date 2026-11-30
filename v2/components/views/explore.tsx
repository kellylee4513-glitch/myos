'use client';
// design/package-v5 #explore 시안 그대로 · 추천·만들기는 비서에게 묻고, 글 작업은 My Skills로 보낸다
import { useRef, useState } from 'react';

const TABS = [{ id: '추천', label: '내 사업 추천' }, { id: '영상', label: '영상' }, { id: '디자인', label: '디자인' }, { id: '글', label: '글·정리' }, { id: '분석', label: '분석' }, { id: '국내', label: '국내 앱' }, { id: '오픈소스', label: '오픈소스' }];
const RECS: { label: string; prompt?: string; go?: string }[] = [
  { label: '투운사 PDF 15초 광고 영상', prompt: '투운사 PDF 15초 광고 영상 만드는 방법 알려줘' },
  { label: '합격 후기 카드뉴스 5장', prompt: '합격 후기 카드뉴스 5장 만드는 방법 알려줘' },
  { label: '상세페이지 첫 화면 이미지', prompt: '스마트스토어 상세페이지 첫 화면 이미지 만드는 방법 알려줘' },
  { label: '"퇴근 후 1시간" 릴스', go: '/skills?skill=reels' },
  { label: '스마트스토어 썸네일', prompt: '스마트스토어 썸네일 만드는 방법 알려줘' },
];
// 카드별 분류 (탭 필터용)
const CAT: Record<string, string[]> = { higgsfield: ['영상'], capcut: ['영상'], miricanvas: ['디자인', '국내'], canva: ['디자인', '영상'], vrew: ['영상', '국내'], notion: ['글'] };

export function ExploreView() {
  const [tab, setTab] = useState('추천');
  const ask = useRef<HTMLInputElement>(null);
  const show = (id: string) => tab === '추천' || CAT[id].includes(tab);
  const empty = !Object.keys(CAT).some(show);
  const label = TABS.find(t => t.id === tab)!.label;
  return (
<section id="explore" className="myai-page">
    <header className="myai-welcome"><h1>AI 탐색</h1><p>효과를 고르고 내 상품 사진만 올리면 바로 만들어져요.</p></header>
    <div className="g-create"><form className="row" data-chat><button type="button" className="g-up fa-btn" data-info="사진·PDF 올리기" aria-label="사진·PDF 올리기">＋</button><div className="g-in"><input ref={ask} aria-label="무엇을 만들까요?" placeholder="무엇을 만들까요? 아래 추천을 누르거나 직접 적어 주세요" /><small>사진·PDF 올리기 · 사업 기억(브랜드 색·차이 활짝체) 자동 적용</small></div><button type="submit" className="g-go fa-btn" onClick={e => { if (!ask.current?.value.trim()) { e.preventDefault(); ask.current?.focus(); } }}>✦ 만들기</button></form>
    <div className="g-rec">{RECS.map(r => <button key={r.label} type="button" className="fa-bare" data-prompt={r.prompt} data-go={r.go}><span><b>추천</b>{r.label}</span></button>)}</div>
    <div className="g-opts"><span>모델 · 자동 추천</span><span>비율 · 9:16 릴스</span><span>길이 · 15초</span><span>예상 · 2 크레딧</span></div></div>
    <div className="g-tabs" role="group" aria-label="분류">{TABS.map(t => <button key={t.id} type="button" className="fa-bare" aria-pressed={tab === t.id} onClick={() => setTab(t.id)}><span className={tab === t.id ? 'on' : undefined}>{t.label}</span></button>)}</div>
    <article className="myai-glass a-hero" hidden={!show('higgsfield')}><div className="l"><span><span className="g-badge g-mine">내 사업 추천</span> <span className="g-badge g-hot">HOT</span></span><span className="a-logo"><i style={{padding:'0',overflow:'hidden',background:'#fff'}}><img src="/apps/icon-higgsfield.png" alt="" style={{width:'100%',height:'100%'}} /></i>Higgsfield</span><h2>사진 한 장으로<br />광고 영상 만들기</h2>
    <div className="a-use" style={{display:'grid',gap:'10px'}}><b>내 사업에 적용하면 이렇게 돼요</b>
      <div className="a-steps"><div><i>1</i><span><b>표지 올리기</b><small>투운사 요약노트 표지 1장 · 사업 기억의 브랜드 색과 차이 활짝체 자동 적용</small></span></div>
      <div><i>2</i><span><b>15초 광고 영상 생성</b><small>카메라가 표지로 다가가며 "시험 2주 전, 이 한 장으로." 문구 · 9:16 릴스 · 약 2 크레딧</small></span></div>
      <div><i>3</i><span><b>승인 후 목 21:00 예약 발행</b><small>My Workplace로 넘어가 승인함에서 확인 → 인스타 릴스 자동 발행</small></span></div></div>
      <div className="a-expect"><span>예상 효과</span><b>릴스 주 1회 → 주 3회</b><b>Growth 진단 62 → 70점</b><small>영상 부족이 약한 점 3번으로 나와서 추천했어요</small></div></div>
    <div className="myai-actions"><a className="myai-button myai-primary" href="https://higgsfield.ai" target="_blank" rel="noopener">Higgsfield 열기 ↗</a><a className="myai-button" data-add href="/skills">My Skills에 연결</a></div><span className="a-src">이미지 · 공식 링크 미리보기 · higgsfield.ai</span></div>
    <div className="r"><img src="/apps/og-higgsfield.webp" alt="Higgsfield 대표 게시물" /></div></article>
    <div className="sec-t" style={{display:'flex',justifyContent:'space-between',margin:'18px 2px 0'}}><h2 style={{fontSize:'16px'}}>내 사업에 맞는 앱</h2><small>{tab === '추천' ? '옆으로 넘겨 보기 · 1인 판매자 추천 순' : label}</small></div>
    {empty && <div className="myai-glass" style={{marginTop:'10px'}}><p className="myai-note">아직 {label} 분류에 추천할 앱이 없어요. 비서에게 물어보면 찾아 드릴게요.</p><div className="myai-actions" style={{marginTop:'10px'}}><button className="myai-button" data-prompt={`${label}에 쓸 만한 AI 앱 추천해줘`}>비서에게 물어보기</button></div></div>}
    <div className="a-rail-wrap" hidden={empty}><button className="a-nav l" aria-label="이전">‹</button><div className="a-rail"><article className="a-card" hidden={!show('capcut')}><div className="th"><img src="/apps/og-capcut.webp" alt="CapCut 대표 화면" /><span className="b"><span className="g-badge g-mine">내 사업 추천</span></span></div><div className="bd"><span className="a-logo"><i style={{padding:'0',overflow:'hidden',background:'#fff'}}><img src="/apps/icon-capcut.png" alt="" style={{width:'100%',height:'100%'}} /></i>CapCut</span><p>릴스 영상 편집 · 자동 자막 · 상품 광고 템플릿으로 <b style={{color:'#e3d3ff'}}>투운사 릴스</b>를 마무리</p><div className="row"><span className="a-src">무료 + 유료</span><a className="myai-button" href="https://www.capcut.com" target="_blank" rel="noopener">열기 ↗</a></div></div></article><article className="a-card" hidden={!show('miricanvas')}><div className="th"><img src="/apps/og-miricanvas.webp" alt="미리캔버스 대표 화면" /><span className="b"><span className="g-badge" style={{background:'#fff',color:'#111'}}>국내</span></span></div><div className="bd"><span className="a-logo"><i style={{padding:'0',overflow:'hidden',background:'#fff'}}><img src="/apps/icon-miricanvas.png" alt="" style={{width:'100%',height:'100%'}} /></i>미리캔버스</span><p>한국어 템플릿이 많아 <b style={{color:'#e3d3ff'}}>카드뉴스 · 상세페이지 · 썸네일</b> 만들기에 딱</p><div className="row"><span className="a-src">무료 + 유료</span><a className="myai-button" href="https://www.miricanvas.com" target="_blank" rel="noopener">열기 ↗</a></div></div></article><article className="a-card" hidden={!show('canva')}><div className="th"><img src="/apps/og-canva.webp" alt="Canva 대표 화면" /><span className="b"><span className="g-badge g-hot">HOT</span></span></div><div className="bd"><span className="a-logo"><i style={{padding:'0',overflow:'hidden',background:'#fff'}}><img src="/apps/icon-canva.png" alt="" style={{width:'100%',height:'100%'}} /></i>Canva</span><p>영상 · 프레젠테이션 · SNS 디자인을 AI로 한 번에</p><div className="row"><span className="a-src">무료 + 유료</span><a className="myai-button" href="https://www.canva.com" target="_blank" rel="noopener">열기 ↗</a></div></div></article><article className="a-card" hidden={!show('vrew')}><div className="th"><img src="/apps/og-vrew.webp" alt="Vrew 대표 화면" /><span className="b"><span className="g-badge" style={{background:'#fff',color:'#111'}}>국내</span></span></div><div className="bd"><span className="a-logo"><i style={{padding:'0',overflow:'hidden',background:'#fff'}}><img src="/apps/icon-vrew.png" alt="" style={{width:'100%',height:'100%'}} /></i>Vrew</span><p>강의 녹음 → <b style={{color:'#e3d3ff'}}>자막 달린 설명 영상</b> · AI 목소리로 숏폼 제작</p><div className="row"><span className="a-src">무료 + 유료</span><a className="myai-button" href="https://vrew.ai/ko/" target="_blank" rel="noopener">열기 ↗</a></div></div></article><article className="a-card" hidden={!show('notion')}><div className="th"><img src="/apps/og-notion.webp" alt="Notion 대표 화면" /><span className="b"><span className="g-badge g-new">NEW</span></span></div><div className="bd"><span className="a-logo"><i style={{padding:'0',overflow:'hidden',background:'#fff'}}><img src="/apps/icon-notion.png" alt="" style={{width:'100%',height:'100%'}} /></i>Notion</span><p>노션 템플릿 판매 · 사업 기록 정리 · AI 에이전트로 업무 자동화</p><div className="row"><span className="a-src">무료 + 유료</span><a className="myai-button" href="https://www.notion.com/ko" target="_blank" rel="noopener">열기 ↗</a></div></div></article></div><button className="a-nav r" aria-label="다음">›</button></div>
  </section>
  );
}
