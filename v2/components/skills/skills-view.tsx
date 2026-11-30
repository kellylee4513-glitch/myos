'use client';
// My Skills: design/package-v5 #skillsp 시안 + 실제 실행(/api/skills/run) · 피드백(/api/skills/feedback) · 규칙 승인(lib/repo)
import { useCallback, useEffect, useRef, useState } from 'react';
import { SKILLS } from '../../lib/ai/skills';
import * as repo from '../../lib/repo';
import { apiFetch } from '../../lib/api';
import { buildPrompt } from '../../lib/ai/prompt';
import type { PostedKind, RuleCandidate, SkillRule, SkillRun, SkillRunResult } from '../../lib/types';
import { HoldForm } from '../approval/preview';

const ICON: Record<string, string> = { blog: '✎', reels: '✦', 'review-dm': '✉' };
const STEPS = ['사업 기억 불러오기', '규칙 적용', '초안 작성', '승인', '게시'];
const DEFAULTS: Record<string, Record<string, string>> = {
  blog: { topic: '투자자산운용사 · 요약 PDF', keyword: '투운사 출제 비중', goal: '검색 유입 → PDF 안내' },
  reels: { product: '투운사 요약 PDF', message: '두꺼운 책 대신 핵심만', length: '30초' },
  'review-dm': { product: '투운사 요약 PDF', customer: '구매 후 1주, 시험 2주 전', benefit: '' },
};
const notify = () => window.dispatchEvent(new Event('myai:data'));

// 화면 상태 기억 (새로고침·이동해도 마지막 입력·결과 유지). resetLocal 이 지우도록 같은 myai.v3. 접두어를 쓴다
const UI = 'myai.v3.ui.';
function uiRead<T>(key: string): T | null {
  try { const raw = localStorage.getItem(UI + key); return raw ? (JSON.parse(raw) as T) : null; } catch { return null; }
}
function uiWrite(key: string, v: unknown): void {
  try { if (v == null) localStorage.removeItem(UI + key); else localStorage.setItem(UI + key, JSON.stringify(v)); } catch { /* 이번 방문 동안만 */ }
}
const runTitle = (r: SkillRun) => r.output.split('\n').find(l => l.trim() && !l.includes('제목 후보'))?.replace(/^\d+\.\s*/, '').slice(0, 28) ?? '결과';
type FbStatus = { kind: 'new' | 'dup' | 'err'; text: string; target?: string } | null;

async function post<T>(url: string, body: unknown): Promise<T> {
  const r = await apiFetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!r.ok) throw new Error(j?.error?.message ?? '잠시 후 다시 시도해 주세요.');
  return j as T;
}

export function SkillsView() {
  const [skillId, setSkillId] = useState('blog');
  useEffect(() => { const q = new URLSearchParams(location.search).get('skill'); if (q && SKILLS.some(s => s.id === q)) setSkillId(q); }, []);
  const skill = SKILLS.find(s => s.id === skillId)!;
  const [inputs, setInputs] = useState<Record<string, string>>(DEFAULTS.blog);
  const [rules, setRules] = useState<SkillRule[]>([]);
  const [cands, setCands] = useState<RuleCandidate[]>([]);
  const [runs, setRuns] = useState<SkillRun[]>([]);
  const [step, setStep] = useState(-1);
  const [run, setRun] = useState<SkillRun | null>(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const [byo, setByo] = useState<'' | 'claude' | 'chatgpt'>('');
  const [pasted, setPasted] = useState('');
  const [copied, setCopied] = useState(false);
  const [fb, setFb] = useState<FbStatus>(null);
  const [flash, setFlash] = useState('');
  const [openRun, setOpenRun] = useState('');
  const [holding, setHolding] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const fbCard = useRef<HTMLElement>(null);

  // 결과를 보여 주면서 이 스킬의 마지막 결과로 기억
  const showRun = useCallback((r: SkillRun | null, id: string) => { setRun(r); uiWrite('skills.last.' + id, r); }, []);
  const changeInput = (key: string, value: string) => {
    const next = { ...inputs, [key]: value };
    setInputs(next); uiWrite('skills.inputs.' + skillId, next);
  };
  const copy = async (text: string, id: string) => {
    try { await navigator.clipboard.writeText(text); setCopiedId(id); setTimeout(() => setCopiedId(c => (c === id ? '' : c)), 1800); } catch { /* 복사 막힘 */ }
  };
  // 규칙 후보·규칙으로 이동해 잠깐 빛나게
  const goTo = (target: string) => {
    setFlash(target);
    requestAnimationFrame(() => {
      const el = document.getElementById(target) ?? fbCard.current;
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    setTimeout(() => setFlash(f => (f === target ? '' : f)), 2600);
  };

  // 내 AI(구독)로 쓰기: 사업 기억 + 승인한 규칙이 들어간 지시문을 복사해 Claude/ChatGPT 를 연다 → 결과를 붙여 넣어 저장
  const openMyAi = async (app: 'claude' | 'chatgpt') => {
    const p = buildPrompt(skill, inputs, await repo.getBrain(), rules);
    const text = `${p.system}\n\n${p.user}`;
    try { await navigator.clipboard.writeText(text); setCopied(true); } catch { setCopied(false); }
    setByo(app); setError('');
    window.open(app === 'claude' ? 'https://claude.ai/new' : 'https://chatgpt.com/', '_blank', 'noopener');
  };
  const savePasted = async () => {
    if (!pasted.trim()) return;
    const p = buildPrompt(skill, inputs, await repo.getBrain(), rules);
    const saved = await repo.recordRun(skillId, inputs, { output: pasted.trim(), provider: 'connector', model: byo === 'chatgpt' ? 'ChatGPT (내 구독)' : 'Claude (내 구독)', creditsUsed: 0, appliedRuleIds: p.appliedRuleIds });
    showRun(saved, skillId); setStep(3); setByo(''); setPasted(''); setFb(null); load(skillId); notify();
  };

  const load = useCallback(async (id: string) => {
    const [r, c, h] = await Promise.all([repo.getRules(id), repo.getCandidates(id), repo.listRuns(id, 30)]);
    setRules(r); setCands(c); setRuns(h);
  }, []);
  useEffect(() => {
    load(skillId);
    setInputs(uiRead<Record<string, string>>('skills.inputs.' + skillId) ?? DEFAULTS[skillId] ?? {});
    const last = uiRead<SkillRun>('skills.last.' + skillId);
    setRun(last); setStep(last ? (last.posted && last.posted !== 'unused' ? 5 : 3) : -1);
    setError(''); setFb(null); setOpenRun(''); setHolding('');
  }, [skillId, load]);
  // 기억한 결과의 게시 상태를 실행 기록과 맞춘다
  useEffect(() => {
    setRun(r => {
      const fresh = r && runs.find(x => x.id === r.id);
      return fresh && fresh.posted !== r.posted ? { ...r, posted: fresh.posted } : r;
    });
  }, [runs]);

  const execute = async () => {
    setError(''); setRun(null); setFb(null); setBusy(true); setStep(0);
    const tick = setInterval(() => setStep(s => Math.min(s + 1, 2)), 700);
    try {
      const brain = await repo.getBrain();
      const result = await post<SkillRunResult>('/api/skills/run', { skillId, inputs, brain, rules });
      const saved = await repo.recordRun(skillId, inputs, result);
      showRun(saved, skillId); setStep(3); load(skillId); notify();
    } catch (e) { setError((e as Error).message); setStep(-1); }
    finally { clearInterval(tick); setBusy(false); }
  };

  const posted = async (kind: PostedKind) => {
    if (!run) return;
    await repo.markPosted(run.id, kind);
    showRun({ ...run, posted: kind }, skillId); setStep(kind === 'unused' ? 3 : 5); load(skillId); notify();
  };

  const sendFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!run || !feedback.trim()) return;
    setBusy(true); setFb(null);
    try {
      const { candidate } = await post<{ candidate: { text: string; reason: string } }>('/api/skills/feedback', { skillId, output: run.output, feedback, rules });
      const norm = (s: string) => s.replace(/\s/g, '');
      const sameRule = rules.find(r => norm(r.text) === norm(candidate.text));
      const sameCand = cands.find(c => c.status === 'pending' && norm(c.text) === norm(candidate.text));
      setFeedback('');
      if (sameRule) { setFb({ kind: 'dup', text: `같은 규칙이 이미 있어요: '${sameRule.text}' · 적용 중`, target: 'rule-' + sameRule.id }); return; }
      if (sameCand) { setFb({ kind: 'dup', text: `같은 규칙이 이미 있어요: '${sameCand.text}' · 승인 대기 중`, target: 'cand-' + sameCand.id }); return; }
      const created = await repo.addCandidate({ skillId, feedback, ...candidate });
      setFb({ kind: 'new', text: `규칙 후보를 만들었어요: '${created.text}' · 승인하면 다음 실행부터 반영돼요`, target: 'cand-' + created.id });
      await load(skillId); notify();
      goTo('cand-' + created.id);
    } catch (e) { setFb({ kind: 'err', text: (e as Error).message }); }
    finally { setBusy(false); }
  };

  const decide = async (c: RuleCandidate, ok: boolean) => {
    setHolding('');
    if (ok) await repo.approveCandidate(c.id); else await repo.holdCandidate(c.id);
    if (fb?.target === 'cand-' + c.id) setFb(null);
    load(skillId); notify();
  };

  const pending = cands.filter(c => c.status === 'pending');
  const lastApproved = cands.filter(c => c.status === 'approved');
  const postedCount = runs.filter(r => r.posted && r.posted !== 'unused').length;
  const usedRules = run ? rules.filter(r => run.appliedRuleIds.includes(r.id)) : [];
  const lines = run?.output.split('\n') ?? [];

  return (
    <section id="skillsp" className="myai-page">
      <header className="myai-welcome"><h1>My Skills</h1><p>내가 쓰는 무기예요. 빈칸만 채우면 사업 기억이 자동으로 들어가고, 승인한 피드백으로 점점 나아져요.</p></header>
      <div className="k-row">
        {SKILLS.map(s => <article key={s.id} className={`k-card${s.id === skillId ? ' on' : ''}`} role="button" tabIndex={0} onClick={() => setSkillId(s.id)} onKeyDown={e => e.key === 'Enter' && setSkillId(s.id)}>
          <span className="myai-icon myai-rose">{ICON[s.id] ?? '✦'}</span><b>{s.name}</b><small>{s.description}</small><div className="k-meta"><span>{s.credits} 크레딧</span><span>v{s.version}</span></div></article>)}
        <a className="k-card add" href="/explore"><b>＋ 무기 추가</b><small>AI 탐색에서 가져오기</small></a>
      </div>

      <article className="myai-glass" style={{ marginTop: 12 }}>
        <div className="myai-head"><span className="myai-icon myai-rose">{ICON[skillId]}</span><h2>{skill.name} · 빈칸 {skill.fields.length}개만 채우세요</h2><span className="myai-pill" style={{ marginLeft: 'auto' }}>사업 기억 적용 · 규칙 {rules.length}개</span></div>
        <div className="x-fields">{skill.fields.map(f => <div key={f.key} className="x-field"><label htmlFor={'f-' + f.key}>{f.label}</label>
          <div><input id={'f-' + f.key} value={inputs[f.key] ?? ''} placeholder={f.placeholder} onChange={e => changeInput(f.key, e.target.value)} style={{ width: '100%', background: 'transparent', border: 0, color: 'inherit', font: 'inherit', outline: 'none', padding: 0 }} /></div></div>)}</div>
        <div className="x-run"><button className="myai-button myai-primary" onClick={execute} disabled={busy}>{busy && step < 3 ? '만드는 중…' : `✦ 실행하기 · ${skill.credits} 크레딧`}</button><small>또는 내 AI로 쓰기 (AI 비용 0)</small>
          <button className="myai-button" onClick={() => openMyAi('claude')}>Claude에서 쓰기 ↗</button>
          <button className="myai-button" onClick={() => openMyAi('chatgpt')}>ChatGPT에서 쓰기 ↗</button></div>
        {byo && <div className="myai-inset" style={{ marginTop: 10, display: 'grid', gap: 8 }}>
          <small>{copied ? `지시문(사업 기억 + 승인한 규칙 ${rules.length}개)을 복사했어요. 새 탭의 ${byo === 'claude' ? 'Claude' : 'ChatGPT'}에 붙여 넣기(Ctrl+V / ⌘V) 하고, 나온 결과를 아래에 붙여 넣어 저장하세요.` : '복사가 막혀 있어요. 새 탭에서 직접 요청한 뒤 결과를 아래에 붙여 넣어 주세요.'}</small>
          <textarea aria-label="내 AI 결과 붙여 넣기" rows={5} value={pasted} onChange={e => setPasted(e.target.value)} placeholder="여기에 결과 붙여 넣기" style={{ width: '100%', background: 'transparent', color: 'inherit', border: '1px solid var(--myai-edge)', borderRadius: 10, padding: 10, font: 'inherit' }} />
          <div className="myai-actions"><button className="myai-button myai-primary" onClick={savePasted} disabled={!pasted.trim()}>결과 저장</button><button className="myai-button" onClick={() => setByo('')}>닫기</button></div>
        </div>}
        {step >= 0 && <div className="x-steps">{STEPS.map((s, i) => <div key={s} className={i < step ? 'd' : i === step ? 'n' : ''}><i>{i < step ? '✓' : i === step ? '●' : ''}</i>{s}</div>)}</div>}
        {error && <p className="myai-note x-warn" role="alert" style={{ marginTop: 10 }}>{error}</p>}
        {run && <div className="myai-inset" style={{ marginTop: 12, whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>
          <strong>이번 결과</strong>{run.provider === 'sample' && <span className="myai-pill" style={{ marginLeft: 8 }}>샘플 결과예요</span>}
          {run.provider === 'connector'
            ? <p><span className="t-new">내 AI로 작성{run.model ? ` · ${run.model.replace(/\s*\(내 구독\)/, '')}` : ''}</span></p>
            : usedRules.length > 0 && <p><span className="t-new">승인한 규칙 {usedRules.length}개 반영됨</span></p>}
          {lines.map((l, i) => <p key={i} className={l.includes('프로필 링크') ? 'x-last' : undefined} style={{ margin: '2px 0' }}>{l || ' '}</p>)}
        </div>}
        {run && <div className="myai-actions" style={{ marginTop: 10, flexWrap: 'wrap' }}>
          {run.posted ? <span className="t-new">{run.posted === 'unused' ? '안 씀으로 기록했어요' : '게시 기록에 남았어요'}</span> : <>
            <button className="myai-button myai-primary" onClick={() => posted('as_is')}>그대로 게시</button>
            <button className="myai-button" onClick={() => posted('edited')}>고쳐서 게시</button>
            <button className="myai-button" onClick={() => posted('unused')}>안 씀</button></>}
          <button className="myai-button" onClick={() => copy(run.output, run.id)}>{copiedId === run.id ? '복사했어요' : '복사'}</button>
        </div>}
        {run && <form className="myai-command" onSubmit={sendFeedback} style={{ marginTop: 12 }}><span aria-hidden="true">👎</span>
          <input aria-label="피드백" placeholder="아쉬운 점을 한 줄로 (예: 너무 광고 같아요)" value={feedback} onChange={e => setFeedback(e.target.value)} />
          <button type="submit" aria-label="규칙 후보 만들기" disabled={busy}>↗</button></form>}
        {run && <div className="x-fbstatus" role="status" aria-live="polite">
          {busy && step >= 3 && !fb && <span className="myai-note">규칙 후보를 만드는 중…</span>}
          {fb && <p className={`myai-note${fb.kind === 'err' ? ' x-warn' : ''}`}>{fb.text}
            {fb.target && <button type="button" className="x-link" onClick={() => goTo(fb.target!)}>{fb.kind === 'new' ? '승인하러 가기 ↓' : '보러 가기 ↓'}</button>}</p>}
        </div>}
      </article>

      <details className="k-adv" id="nodes"><summary>⧉ 고급 편집 · 작업 순서 직접 바꾸기 <small>필요할 때만 열어요</small></summary>
        <article className="myai-glass" style={{ marginTop: 8 }}><div className="n-canvas"><svg viewBox="0 0 1000 230" preserveAspectRatio="none" aria-hidden="true"><path d="M245 67 L265 67" /><path d="M490 67 L510 67" /><path d="M735 67 L755 67" /><path d="M865 107 C865 160 800 173 735 173" /><path d="M510 173 L490 173" className="d" /><path d="M377 133 L377 107" className="d" /></svg>
          <div className="nd" style={{ left: '2%', top: '12%' }}><b>▶ 시작</b><small>빈칸 {skill.fields.length}개</small></div><div className="nd" style={{ left: '26.5%', top: '12%' }}><b>◎ 사업 기억</b><small>말투 · 상품 · 고객</small></div>
          <div className="nd on" style={{ left: '51%', top: '12%' }}><b>✦ 초안 생성</b><small>AI 자동 선택</small></div><div className="nd" style={{ left: '75.5%', top: '12%' }}><b>☰ 규칙 적용</b><small>규칙 {rules.length}개</small></div>
          <div className="nd" style={{ left: '51%', top: '58%' }}><b>★ 결과 평가</b><small>게시 {postedCount}회</small></div><div className="nd" style={{ left: '26.5%', top: '58%' }}><b>↻ 규칙 학습</b><small>승인한 것만</small></div></div></article></details>

      <article ref={fbCard} id="skill-feedback" className="myai-glass" style={{ marginTop: 12 }}>
        <div className="myai-head"><span className="myai-icon myai-rose">↻</span><h2>피드백으로 똑똑해지기</h2>{pending[0] && <span className="k-fb"><em>👎 &quot;{pending[0].feedback}&quot;</em>→<b>{pending[0].text}</b></span>}</div>
        {pending.length === 0 && <p className="myai-note" style={{ marginTop: 8 }}>{lastApproved.length ? `최근 승인한 규칙: "${lastApproved[lastApproved.length - 1].text}" · 다음 실행부터 반영돼요.` : '결과에 피드백을 남기면 AI가 규칙 후보를 만들어요. 승인한 것만 다음 실행에 반영돼요.'}</p>}
        {pending.map(c => <div key={c.id} id={'cand-' + c.id} className={`k-fbrow${flash === 'cand-' + c.id ? ' x-flash' : ''}`}>
          <p className="x-src">👎 &quot;{c.feedback}&quot; → <b>&quot;{c.text}&quot;</b> · {c.reason} · 적용 범위: 이 스킬 · 다음 실행부터</p>
          {holding === c.id
            ? <HoldForm onCancel={() => setHolding('')} onConfirm={() => decide(c, false)} />
            : <div className="myai-actions"><button className="myai-button" onClick={() => setHolding(c.id)}>보류</button><button className="myai-button myai-primary" onClick={() => decide(c, true)}>✓ 승인하고 적용</button></div>}</div>)}
      </article>

      <div className="x-grid">
        <article className="myai-glass x-6"><div className="myai-head"><span className="myai-icon myai-rose">☰</span><h2>적용 중인 규칙 · {skill.name}</h2><small style={{ marginLeft: 'auto' }}>{rules.length}개</small></div>
          <ol className="k-rules">{rules.map(r => <li key={r.id} id={'rule-' + r.id} className={flash === 'rule-' + r.id ? 'x-flash' : undefined}><span>{r.text}</span><small>{r.locked ? '🔒 내 전용' : `v${r.version}`}</small></li>)}
            {pending.map(c => <li key={c.id} className={`wait${flash === 'cand-' + c.id ? ' x-flash' : ''}`}><span>{c.text}</span><small>승인 대기</small></li>)}</ol></article>
        <article className="myai-glass x-6"><div className="myai-head"><span className="myai-icon myai-rose">↗</span><h2>실행 · 게시 기록</h2><small style={{ marginLeft: 'auto' }}>실행 {runs.length}회</small></div>
          <ul className="myai-list x-runs">{runs.slice(0, 5).map(r => {
            const date = new Date(r.createdAt).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' });
            const isOpen = openRun === r.id;
            return <li key={r.id} className={isOpen ? 'open' : undefined}>
              <button type="button" className="x-rowbtn" aria-expanded={isOpen} aria-label={`${date} 결과 ${isOpen ? '접기' : '펼치기'}: ${runTitle(r)}`} onClick={() => setOpenRun(isOpen ? '' : r.id)}>
                <small>{date}</small><span className="x-rowtitle">{runTitle(r)}</span><span className="myai-pill" style={{ marginLeft: 'auto' }}>{r.posted === 'as_is' ? '그대로 게시' : r.posted === 'edited' ? '고쳐서 게시' : r.posted === 'unused' ? '안 씀' : '기록 전'}</span><span aria-hidden="true">{isOpen ? '▴' : '▾'}</span>
              </button>
              {isOpen && <div className="x-runout">
                <div className="myai-inset" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{r.output}</div>
                <div className="myai-actions">
                  <button type="button" className="myai-button" onClick={() => copy(r.output, 'h-' + r.id)}>{copiedId === 'h-' + r.id ? '복사했어요' : '복사'}</button>
                  {run?.id !== r.id && <button type="button" className="myai-button" onClick={() => { showRun(r, skillId); setStep(r.posted && r.posted !== 'unused' ? 5 : 3); setFb(null); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>위에서 열기</button>}
                </div>
              </div>}
            </li>;
          })}
            {!runs.length && <li><small>아직 없음</small>실행하면 여기에 쌓여요</li>}</ul>
          <p className="x-src" style={{ marginTop: 8 }}>게시 {postedCount}회 · 결과는 My Growth에서 확인</p></article>
      </div>
    </section>
  );
}
