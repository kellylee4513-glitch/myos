'use client';
import { useRef } from 'react';
import { BRAIN_ADD_EVENT, BrainItems } from '../memory/brain-items';
import { MemoryImport } from '../memory/memory-import';
import { useBrain } from '../shell/use-brain';
import { BRAIN_KIND_LABEL, BRAIN_KINDS, brainScore, FULL_COUNT } from '../../lib/brain-score';
// design/package-v5 #memory 시안 그대로 · 완성도는 저장된 기억으로 계산 (lib/brain-score)
export function MemoryView() {
  const { items } = useBrain();
  const sc = brainScore(items ?? []);
  const pct = items ? `${sc.overall}%` : '…';
  const weak = BRAIN_KIND_LABEL[sc.weakest];
  const need = FULL_COUNT - sc.counts[sc.weakest];
  const hint = sc.overall >= 100 ? <>기억이 충분해요.<br />새 소식은 빠른 기록으로 남겨 주세요.</> : <>{weak} 정보 {need}개만 더 알려주면<br />제안이 훨씬 정확해져요.</>;
  // 완성도가 낮으면 가져오기 카드를 맨 위에 크게. 처음 불러온 값으로 자리를 정한다 (저장 후 자리가 바뀌면 결과 문구가 사라져서)
  const first = useRef<boolean | null>(null);
  if (items && first.current === null) first.current = sc.overall < 70;
  const low = first.current === true;
  const fill = () => window.dispatchEvent(new CustomEvent(BRAIN_ADD_EVENT, { detail: sc.weakest }));
  return (
<section id="memory" className="myai-page">
    <header className="myai-welcome"><h1>사업 기억</h1><p>모든 글·영상·PDF에 자동으로 적용되는 내 사업 정보예요.</p></header>
    <div className="x-grid">
      {low && <MemoryImport items={items ?? []} prominent />}
      <article className="myai-glass x-5"><div className="myai-head"><span className="myai-icon">◎</span><h2>완성도</h2><small style={{marginLeft:'auto'}}>{pct}</small></div>
        <div style={{display:'flex',gap:'16px',alignItems:'center',marginTop:'10px'}}><div className="x-ring" style={{ ['--p' as string]: items ? sc.overall : 0 }} role="img" aria-label={`완성도 ${pct}`}>{pct}</div><p style={{fontSize:'13px'}}>{items ? hint : '불러오는 중…'}</p></div>
        <div className="x-bars" style={{marginTop:'14px'}}>{BRAIN_KINDS.map(k => <div key={k} className={'x-bar' + (sc.byKind[k] < 50 ? ' low' : '')}><span>{BRAIN_KIND_LABEL[k]}</span><i><b style={{width:`${sc.byKind[k]}%`}}></b></i><span>{sc.byKind[k]}%</span></div>)}</div>
        <div className="myai-actions" style={{marginTop:'14px'}}><button className="myai-button myai-primary" onClick={fill}>{weak} 정보 채우기</button><button className="myai-button" data-record>빠른 기록으로 추가</button></div></article>
      <article className="myai-glass x-7"><div className="myai-head"><span className="myai-icon myai-rose">◆</span><h2>브랜드 가이드</h2><span className="myai-pill" style={{marginLeft:'auto'}}>모든 결과물에 적용</span></div>
        <div className="x-row"><span>색</span><div className="x-sw"><i style={{background:'#000'}}></i><i style={{background:'#fff'}}></i><i style={{background:'#ffd400'}}></i><i style={{background:'#1b2a4a'}}></i><i style={{background:'#c9a44c'}}></i></div></div>
        <div className="x-row"><span>제목 글꼴</span><span className="x-font">차이 활짝체</span></div>
        <div className="x-row"><span>소개글</span><span>"퇴근 후 1시간으로 자격증 합격하기"</span></div>
        <div className="x-row"><span>말투</span><span>친근한 존댓말 · 전문 용어는 쉽게 · 이모지 1~2개</span></div>
        <div className="x-row"><span>피하는 표현</span><span>"무조건 합격", "오늘만 특가"</span></div></article>
      <BrainItems items={items ?? []} />
      {first.current === false && <MemoryImport items={items ?? []} prominent={false} />}
    </div>
  </section>
  );
}
