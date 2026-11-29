'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, Bell, Layers, BookOpen, Brain, CalendarDays, ChartNoAxesColumnIncreasing, Check, ChevronRight, CircleHelp, Command, GitFork, House, LayoutGrid, Lightbulb, LockKeyhole, Search, Settings, Sparkles, Target, Users, X } from 'lucide-react';
import { ideas, LEGACY_RULE, memories, prompts, replies, RULE, skills, stages, tasks, type View } from '../lib/demo';
import { RuleApproval, type ApprovalState } from './rule-approval';
import { useLocal } from '../lib/use-local';
import { Action, Panel, TextBar, Trend } from './ui';
import { SkillsEditor } from './skills';
import { WorkflowBoard } from './workflow';

const nav = [
  { view:'home', name:'홈', icon:House }, { view:'brain', name:'My Brain', icon:Brain },
  { view:'skills', name:'My Skills', icon:LayoutGrid }, { view:'workflow', name:'My Workflow', icon:GitFork },
  { view:'growth', name:'My Growth', icon:ArrowUpRight }, { view:'schedule', name:'일정 관리', icon:CalendarDays },
  { view:'goals', name:'목표 관리', icon:Target }, { view:'knowledge', name:'지식 저장', icon:BookOpen },
  { view:'settings', name:'설정', icon:Settings },
] as const;
const customers = ['김○○ · 시청 후기','이○○ · 3과목 문의','박○○ · 기출 자료 문의'];
const labels = ['후기 요청','답장 필요','알림 예약'];
const tips = ['질문으로 시작하기',RULE];
type Message = { role:'user'|'assistant'; content:string };
const route = (view:View) => view==='home' ? '/' : '/'+view;
const asset = (name:string) => '/assets/'+name+'.webp';

export function Workspace({ view }: { view: View }) {
  const skillId = useSearchParams().get('skill');
  const [customSkills,setCustomSkills] = useLocal<typeof skills>('custom.skills',[]);
  const allSkills = [...skills,...customSkills];
  const skill = allSkills.find(item=>item.id===skillId) || skills[0];
  const [messages,setMessages] = useLocal<Message[]>('chat.'+(view==='skills'?'skills':'home'),[]);
  const [rulesBySkill,setRulesBySkill] = useLocal<Record<string,string[]>>('rules',{});
  const rules = (rulesBySkill[skill.id] || []).map(rule=>rule===LEGACY_RULE?RULE:rule);
  const [held,setHeld] = useLocal<Record<string,boolean>>('approval.held',{});
  const [done,setDone] = useLocal<string[]>('tasks',[]);
  const [savedIdeas,setSavedIdeas] = useLocal<string[]>('ideas',[]);
  const [step,setStep] = useLocal('workflow',2);
  const [notes,setNotes] = useLocal<string[]>('notes',[]);
  const [assistant,setAssistant] = useState(false);
  const [period,setPeriod] = useState(0);
  const [search,setSearch] = useState('');
  const [dialog,setDialog] = useState<'brief'|'actions'|'customers'|'search'|'plan'|'new'|null>(null);
  const isSkill = view==='skills';
  const active = nav.find(item=>item.view===view) || nav[0];

  useEffect(()=>{
    const shortcut = (event:KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase()==='k') { event.preventDefault(); setDialog('search'); }
      if (event.key==='Escape') { setDialog(null); setAssistant(false); }
    };
    window.addEventListener('keydown',shortcut);
    return ()=>window.removeEventListener('keydown',shortcut);
  },[]);

  function send(message:string) {
    const reply = isSkill ? '샘플 분석이에요. 첫 문장을 질문으로 시작하고, 구매 안내는 마지막 한 줄에 넣으면 더 읽기 쉬워요.' : replies[prompts.indexOf(message)] || '샘플 응답이에요. 오늘의 브리핑부터 확인하고, 바로 실행할 작업을 하나 골라 보세요.';
    setMessages(previous=>[...previous,{role:'user',content:message},{role:'assistant',content:reply}].slice(-30) as Message[]);
    setAssistant(true);
  }
  function toggleTask(task:string) { setDone(previous=>previous.includes(task)?previous.filter(value=>value!==task):[...previous,task]); }
  function setRules(next:string[]) { setRulesBySkill(previous=>({...previous,[skill.id]:next})); }
  const approvalState:ApprovalState = rules.includes(RULE)?'approved':held[skill.id]?'held':'pending';
  const approval = (className:string, chat?:()=>void) => <RuleApproval className={className} state={approvalState} onHold={()=>setHeld({...held,[skill.id]:true})} onApprove={()=>{setRules([...new Set([...rules,RULE])]);setHeld({...held,[skill.id]:false});}} onChat={chat}/>;
  const [narrow,setNarrow] = useState(false);
  useEffect(()=>{const media=matchMedia('(max-width:700px)');const sync=()=>setNarrow(media.matches);sync();media.addEventListener('change',sync);return ()=>media.removeEventListener('change',sync);},[]);
  function chooseSkill(id:string) {
    const url=new URL(location.href);
    url.searchParams.set('skill',id);
    history.replaceState(null,'',url);
  }
  const brief = <Panel title="오늘의 맞춤 브리핑" className="brief" icon={<ChartNoAxesColumnIncreasing size={17}/>}>
    <div className="brief-copy"><p className="eyebrow">DAILY BRIEF</p><h3>지금은 신뢰를<br className="desktop-only"/> 쌓을 타이밍이에요.</h3><p>투운사 PDF 문의가 늘었어요.<br/>구매자 후기와 미리보기를 먼저 보여주세요.</p><Action onClick={()=>setDialog('brief')}>자세히 보기 <ArrowRight size={15}/></Action></div>
    <img className="crystal" src={asset('crystal')} alt="" />
  </Panel>;
  const actions = <Panel title="오늘의 액션" className="actions" icon={<Lightbulb size={17}/>} extra={<span className="muted">{tasks.length-done.length}건 남음</span>}>
    <div className="items">{tasks.map(task=><button className="item" key={task} onClick={()=>toggleTask(task)} aria-pressed={done.includes(task)}><span className={'check '+(done.includes(task)?'checked':'')}>{done.includes(task)&&<Check size={13}/>}</span><span>{task}</span></button>)}</div>
  </Panel>;
  const metrics = <Panel title="나의 성장 지표" className="metrics" icon={<ArrowUpRight size={17}/>} extra={<select aria-label="수익 기간" value={period} onChange={e=>setPeriod(Number(e.target.value))}><option value={0}>이번 달</option><option value={1}>지난 달</option></select>}>
    <div className="metric-row"><div className="metric-value"><span>샘플 수익</span><strong>{period?'1,114,000':'1,248,000'}<small>원</small></strong><span className="purple">{period?'▲ 5%':'▲ 12%'}<span className="desk-only"> · 목표 달성률 {period?69:78}%</span></span></div><i className="metric-divider"/><div className="metric-goal"><span>목표 달성률</span><strong>{period?69:78}%</strong><Trend variant={period}/></div></div><div className="metric-foot"><span>판매 {period?114:127}건</span><span>평균 9,800원</span></div>
  </Panel>;
  const roster = <Panel title="AI 스킬 팀" className="roster" icon={<LayoutGrid size={17}/>} extra={<Link className="quiet" href="/skills">전체 보기 <ChevronRight size={13}/></Link>}><div className="skill-grid">{allSkills.map(item=><Link href={'/skills?skill='+item.id} key={item.id}><strong>{item.name}</strong><small>{item.detail}</small><span className={'pill '+(item.status==='사용 가능'?'green':item.status==='개선 필요'?'amber':'')}>{item.status}</span></Link>)}<button className="new-skill" onClick={()=>setDialog('new')}>＋ 새 스킬</button></div></Panel>;
  const timeline = <Panel title="기억 타임라인" className="timeline" icon={<Brain size={17}/>} extra={<Link className="quiet" href="/brain">My Brain <ChevronRight size={13}/></Link>}><div className="items">{memories.map((memory,i)=><div className="item" key={memory}><i className="dot"/><span>{memory}</span><small>{['오늘','어제','11/26','11/24'][i]}</small></div>)}</div></Panel>;
  const customersPanel = <Panel title="고객 레이더" className="customers" icon={<Users size={17}/>}>
    <div className="items">{customers.map((name,i)=><div className="item" key={name}><span className="initial">{name[0]}</span><span>{name}</span><small className={'pill '+['','amber','green'][i]}>{labels[i]}</small></div>)}</div><Action onClick={()=>setDialog('customers')}>전체 고객 <ArrowRight size={15}/></Action>
  </Panel>;
  const ideasPanel = <Panel title="아이디어 보관함" className="ideas" icon={<Lightbulb size={17}/>}><div className="items">{ideas.map((idea,i)=><button aria-pressed={savedIdeas.includes(idea)} className="item" key={idea} onClick={()=>setSavedIdeas(savedIdeas.includes(idea)?savedIdeas.filter(item=>item!==idea):[...savedIdeas,idea])}><span>{idea}</span><small className={'pill '+(savedIdeas.includes(idea)?'green':'')}>{savedIdeas.includes(idea)?'저장됨':['릴스','블로그','캐러셀','상품'][i]}</small></button>)}</div></Panel>;
  const performance = <Panel title="콘텐츠 성과" className="performance" icon={<ChartNoAxesColumnIncreasing size={17}/>} extra={<span className="muted">최근 30일 · 저장 수</span>}>
    <div className="bars" role="img" aria-label="자격증과 자기계발 92건, 공부 루틴 74건, 합격 후기 60건, 상품 소개 27건, 할인 공지 14건">{[92,74,60,27,14].map((n,i)=><div key={n}><span>{n}</span><i style={{height:n+'%'}}/><small>{['자격증','공부 루틴','합격 후기','상품 소개','할인 공지'][i]}</small></div>)}</div>
  </Panel>;
  const workflow = <Panel title="진행 중인 워크플로" className="workflow" icon={<GitFork size={17}/>} extra={<span className="muted">PDF 광고 만들기</span>}>
    <div className="stages">{stages.map((stage,i)=><span key={stage} className={i===step?'current':i<step?'complete':''}>{stage}</span>)}</div>
    <p aria-live="polite">{step===stages.length?'모든 샘플 단계를 완료했어요.':stages[step]+' 단계가 승인을 기다리고 있어요.'}</p>
    <div className="inline-actions">{step<stages.length&&<Action primary onClick={()=>setStep(step+1)}>승인하고 계속</Action>}<Action onClick={()=>setStep(0)}>다시 시작</Action></div>
  </Panel>;

  function otherView():ReactNode {
    switch(view) {
      case 'brain': return <>{timeline}<Panel title="새 기억 추가" icon={<Brain size={17}/>}><TextBar label="새 기억" placeholder="기억할 브랜드 정보를 입력하세요" submit={note=>setNotes([...notes,note])}/><div className="items">{notes.map((note,i)=><div className="item" key={i}><span>{note}</span><button className="quiet" onClick={()=>setNotes(notes.filter((_,j)=>i!==j))}>삭제</button></div>)}</div></Panel></>;
      case 'workflow': return <WorkflowBoard step={step} setStep={setStep} onEdit={()=>send('대본 수정 요청: 더 친근하게 바꿔줘')}/>;
      case 'growth': return <>{metrics}{performance}</>;
      case 'schedule': return <>{actions}<Panel title="오늘의 샘플 일정"><div className="items"><div className="item">10:00 · 원고 검토</div><div className="item">14:00 · 릴스 초안 작성</div></div></Panel></>;
      case 'goals': return <>{metrics}{actions}</>;
      case 'knowledge': return <>{ideasPanel}{timeline}<Panel title="저장한 아이디어">{savedIdeas.length?savedIdeas.map(idea=><div className="item" key={idea}>{idea}</div>):<p>아이디어를 누르면 여기에 표시됩니다.</p>}</Panel></>;
      case 'settings': return <Panel title="데모 작업 공간" icon={<Settings size={17}/>}><p>편집한 스킬, 일정 체크, 메모를 이 브라우저에 저장합니다.</p><Action onClick={()=>setDialog('plan')}>샘플 플랜 보기</Action></Panel>;
      default: return null;
    }
  }

  return <div className="workspace">
    <aside className="sidebar">
      <Link href="/" className="brand"><img src={asset('star')} alt=""/><span><strong>MYAI OS</strong><small>Personal Operating System</small></span></Link>
      <nav aria-label="주 메뉴">{nav.map(({view:target,name,icon:Icon},i)=><div key={target}>{i===5&&<p className="eyebrow nav-label">WORKSPACE</p>}<Link href={route(target)} className={'nav-link '+(view===target?'active':'')} aria-current={view===target?'page':undefined}><Icon size={19}/><span>{name}</span>{target==='skills'&&<small>{allSkills.length}</small>}</Link>
      {target==='skills'&&isSkill&&<div className="skill-nav">{allSkills.map(item=><button className={item.id===skill.id?'chosen':''} key={item.id} onClick={()=>chooseSkill(item.id)}>{item.name}</button>)}</div>}</div>)}</nav>
      <div className="panel plan"><small>샘플 플랜</small><strong>Pro · 29,900원/월</strong><span>AI 크레딧 120 / 300</span><Action onClick={()=>setDialog('plan')}>플랜 보기</Action></div>
    </aside>
    <main className="main">
      <header className="topbar"><Link href="/" className="brand mobile-brand"><img src={asset('star')} alt=""/><span><strong>MYAI OS</strong><small>개인 AI 작업 공간</small></span></Link><button className="search" aria-label="작업 공간 검색" onClick={()=>{setSearch('');setDialog('search');}}><Search size={17}/><span>기억, 스킬, 아이디어 검색</span><kbd><Command size={12}/> K</kbd></button><span className="pill demo"><i/>샘플 데이터</span><span className="privacy pill"><LockKeyhole size={13}/> 브라우저 저장</span><button className="icon-button bell" aria-label="알림" onClick={()=>setDialog('actions')}><Bell size={19}/></button><button aria-label="AI 비서 열기" className="avatar" onClick={()=>setAssistant(true)}><img src={asset('orb')} alt=""/></button></header>
      {view==='home' ? <>
        <section className="hero"><div><h1>Good morning,<br className="mobile-break"/> Suhyeon<span className="cursor">.</span></h1><h2>오늘 무엇을 성장시킬까요?</h2><p>브랜드와 이전 작업을 기억하고 있어요.</p></div><button className="hero-orb" aria-label="AI 비서와 대화" onClick={()=>setAssistant(true)}><img src={asset('orb')} alt=""/></button></section>
        <TextBar label="MYAI에 요청" placeholder={narrow?'무엇이든 물어보세요':'이번 주 개인브랜드 콘텐츠 5개 만들어 줘…'} submit={send} command/>
        <div className="shortcuts">{nav.slice(1,5).map(({view:target,name,icon:Icon},i)=><Link key={target} href={route(target)}><Icon size={22}/><strong>{name}</strong><small>{['브랜드 기억 관리','저장된 업무 능력','자동화 실행','성과와 개선'][i]}</small></Link>)}</div>
        <div className="dashboard">{brief}{actions}{metrics}{customersPanel}{timeline}{roster}{ideasPanel}{performance}{workflow}</div>
      </> : isSkill ? <>
        <label className="skill-select">편집할 스킬 <select value={skill.id} onChange={event=>chooseSkill(event.target.value)}>{allSkills.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <SkillsEditor key={skill.id} skill={skill} rules={rules} onRules={setRules} openAssistant={()=>setAssistant(true)} aside={approval('approval-inline')}/>
      </> : <><header className="view-title"><div><p className="eyebrow">WORKSPACE</p><h1>{active.name}</h1></div></header><div className={view==='workflow'?'':'secondary'}>{otherView()}</div></>}
    </main>
    {assistant&&<button className="shade assistant-shade" aria-label="AI 비서 닫기" onClick={()=>setAssistant(false)}/>}
    <aside className={'assistant-rail '+(assistant?'open':'')} aria-label={isSkill?'스킬 도우미':'MYAI 비서'}>
      {isSkill&&approval('approval-rail')}
      <section className="panel assistant">
        <header><img src={asset('orb')} alt=""/><div><strong>{isSkill?'스킬 도우미':'MYAI'}</strong><small>{isSkill?'이 스킬을 같이 다듬어요':'나를 기억하는 AI 비서'}</small></div><button className="icon-button close-assistant" aria-label="AI 비서 닫기" onClick={()=>setAssistant(false)}><X size={20}/></button></header>
        <div className="chat" aria-live="polite"><div className="bubble">{isSkill?'샘플 결과에서는 질문으로 시작한 콘텐츠의 저장 수가 높았어요. 다음 테스트에 적용할까요?':'좋은 아침이에요, Suhyeon님. 오늘 할 일을 정리하고, 반응이 좋을 만한 콘텐츠를 골라 뒀어요. ✨'}</div>
        {isSkill?<div className="chat-prompts"><button onClick={()=>setRules([...new Set([...rules,...tips])])}>{tips.every(rule=>rules.includes(rule))?'두 규칙 적용됨':'두 규칙 추가'}</button><button onClick={()=>send('이 스킬을 더 좋게 만들려면?')}>하나씩 볼게요</button></div>:<div className="chat-prompts">{prompts.map((prompt,i)=><button key={prompt} onClick={()=>send(prompt)}>{['▦','✦','↗','◎'][i]} {prompt}</button>)}</div>}
        {messages.map((message,i)=><div className={'bubble '+message.role} key={i}>{message.content}</div>)}</div>
        <TextBar label="비서에게 질문" placeholder={isSkill?'스킬에 대해 물어보세요…':'무엇이든 물어보세요…'} submit={send}/>
      </section>
      {!isSkill&&<Panel title="오늘의 인사이트" className="insight" icon={<Sparkles size={16}/>}><p>질문으로 시작한 게시물의 저장 수가 2.3배였어요.</p><div><Trend/><span className="ring">12%</span></div><small>동일 주제 샘플 상위</small></Panel>}
    </aside>
    <nav className="bottom-nav" aria-label="모바일 메뉴"><Link href="/" aria-current={view==='home'?'page':undefined}><House size={19}/>홈</Link><Link href="/skills" aria-current={isSkill?'page':undefined}><Layers size={20}/>스킬</Link><button aria-label="AI 비서 열기" onClick={()=>setAssistant(!assistant)}><img src={asset('orb')} alt=""/></button><Link href="/growth" aria-current={view==='growth'?'page':undefined}><ChartNoAxesColumnIncreasing size={19}/>분석</Link><Link href="/settings" aria-current={view==='settings'?'page':undefined}><Settings size={19}/>설정</Link></nav>
    {dialog&&<Dialog title={{brief:'오늘의 맞춤 브리핑',actions:'오늘의 알림과 액션',customers:'샘플 고객 목록',search:'작업 공간 검색',plan:'샘플 Pro 플랜',new:'새 스킬 만들기'}[dialog]} close={()=>setDialog(null)}>
      {dialog==='brief'&&<><p>후기 요청 DM을 보내고, PDF 미리보기 5페이지를 상품 소개에 배치하세요.</p><Action primary onClick={()=>setDialog('actions')}>오늘의 액션 열기</Action></>}
      {dialog==='actions'&&actions}
      {dialog==='customers'&&customersPanel}
      {dialog==='plan'&&<p>월 29,900원 · 샘플 AI 크레딧 120 / 300. 이 화면에서는 결제가 발생하지 않습니다.</p>}
      {dialog==='new'&&<TextBar label="새 스킬 이름" placeholder="예: 주간 뉴스레터" submit={name=>{const id=crypto.randomUUID();setCustomSkills([...customSkills,{id,name:name.slice(0,40),detail:'새로 만든 스킬',status:'학습 중',topic:name.slice(0,40)}]);setDialog(null);}}/>}
      {dialog==='search'&&<><input className="search-input" aria-label="검색어" placeholder="예: 인스타그램" value={search} onChange={event=>setSearch(event.target.value)}/><div className="items">{[...nav.map(item=>({name:item.name,url:route(item.view)})),...allSkills.map(item=>({name:item.name,url:'/skills?skill='+item.id})),...memories.map(name=>({name,url:'/brain'})),...ideas.map(name=>({name,url:'/knowledge'}))].filter(item=>item.name.toLowerCase().includes(search.trim().toLowerCase())).slice(0,8).map(item=><Link onClick={()=>setDialog(null)} className="item" href={item.url} key={item.name}>{item.name}<ChevronRight size={15}/></Link>)}</div></>}
    </Dialog>}
  </div>;
}

function Dialog({ title, close, children }:{ title:string;close:()=>void;children:ReactNode }) {
  useEffect(()=>{
    const dialog=document.querySelector<HTMLDialogElement>('dialog');
    dialog?.showModal();
    return ()=>dialog?.close();
  },[]);
  return <dialog className="dialog panel" onCancel={event=>{event.preventDefault();close();}} onClick={event=>{if(event.target===event.currentTarget)close();}}><div><header><h2>{title}</h2><button className="icon-button" aria-label="닫기" onClick={close}><X size={20}/></button></header>{children}</div></dialog>;
}
