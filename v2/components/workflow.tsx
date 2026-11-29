'use client';

import { useState } from 'react';
import { Check, Clapperboard, FileText, GitFork, ImageIcon, Pause, Play, RotateCcw, Search, Send, Sparkles } from 'lucide-react';
import { stages } from '../lib/demo';
import { Action, Panel } from './ui';

const agents = [
  { name: '분석 에이전트', job: '상품 장점 5개 추출', icon: Search, log: '타깃 "시험 6주 전 직장인" 확정', start: 0, len: 2 },
  { name: '기획 에이전트', job: '경쟁사 광고 12개 분석', icon: Sparkles, log: '광고 콘셉트 3안 정리', start: 1, len: 3 },
  { name: '대본 에이전트', job: '15초 릴스 대본 2개 · 내 말투', icon: FileText, log: '릴스 대본 2개 완성, 승인 요청', start: 3, len: 2 },
  { name: '이미지 에이전트', job: '커버 이미지 프롬프트 3안', icon: ImageIcon, log: '커버 이미지 3안 생성', start: 5, len: 2 },
  { name: '게시 에이전트', job: '캡션 · 해시태그 · 예약 발행', icon: Send, log: '밤 9시 예약 발행 완료', start: 7, len: 1 },
];
const times = ['09:15', '09:20', '09:25', '09:30', '09:35', '09:40', '09:45', '09:50'];
const draft = '"시험 2주 전, 저는 이 한 장으로 3과목을 정리했어요"';

/** 진행 중인 워크플로: 에이전트 흐름, 작업 목록, 타임라인, 실행 로그, 승인, 성과 */
export function WorkflowBoard({ step, setStep, onEdit }: { step: number; setStep: (n: number) => void; onEdit: () => void }) {
  const [paused, setPaused] = useState(false);
  const status = (i: number) => (i < step ? 'done' : i === step ? (paused ? 'paused' : 'wait') : 'idle');
  const label = { done: '완료', wait: '승인 대기', paused: '일시 정지', idle: '대기' } as const;
  const finished = step >= stages.length;
  const progress = Math.round((Math.min(step, stages.length) / stages.length) * 100);
  const logs = agents.slice(0, Math.min(step + 1, agents.length)).map((a, i) => ({ t: times[a.start + a.len - 1], name: a.name, text: i < step ? a.log : a.job + ' 진행 중', i })).reverse();

  return <div className="wf">
    <div className="wf-bar">
      <span className="pill green"><i className="dot" style={{ background: '#64e0ae', boxShadow: 'none' }} />{finished ? '완료' : paused ? '일시 정지' : '실행 중'}</span>
      <span className="muted">PDF 광고 만들기 · 이미지·영상 도구 2개 연결됨</span>
      <span className="wf-bar-r">
        {!finished && <Action onClick={() => setPaused(!paused)}>{paused ? <><Play size={14} /> 다시 실행</> : <><Pause size={14} /> 일시 정지</>}</Action>}
        <Action onClick={() => { setStep(0); setPaused(false); }}><RotateCcw size={14} /> 처음부터</Action>
      </span>
    </div>

    <section className="panel wf-stage" aria-label="에이전트 흐름">
      <svg className="wf-lines" viewBox="0 0 1000 420" preserveAspectRatio="none" aria-hidden="true">
        <defs><filter id="wfglow"><feGaussianBlur stdDeviation="5" /></filter></defs>
        {[['M215 205 C300 205 300 85 385 85', 0], ['M615 85 C700 85 700 205 785 205', 1], ['M785 225 C700 225 700 335 615 335', 2], ['M385 335 C300 335 300 335 215 335', 3]].map(([d, i]) => {
          const on = (i as number) < step;
          return <g key={i as number}>
            {on && <path d={d as string} className="wf-glow" filter="url(#wfglow)" />}
            <path d={d as string} className={'wf-pipe ' + (on ? 'on' : '')} />
          </g>;
        })}
      </svg>
      {agents.map((a, i) => {
        const s = status(i); const Icon = a.icon;
        return <article key={a.name} className={'wf-agent wf-a' + i + ' ' + s}>
          <span className="wf-tag">{label[s]}</span>
          <div className="wf-card">
            <span className="wf-ring">{s === 'done' ? <Check size={18} /> : <Icon size={18} />}</span>
            <div><strong>{a.name}</strong><small>{a.job}</small><i className="wf-prog"><b style={{ width: s === 'done' || s === 'wait' ? '100%' : s === 'paused' ? '60%' : '0%' }} /></i></div>
          </div>
        </article>;
      })}
    </section>

    <div className="wf-grid">
      <Panel title="작업 목록" icon={<GitFork size={17} />} className="wf-tasks" extra={<span className="muted">{agents.length}개</span>}>
        <table className="wf-table"><thead><tr><th>우선순위</th><th>작업</th><th>에이전트</th><th>상태</th></tr></thead>
          <tbody>{agents.map((a, i) => { const s = status(i); return <tr key={a.name}>
            <td><span className={'pill ' + (i < 3 ? 'wf-hi' : 'amber')}>{i < 3 ? '높음' : '보통'}</span></td>
            <td>{a.job.split(' · ')[0]}</td><td className="muted">{a.name.replace(' 에이전트', '')}</td>
            <td><span className={'pill ' + (s === 'done' ? 'green' : s === 'idle' ? 'wf-idle' : '')}>{label[s]}</span></td></tr>; })}</tbody></table>
      </Panel>

      <Panel title="워크플로 타임라인" icon={<Clapperboard size={17} />} className="wf-time" extra={<span className="muted">오늘</span>}>
        <div className="wf-axis">{times.map(t => <span key={t}>{t}</span>)}</div>
        <div className="wf-rows">{agents.map((a, i) => { const s = status(i); return <div key={a.name} className="wf-row">
          <span>{a.name.replace(' 에이전트', '')}</span>
          <div className="wf-track"><b className={s} style={{ left: (a.start / times.length) * 100 + '%', width: (a.len / times.length) * 100 + '%' }}>{label[s]}</b></div>
        </div>; })}</div>
      </Panel>

      <Panel title="실행 로그" icon={<FileText size={17} />} className="wf-log" extra={<span className="muted">실시간</span>}>
        <div className="items">{logs.map(l => <div className="item" key={l.i}><time className="muted">{l.t}</time><i className="dot" /><span>{l.name.replace(' 에이전트', '')}: {l.text}</span></div>)}</div>
      </Panel>

      <section className="panel wf-approve" aria-live="polite">
        <header className="panel-head"><span><img src="/assets/orb.webp" alt="" className="wf-orb" /><h2>{finished ? '모든 단계를 완료했어요' : '승인이 필요해요'}</h2></span></header>
        {finished ? <p>밤 9시 예약 발행까지 끝났어요. 성과는 My Growth에서 확인할 수 있어요.</p> : <>
          <p className="wf-quote">{step === 2 ? draft : agents[step].job}</p>
          <small className="muted">{agents[step].name} · 내 말투 일치도 91%</small>
          <div className="inline-actions"><Action primary onClick={() => { setStep(step + 1); setPaused(false); }}>승인하고 계속</Action><Action onClick={onEdit}>수정 요청</Action></div>
        </>}
      </section>

      <Panel title="성과" icon={<Sparkles size={17} />} className="wf-kpi">
        <div className="wf-kpis">
          <div><small>평균 소요</small><strong>42분</strong></div>
          <div><small>성공률</small><strong>98%</strong></div>
          <div><small>완료 작업</small><strong>{124 + Math.min(step, stages.length)}</strong></div>
          <div className="wf-donut" style={{ ['--p' as string]: progress + '%' }}><span>{progress}%</span></div>
        </div>
      </Panel>
    </div>
  </div>;
}
