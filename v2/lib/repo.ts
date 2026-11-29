'use client';

// UI가 쓰는 데이터 접근 계층.
// Supabase 환경변수가 있고 로그인했으면 Supabase(RLS) 사용, 아니면 localStorage(`myai.v3.`) + 샘플 데이터.
// 모든 함수는 SSR 중 호출돼도 안전하다 (window 가 없으면 샘플 데이터를 돌려주고 저장하지 않는다).

import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseBrowser } from './supabase/client';
import type {
  BrainItem, BrainKind, ContentTask, CreditInfo, PlanId, PostedKind, Provider, RepoMode,
  RuleCandidate, Skill, SkillRule, SkillRun, SkillRunResult, TaskStatus,
} from './types';

const PREFIX = 'myai.v3.';
const T0 = '2026-11-20T09:00:00.000Z';

// ───────────────────────── 샘플 데이터 (투운사 PDF 판매자)
export const SAMPLE_BRAIN: BrainItem[] = [
  { id: 'b-brand-1', kind: 'brand', text: '투자자산운용사(투운사) 합격을 돕는 요약 PDF 브랜드', source: '직접 입력', updatedAt: T0, enabled: true },
  { id: 'b-brand-2', kind: 'brand', text: '과장 없이, 책 내용 그대로 핵심만 정리한다', source: '직접 입력', updatedAt: T0, enabled: true },
  { id: 'b-tone-1', kind: 'tone', text: '친근한 존댓말, 짧은 문장', source: '블로그 글 3개에서 학습', updatedAt: T0, enabled: true },
  { id: 'b-tone-2', kind: 'tone', text: '피하는 표현: 무조건 합격, 100% 보장', source: '직접 입력', updatedAt: T0, enabled: true },
  { id: 'b-customer-1', kind: 'customer', text: '퇴근 후 평일 밤 9시 이후 공부하는 직장인 수험생', source: '구매자 DM 분석', updatedAt: T0, enabled: true },
  { id: 'b-product-1', kind: 'product', text: '투운사 3과목 요약 PDF · 19,900원 · 미리보기 5페이지', source: '상세페이지', updatedAt: T0, enabled: true },
  { id: 'b-product-2', kind: 'product', text: '기출 해설 PDF 준비 중 (사전 알림 받는 중)', source: '직접 입력', updatedAt: T0, enabled: true },
];

export const SAMPLE_SKILLS: Skill[] = [
  {
    id: 'blog', name: '네이버 블로그 글', description: '키워드 → 검색 유입용 블로그 글 초안', version: 4, credits: 5,
    fields: [
      { key: 'keyword', label: '검색 키워드', placeholder: '예: 투운사 출제 비중', value: '투운사 출제 비중' },
      { key: 'product', label: '연결할 상품', placeholder: '예: 투운사 3과목 요약 PDF', value: '투운사 3과목 요약 PDF' },
      { key: 'memo', label: '추가 메모', placeholder: '꼭 넣을 내용' },
    ],
  },
];

export const SAMPLE_RULES: SkillRule[] = [
  { id: 'r-blog-1', skillId: 'blog', text: '제목은 검색 키워드로 시작', version: 1, createdAt: T0 },
  { id: 'r-blog-2', skillId: 'blog', text: '첫 문장은 질문으로', version: 2, createdAt: T0 },
  { id: 'r-blog-3', skillId: 'blog', text: '책 내용 고정 · 수치 바꾸지 않기', version: 3, locked: true, createdAt: T0 },
  { id: 'r-blog-4', skillId: 'blog', text: '사진 위치 3곳 표시', version: 4, createdAt: T0 },
];

export const SAMPLE_CANDIDATES: RuleCandidate[] = [
  { id: 'c-blog-1', skillId: 'blog', feedback: '너무 광고 같아요', text: '구매 안내는 마지막 한 줄에만', reason: '본문 중간의 구매 유도 문장이 광고처럼 느껴진다는 피드백이 있었어요.', status: 'pending' },
];

export const SAMPLE_TASKS: ContentTask[] = [
  { id: 't-1', title: '블로그 "투운사 출제 비중"', skill: '네이버 블로그 글', channel: '블로그', status: 'appr', due: '금 28 · 09:00' },
  { id: 't-2', title: '후기 요청 DM 12명', skill: '후기 요청 DM', channel: 'DM', status: 'appr', due: '목 27 · 오늘' },
  { id: 't-3', title: '합격 후기 카드뉴스 5장', skill: '후기 카드뉴스', channel: '인스타', status: 'make', due: '토 29 · 12:00', progress: 68 },
  { id: 't-4', title: 'D-30 공부 브이로그', skill: '릴스 영상', channel: '인스타', status: 'idea', due: '트렌드 추천' },
  { id: 't-5', title: '상세페이지 첫 화면', skill: '상세페이지', channel: '스마트스토어', status: 'idea', due: '아이디어' },
  { id: 't-6', title: '릴스 "시험 2주 전"', skill: '릴스 영상', channel: '인스타', status: 'sched', due: '일 30 · 21:00' },
  { id: 't-7', title: '릴스 "퇴근 후 1시간"', skill: '릴스 영상', channel: '인스타', status: 'done', due: '화 25', posted: 'as_is' },
];

export const SAMPLE_CREDITS: CreditInfo = { balance: 18, total: 30, planId: 'free' };

// ───────────────────────── 공통 유틸
const isBrowser = () => typeof window !== 'undefined';
const now = () => new Date().toISOString();
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const uid = (p: string) =>
  p + '-' + (isBrowser() && 'crypto' in window && 'randomUUID' in crypto ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 8));

function readLocal<T>(key: string, seed: T): T {
  if (!isBrowser()) return clone(seed);
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw !== null) return JSON.parse(raw) as T;
  } catch {
    // 저장소 사용 불가 → 샘플로 진행
  }
  return clone(seed);
}

function writeLocal<T>(key: string, value: T): void {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // 이번 방문 동안만 유지
  }
}

/** 로컬 샘플 데이터를 처음 상태로 되돌린다 */
export function resetLocal(): void {
  if (!isBrowser()) return;
  try {
    Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => localStorage.removeItem(k));
  } catch {
    // 무시
  }
}

/** 로그인된 Supabase 클라이언트 + 사용자 id. 없으면 null (→ 로컬 모드) */
async function session(): Promise<{ sb: SupabaseClient; userId: string } | null> {
  const sb = getSupabaseBrowser();
  if (!sb) return null;
  try {
    const { data } = await sb.auth.getSession();
    const userId = data.session?.user.id;
    return userId ? { sb, userId } : null;
  } catch {
    return null;
  }
}

/** 현재 저장 방식 */
export async function getMode(): Promise<RepoMode> {
  return (await session()) ? 'supabase' : 'local';
}

function fail(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

// ───────────────────────── 행 ↔ 타입 변환
type Row = Record<string, unknown>;
const brainFrom = (r: Row): BrainItem => ({
  id: String(r.id), kind: r.kind as BrainKind, text: String(r.text), source: (r.source as string | null) ?? undefined,
  updatedAt: String(r.updated_at), enabled: Boolean(r.enabled),
});
const skillFrom = (r: Row): Skill => ({
  id: String(r.id), name: String(r.name), description: String(r.description ?? ''),
  fields: (r.fields as Skill['fields']) ?? [], version: Number(r.version), credits: Number(r.credits),
});
const ruleFrom = (r: Row): SkillRule => ({
  id: String(r.id), skillId: String(r.skill_id), text: String(r.text), version: Number(r.version),
  locked: Boolean(r.locked) || undefined, createdAt: String(r.created_at),
});
const candFrom = (r: Row): RuleCandidate => ({
  id: String(r.id), skillId: String(r.skill_id), feedback: String(r.feedback), text: String(r.text),
  reason: String(r.reason ?? ''), status: r.status as RuleCandidate['status'],
});
const taskFrom = (r: Row): ContentTask => ({
  id: String(r.id), title: String(r.title), skill: String(r.skill ?? ''), channel: String(r.channel ?? ''),
  status: r.status as TaskStatus, due: (r.due as string | null) ?? undefined,
  progress: r.progress == null ? undefined : Number(r.progress), posted: (r.posted as PostedKind | null) ?? undefined,
});
const runFrom = (r: Row): SkillRun => ({
  id: String(r.id), skillId: String(r.skill_id), inputs: (r.inputs as Record<string, string>) ?? {},
  output: String(r.output ?? ''), provider: r.provider as Provider, model: (r.model as string | null) ?? undefined,
  creditsUsed: Number(r.credits_used ?? 0), appliedRuleIds: (r.applied_rule_ids as string[] | null) ?? [],
  posted: (r.posted as PostedKind | null) ?? undefined, createdAt: String(r.created_at),
});

// ───────────────────────── My Brain
export async function getBrain(): Promise<BrainItem[]> {
  const s = await session();
  if (!s) return readLocal('brain', SAMPLE_BRAIN);
  const { data, error } = await s.sb.from('brain_items').select('*').order('created_at');
  fail(error);
  return (data ?? []).map(brainFrom);
}

/** id 가 있으면 수정, 없으면 새로 추가 */
export async function saveBrainItem(
  item: Pick<BrainItem, 'kind' | 'text'> & Partial<Omit<BrainItem, 'kind' | 'text'>>,
): Promise<BrainItem> {
  const s = await session();
  if (!s) {
    const list = readLocal('brain', SAMPLE_BRAIN);
    const idx = item.id ? list.findIndex((b) => b.id === item.id) : -1;
    const saved: BrainItem = {
      ...(idx >= 0 ? list[idx] : { id: uid('b'), enabled: true }),
      ...item,
      id: idx >= 0 ? list[idx].id : item.id ?? uid('b'),
      enabled: item.enabled ?? (idx >= 0 ? list[idx].enabled : true),
      updatedAt: now(),
    } as BrainItem;
    if (idx >= 0) list[idx] = saved; else list.push(saved);
    writeLocal('brain', list);
    return saved;
  }
  const row = { kind: item.kind, text: item.text, source: item.source ?? null, enabled: item.enabled ?? true };
  const q = item.id && !item.id.startsWith('b-')
    ? s.sb.from('brain_items').update(row).eq('id', item.id).select().single()
    : s.sb.from('brain_items').insert({ ...row, user_id: s.userId }).select().single();
  const { data, error } = await q;
  fail(error);
  return brainFrom(data as Row);
}

export async function deleteBrainItem(id: string): Promise<void> {
  const s = await session();
  if (!s) {
    writeLocal('brain', readLocal('brain', SAMPLE_BRAIN).filter((b) => b.id !== id));
    return;
  }
  const { error } = await s.sb.from('brain_items').delete().eq('id', id);
  fail(error);
}

// ───────────────────────── My Skills
export async function getSkills(): Promise<Skill[]> {
  const s = await session();
  if (!s) return readLocal('skills', SAMPLE_SKILLS);
  const { data, error } = await s.sb.from('skills').select('*').order('created_at');
  fail(error);
  const list = (data ?? []).map(skillFrom);
  // 처음 로그인한 사용자도 샘플 스킬 틀(규칙 없이)을 쓸 수 있게 한다
  return list.length ? list : SAMPLE_SKILLS.map((k) => ({ ...k, version: 1 }));
}

export async function getSkill(skillId: string): Promise<Skill | undefined> {
  return (await getSkills()).find((k) => k.id === skillId);
}

/** Supabase 에 스킬 행이 없으면 샘플 정의로 만든다 (규칙 FK 용) */
async function ensureSkill(sb: SupabaseClient, userId: string, skillId: string): Promise<Skill> {
  const { data } = await sb.from('skills').select('*').eq('id', skillId).maybeSingle();
  if (data) return skillFrom(data as Row);
  const base = SAMPLE_SKILLS.find((k) => k.id === skillId) ?? { id: skillId, name: skillId, description: '', fields: [], version: 1, credits: 5 };
  const { data: created, error } = await sb.from('skills')
    .insert({ user_id: userId, id: base.id, name: base.name, description: base.description, fields: base.fields, version: 1, credits: base.credits })
    .select().single();
  fail(error);
  return skillFrom(created as Row);
}

export async function getRules(skillId: string): Promise<SkillRule[]> {
  const s = await session();
  if (!s) return readLocal('rules', SAMPLE_RULES).filter((r) => r.skillId === skillId);
  const { data, error } = await s.sb.from('skill_rules').select('*').eq('skill_id', skillId).order('created_at');
  fail(error);
  return (data ?? []).map(ruleFrom);
}

/** 규칙 추가 → 스킬 버전 +1, 새 규칙은 그 버전으로 기록 */
export async function addRule(skillId: string, text: string, opts: { locked?: boolean } = {}): Promise<SkillRule> {
  const s = await session();
  if (!s) {
    const skills = readLocal('skills', SAMPLE_SKILLS);
    const skill = skills.find((k) => k.id === skillId);
    const version = (skill?.version ?? 0) + 1;
    if (skill) { skill.version = version; writeLocal('skills', skills); }
    const rule: SkillRule = { id: uid('r'), skillId, text, version, locked: opts.locked || undefined, createdAt: now() };
    writeLocal('rules', [...readLocal('rules', SAMPLE_RULES), rule]);
    return rule;
  }
  const skill = await ensureSkill(s.sb, s.userId, skillId);
  const version = skill.version + 1;
  const { error: e1 } = await s.sb.from('skills').update({ version }).eq('id', skillId);
  fail(e1);
  const { data, error } = await s.sb.from('skill_rules')
    .insert({ user_id: s.userId, skill_id: skillId, text, version, locked: !!opts.locked }).select().single();
  fail(error);
  return ruleFrom(data as Row);
}

/** 규칙 삭제 (잠긴 규칙은 삭제하지 않는다) */
export async function removeRule(ruleId: string): Promise<void> {
  const s = await session();
  if (!s) {
    writeLocal('rules', readLocal('rules', SAMPLE_RULES).filter((r) => r.id !== ruleId || r.locked));
    return;
  }
  const { error } = await s.sb.from('skill_rules').delete().eq('id', ruleId).eq('locked', false);
  fail(error);
}

// ───────────────────────── 스킬 피드백 (규칙 후보)
export async function getCandidates(skillId?: string, status?: RuleCandidate['status']): Promise<RuleCandidate[]> {
  const s = await session();
  if (!s) {
    return readLocal('candidates', SAMPLE_CANDIDATES)
      .filter((c) => (!skillId || c.skillId === skillId) && (!status || c.status === status));
  }
  let q = s.sb.from('rule_candidates').select('*').order('created_at', { ascending: false });
  if (skillId) q = q.eq('skill_id', skillId);
  if (status) q = q.eq('status', status);
  const { data, error } = await q;
  fail(error);
  return (data ?? []).map(candFrom);
}

/** 피드백으로 만든 규칙 후보 저장 (status = pending) */
export async function addCandidate(c: Pick<RuleCandidate, 'skillId' | 'feedback' | 'text' | 'reason'>): Promise<RuleCandidate> {
  const s = await session();
  if (!s) {
    const cand: RuleCandidate = { id: uid('c'), ...c, status: 'pending' };
    writeLocal('candidates', [cand, ...readLocal('candidates', SAMPLE_CANDIDATES)]);
    return cand;
  }
  await ensureSkill(s.sb, s.userId, c.skillId);
  const { data, error } = await s.sb.from('rule_candidates')
    .insert({ user_id: s.userId, skill_id: c.skillId, feedback: c.feedback, text: c.text, reason: c.reason })
    .select().single();
  fail(error);
  return candFrom(data as Row);
}

async function setCandidateStatus(id: string, status: RuleCandidate['status']): Promise<RuleCandidate> {
  const s = await session();
  if (!s) {
    const list = readLocal('candidates', SAMPLE_CANDIDATES);
    const cand = list.find((c) => c.id === id);
    if (!cand) throw new Error('규칙 후보를 찾을 수 없어요');
    cand.status = status;
    writeLocal('candidates', list);
    return cand;
  }
  const { data, error } = await s.sb.from('rule_candidates')
    .update({ status, decided_at: now() }).eq('id', id).select().single();
  fail(error);
  return candFrom(data as Row);
}

/** 승인 → 후보 상태 approved + 스킬에 규칙 반영 (사용자가 승인한 것만 반영) */
export async function approveCandidate(id: string, editedText?: string): Promise<{ candidate: RuleCandidate; rule: SkillRule }> {
  const candidate = await setCandidateStatus(id, 'approved');
  const rule = await addRule(candidate.skillId, editedText?.trim() || candidate.text);
  return { candidate, rule };
}

/** 보류 → 규칙에 반영하지 않음 */
export async function holdCandidate(id: string): Promise<RuleCandidate> {
  return setCandidateStatus(id, 'held');
}

// ───────────────────────── 콘텐츠 작업 보드
export async function listTasks(): Promise<ContentTask[]> {
  const s = await session();
  if (!s) return readLocal('tasks', SAMPLE_TASKS);
  const { data, error } = await s.sb.from('content_tasks').select('*').order('sort').order('created_at');
  fail(error);
  return (data ?? []).map(taskFrom);
}

export async function addTask(task: Omit<ContentTask, 'id'>): Promise<ContentTask> {
  const s = await session();
  if (!s) {
    const t: ContentTask = { id: uid('t'), ...task };
    writeLocal('tasks', [...readLocal('tasks', SAMPLE_TASKS), t]);
    return t;
  }
  const { data, error } = await s.sb.from('content_tasks').insert({
    user_id: s.userId, title: task.title, skill: task.skill, channel: task.channel, status: task.status,
    due: task.due ?? null, progress: task.progress ?? null, posted: task.posted ?? null,
  }).select().single();
  fail(error);
  return taskFrom(data as Row);
}

export async function updateTask(id: string, patch: Partial<Omit<ContentTask, 'id'>>): Promise<ContentTask> {
  const s = await session();
  if (!s) {
    const list = readLocal('tasks', SAMPLE_TASKS);
    const idx = list.findIndex((t) => t.id === id);
    if (idx < 0) throw new Error('작업을 찾을 수 없어요');
    list[idx] = { ...list[idx], ...patch };
    writeLocal('tasks', list);
    return list[idx];
  }
  const row: Row = {};
  for (const k of ['title', 'skill', 'channel', 'status', 'due', 'progress', 'posted'] as const) {
    if (k in patch) row[k] = patch[k] ?? null;
  }
  const { data, error } = await s.sb.from('content_tasks').update(row).eq('id', id).select().single();
  fail(error);
  return taskFrom(data as Row);
}

export async function deleteTask(id: string): Promise<void> {
  const s = await session();
  if (!s) {
    writeLocal('tasks', readLocal('tasks', SAMPLE_TASKS).filter((t) => t.id !== id));
    return;
  }
  const { error } = await s.sb.from('content_tasks').delete().eq('id', id);
  fail(error);
}

// ───────────────────────── 스킬 실행 기록
/**
 * 실행 결과 기록. 크레딧 차감은 서버(Route Handler, service role)가 실행 시 처리한다.
 * 로컬 모드에서는 여기서 샘플 크레딧을 줄인다.
 */
export async function recordRun(skillId: string, inputs: Record<string, string>, result: SkillRunResult): Promise<SkillRun> {
  const s = await session();
  if (!s) {
    const run: SkillRun = { id: uid('run'), skillId, inputs, ...result, createdAt: now() };
    writeLocal('runs', [run, ...readLocal<SkillRun[]>('runs', [])].slice(0, 50));
    if (result.creditsUsed > 0) {
      const c = readLocal('credits', SAMPLE_CREDITS);
      c.balance = Math.max(0, c.balance - result.creditsUsed);
      writeLocal('credits', c);
    }
    return run;
  }
  const { data, error } = await s.sb.from('skill_runs').insert({
    user_id: s.userId, skill_id: skillId, inputs, output: result.output, provider: result.provider,
    model: result.model ?? null, credits_used: result.creditsUsed,
    applied_rule_ids: result.appliedRuleIds.filter((x) => /^[0-9a-f-]{36}$/i.test(x)),
  }).select().single();
  fail(error);
  return runFrom(data as Row);
}

export async function listRuns(skillId?: string, limit = 20): Promise<SkillRun[]> {
  const s = await session();
  if (!s) return readLocal<SkillRun[]>('runs', []).filter((r) => !skillId || r.skillId === skillId).slice(0, limit);
  let q = s.sb.from('skill_runs').select('*').order('created_at', { ascending: false }).limit(limit);
  if (skillId) q = q.eq('skill_id', skillId);
  const { data, error } = await q;
  fail(error);
  return (data ?? []).map(runFrom);
}

/** 결과를 실제로 썼는지 기록 (그대로 / 고쳐서 / 안 씀) */
export async function markPosted(runId: string, posted: PostedKind): Promise<void> {
  const s = await session();
  if (!s) {
    const runs = readLocal<SkillRun[]>('runs', []);
    const run = runs.find((r) => r.id === runId);
    if (run) { run.posted = posted; writeLocal('runs', runs); }
    return;
  }
  const { error } = await s.sb.from('skill_runs').update({ posted }).eq('id', runId);
  fail(error);
}

// ───────────────────────── 크레딧
export async function getCredits(): Promise<CreditInfo> {
  const s = await session();
  if (!s) return readLocal('credits', SAMPLE_CREDITS);
  const [{ data: bal, error: e1 }, { data: prof }] = await Promise.all([
    s.sb.rpc('credit_balance'),
    s.sb.from('profiles').select('plan_id, plans(credits)').eq('id', s.userId).maybeSingle(),
  ]);
  fail(e1);
  const p = prof as { plan_id?: string; plans?: { credits?: number } | { credits?: number }[] | null } | null;
  const plan = Array.isArray(p?.plans) ? p?.plans[0] : p?.plans;
  return { balance: Number(bal ?? 0), total: Number(plan?.credits ?? 30), planId: (p?.plan_id as PlanId) ?? 'free' };
}
