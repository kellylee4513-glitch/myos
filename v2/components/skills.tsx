'use client';

import { useRef, useState, type ReactNode } from 'react';
import { ReactFlow, ReactFlowProvider, Background, Controls, Handle, Position, addEdge, applyNodeChanges, applyEdgeChanges, type Node, type Edge, type NodeProps, type Connection, type NodeChange, type EdgeChange } from '@xyflow/react';
import { Brain, Check, CirclePlay, FileText, ListChecks, Plus, RefreshCw, RotateCcw, Share2, Sparkles, Star, Undo2 } from 'lucide-react';
import { useLocal } from '../lib/use-local';
import { RULE, sampleDrafts, skills } from '../lib/demo';
import { Action, Panel } from './ui';

type SkillNode = Node<{ title: string; tag: string; rows: [string,string][] }, 'skill'>;
type Graph = { nodes: SkillNode[]; edges: Edge[] };
const icons = { input: CirclePlay, brain: Brain, generate: Sparkles, rules: ListChecks, feedback: Star, learn: RotateCcw };

function NodeCard({ id, data, selected }: NodeProps<SkillNode>) {
  const Icon = icons[id as keyof typeof icons] || Sparkles;
  return <article className={'graph-node ' + (selected ? 'selected' : '')}>
    <Handle type="target" position={Position.Left} aria-label="입력 연결점" />
    <strong><span className="icon-tile"><Icon size={15}/></span>{data.title}<small>{data.tag}</small></strong>
    <dl>{data.rows.map(([name,value], i) => <div key={i}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
    <Handle type="source" position={Position.Right} aria-label="출력 연결점" />
  </article>;
}
const nodeTypes = { skill: NodeCard };

function makeGraph(skill: (typeof skills)[number]): Graph {
  const nodes: SkillNode[] = [
    { id:'input', type:'skill', position:{x:35,y:65}, data:{ title:'시작', tag:'입력', rows:[['요청',skill.detail],['주제',skill.topic]] } },
    { id:'brain', type:'skill', position:{x:325,y:25}, data:{ title:'My Brain 불러오기', tag:'기억', rows:[['말투','친근한 존댓말'],['고객','20~30대 직장인'],['상품','투운사 요약 PDF'],['피하는 표현','무조건 합격']] } },
    { id:'generate', type:'skill', position:{x:630,y:90}, data:{ title:'콘텐츠 생성', tag:'AI', rows:[['모델','Claude · 예시'],['형식',skill.detail],['개수','5개']] } },
    { id:'rules', type:'skill', position:{x:325,y:325}, data:{ title:'규칙 적용', tag:'규칙', rows:[['말투','전문적이지만 쉽게'],['광고','과도한 광고 문구 금지']] } },
    { id:'feedback', type:'skill', position:{x:630,y:370}, data:{ title:'결과 평가', tag:'피드백', rows:[['마음에 듦','3개'],['너무 광고 같음','1개'],['너무 딱딱함','1개']] } },
    { id:'learn', type:'skill', position:{x:35,y:390}, data:{ title:'규칙 학습', tag:'학습', rows:[['규칙 후보','짧은 대화체']] } },
  ];
  const edges = [['input','brain'],['brain','generate'],['generate','rules'],['rules','feedback'],['feedback','learn'],['learn','brain']].map(([source,target],i) => ({ id:source+'-'+target, source,target, animated:i===2, style: i>=4 ? { strokeDasharray:'6 5' } : undefined }));
  return {nodes,edges};
}

export function SkillsEditor({ skill, rules, onRules, openAssistant, aside }: { skill: (typeof skills)[number]; rules:string[]; onRules: (rules:string[])=>void; openAssistant:()=>void; aside?: ReactNode }) {
  const [rerun, setRerun] = useState(false);
  const approved = rules.includes(RULE);
  const drafts = sampleDrafts(skill);
  const [saved, setSaved] = useLocal<Graph | null>('graph.'+skill.id,null);
  const [draft, setDraft] = useState<Graph | null>(null);
  const [last, setLast] = useState<Graph | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [result, setResult] = useState(false);
  const draggingFrom = useRef<Graph | null>(null);
  const graph = draft ?? saved ?? makeGraph(skill);
  const selected = graph.nodes.find(node=>node.id===selectedId);

  function update(next: Graph) {
    setLast(graph);
    setDraft(next);
    setNotice('');
  }
  function nodesChanged(changes: NodeChange<SkillNode>[]) {
    const selection = changes.find(change=>change.type==='select'&&change.selected);
    if (selection?.type==='select') setSelectedId(selection.id);
    if (changes.every(change=>change.type==='dimensions'||change.type==='select')) return;
    const removed = new Set(changes.flatMap(change=>change.type==='remove'?[change.id]:[]));
    if (changes.some(change=>change.type==='position'&&change.dragging)) {
      if (!draggingFrom.current) draggingFrom.current = graph;
      setDraft({...graph,nodes:applyNodeChanges(changes,graph.nodes)});
      return;
    }
    const next = { nodes:applyNodeChanges(changes,graph.nodes), edges:graph.edges.filter(edge=>!removed.has(edge.source)&&!removed.has(edge.target)) };
    if (draggingFrom.current) {
      setLast(draggingFrom.current);
      draggingFrom.current = null;
      setDraft(next);
      setNotice('');
      return;
    }
    update(next);
  }
  function edgesChanged(changes: EdgeChange[]) {
    if (changes.every(change=>change.type==='select')) return;
    update({...graph,edges:applyEdgeChanges(changes,graph.edges)});
  }
  function connect(connection: Connection) {
    if (connection.source === connection.target) return;
    update({...graph,edges:addEdge(connection,graph.edges)});
  }
  function addNode() {
    const id = crypto.randomUUID();
    const offset = Math.max(0, graph.nodes.length - 6) * 25;
    update({...graph,nodes:[...graph.nodes,{id,type:'skill',position:{x:220+offset,y:185+offset},data:{title:'새 노드',tag:'사용자',rows:[['동작','노드 설정에서 수정']]}}]});
    setSelectedId(id);
  }
  async function share() {
    try {
      const link = new URL(location.href);
      link.searchParams.set('skill',skill.id);
      await navigator.clipboard.writeText(link.href);
      setNotice('스킬 링크를 복사했어요. 편집 내용은 이 브라우저에 저장돼요.');
    } catch { setNotice('브라우저 권한 때문에 링크를 복사하지 못했어요.'); }
  }
  return <>
    <header className="view-title"><div><p className="eyebrow">WORKSPACE / MY SKILLS</p><h1>{skill.name}</h1><p>노드를 연결해 작업 순서와 규칙을 정하세요.</p></div><span className="pill">v3 · {skill.status}</span></header>
    <div className="editor-actions"><Action onClick={addNode}><Plus size={16}/> 노드 추가</Action><Action onClick={()=>{if(last){setDraft(last);setLast(null);setNotice('이전 변경을 되돌렸어요.');}}}><Undo2 size={16}/> 되돌리기</Action><Action onClick={share}><Share2 size={15}/> 공유</Action><Action onClick={()=>{setResult(true);setNotice('샘플 테스트를 완료했어요.');}}>테스트 실행</Action><Action onClick={()=>{setSaved(graph);setNotice('이 브라우저에 스킬을 저장했어요.');}}><Check size={16}/> 스킬 저장</Action><Action primary onClick={()=>{setRerun(approved);setNotice(approved?'승인한 규칙으로 다시 실행했어요. 승인 후 예시가 최신 결과예요.':'아직 승인한 규칙이 없어요. 규칙을 승인하면 다음 실행에 반영돼요.');}}><RefreshCw size={15}/> 다시 실행</Action><button className="button assistant-trigger" onClick={openAssistant}>스킬 도우미</button></div>
    <div className="editor-canvas" aria-label="워크플로우 편집기">
    <ReactFlowProvider><ReactFlow nodes={graph.nodes.map(node=>({...node,selected:node.id===selectedId}))} edges={graph.edges} nodeTypes={nodeTypes} onNodesChange={nodesChanged} onEdgesChange={edgesChanged} onConnect={connect} onNodeClick={(_,node)=>setSelectedId(node.id)} onPaneClick={()=>setSelectedId(null)} fitView fitViewOptions={{padding:.12}} minZoom={.22} maxZoom={2} defaultEdgeOptions={{ type:'smoothstep' }} deleteKeyCode={['Backspace','Delete']} connectOnClick>
      <Background color="#37294d" gap={19} size={1}/><Controls position="bottom-left" showInteractive={false}/>
    </ReactFlow></ReactFlowProvider>
    <span className="canvas-count pill">노드 {graph.nodes.length}개 · 연결 {graph.edges.length}개</span></div>
    <p className="editor-status" role="status">{notice || '노드를 누르면 설정을 열 수 있어요. 연결점을 차례로 누르거나 끌어 연결하세요.'}</p>
    <div className="compare">
      <section className="panel compare-card"><header className="panel-head"><span><span className="icon-tile"><FileText size={16}/></span><h2>기존 결과</h2></span><span className="pill">샘플</span></header>
        <p className="compare-sub">규칙 변경 전 생성된 초안이에요.</p>
        <div className="compare-body">{drafts.before.map((line,i)=><p key={i}>{line}</p>)}</div></section>
      <section className={'panel compare-card after '+(approved?'on':'')}><header className="panel-head"><span><span className="icon-tile"><Sparkles size={16}/></span><h2>{rerun&&approved?'최신 결과 · 다시 실행':'승인 후 예시'}</h2></span><span className={'pill '+(approved?'green':'')}>{approved?'규칙 적용됨':'승인 대기'}</span></header>
        <p className="compare-sub">같은 입력에 &lsquo;{RULE}&rsquo; 규칙을 적용한 초안이에요.</p>
        <div className="compare-body">{drafts.after.map((line,i)=><p key={i}>{line}</p>)}<p className="compare-last">{drafts.last}</p></div></section>
    </div>
    {aside}
    {selected && <Panel title="노드 설정"><form className="inspector" key={selected.id} onSubmit={event=>{event.preventDefault();const form=new FormData(event.currentTarget);const title=String(form.get('title')).trim();const rows=selected.data.rows.map(([name],i):[string,string]=>[name,String(form.get('row'+i)).trim()]);if(title)update({...graph,nodes:graph.nodes.map(node=>node.id===selectedId?{...node,data:{...node.data,title,rows}}:node)});}}>
      <label>이름 <input name="title" required maxLength={40} defaultValue={selected.data.title}/></label>
      {selected.data.rows.map(([name,value],i)=><label key={i}>{name} <input name={'row'+i} maxLength={80} defaultValue={value}/></label>)}
      <button className="button primary" type="submit">적용</button><Action onClick={()=>{nodesChanged([{type:'remove',id:selected.id}]);setSelectedId(null);}}>노드 삭제</Action>
    </form></Panel>}
    <Panel title="학습할 규칙" icon={<ListChecks size={16}/>} className="rules-panel">
      <p>승인한 규칙은 이 브라우저의 샘플 테스트에 사용됩니다.</p>
      <div className="inline-actions">{['질문으로 시작하기',RULE].map(rule=><Action key={rule} primary={rules.includes(rule)} onClick={()=>onRules(rules.includes(rule)?rules.filter(r=>r!==rule):[...rules,rule])}>{rules.includes(rule)?'✓ ': '+ '}{rule}</Action>)}</div>
    </Panel>
    {result && <Panel title="샘플 테스트 결과" icon={<Sparkles size={16}/>} className="rules-panel"><p>{rules.includes('질문으로 시작하기')?'오늘 어떤 공부 습관을 바꿔볼까요? ':''}{skill.topic} 주제로 {skill.name} 초안을 준비했습니다.</p><p>현재 편집본에 노드 {graph.nodes.length}개와 연결 {graph.edges.length}개가 있고, 승인된 규칙은 {rules.length}개입니다.</p>{rules.includes(RULE)&&<p>더 자세한 내용은 샘플 자료에서 확인해 보세요.</p>}</Panel>}
  </>;
}
