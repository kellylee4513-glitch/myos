// Claude 커넥터(MCP)용 서버 데이터 접근. 서버 전용 (service role + user_id 필터).
// 토큰이 'demo' 이거나 Supabase가 없으면 샘플 데이터로 읽기만 한다.
import { createHash, randomBytes } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '../supabase/admin';
import { SAMPLE_BRAIN, SAMPLE_CANDIDATES, SAMPLE_RULES, SAMPLE_SKILLS, SAMPLE_TASKS } from '../samples';
import { SKILLS } from '../ai/skills';
import type { BrainItem, BrainKind, ContentTask, PostedKind, RuleCandidate, Skill, SkillRule, TaskStatus } from '../types';

export const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');
export const newToken = () => 'myai_' + randomBytes(24).toString('base64url');

export interface McpStore {
  demo: boolean;
  brain(): Promise<BrainItem[]>;
  skills(): Promise<Skill[]>;
  rules(skillId: string): Promise<SkillRule[]>;
  candidates(skillId?: string): Promise<RuleCandidate[]>;
  tasks(): Promise<ContentTask[]>;
  saveRun(skillId: string, inputs: Record<string, string>, output: string, ruleIds: string[]): Promise<string>;
  addCandidate(skillId: string, feedback: string, text: string, reason: string, runId?: string): Promise<string>;
  addTask(t: { title: string; skill: string; channel: string; due?: string; status?: TaskStatus }): Promise<string>;
  markPosted(runId: string, posted: PostedKind): Promise<void>;
  /** 사업 기억 1개 추가 (사용 중). 저장했으면 true, 데모라 저장하지 않았으면 false */
  addBrain(kind: BrainKind, text: string, source: string): Promise<boolean>;
}

function mergeSkills(own: Skill[]): Skill[] {
  const base = SKILLS.map(s => ({ ...s, ...(own.find(o => o.id === s.id) ?? {}) , fields: s.fields }));
  return [...base, ...own.filter(o => !SKILLS.some(s => s.id === o.id))];
}

const demoStore: McpStore = {
  demo: true,
  brain: async () => SAMPLE_BRAIN,
  skills: async () => mergeSkills(SAMPLE_SKILLS),
  rules: async id => SAMPLE_RULES.filter(r => r.skillId === id),
  candidates: async id => SAMPLE_CANDIDATES.filter(c => !id || c.skillId === id),
  tasks: async () => SAMPLE_TASKS,
  saveRun: async () => 'demo-run',
  addCandidate: async () => 'demo-candidate',
  addTask: async () => 'demo-task',
  markPosted: async () => {},
  addBrain: async () => false,
};

/** 토큰 → 사용자 데이터 저장소. 잘못된 토큰이면 null. */
export async function storeForToken(token: string): Promise<McpStore | null> {
  if (token === 'demo') return demoStore;
  const db = getSupabaseAdmin();
  if (!db) return null;
  const { data } = await db.from('mcp_tokens').select('id,user_id').eq('token_hash', hashToken(token)).is('revoked_at', null).maybeSingle();
  if (!data) return null;
  await db.from('mcp_tokens').update({ last_used_at: new Date().toISOString() }).eq('id', data.id);
  return userStore(db, data.user_id as string);
}

async function ensureSkill(db: SupabaseClient, uid: string, skillId: string) {
  const def = SKILLS.find(s => s.id === skillId) ?? SAMPLE_SKILLS.find(s => s.id === skillId);
  if (!def) throw new Error('알 수 없는 스킬이에요: ' + skillId);
  await db.from('skills').upsert({ user_id: uid, id: def.id, name: def.name, description: def.description, fields: def.fields, credits: def.credits }, { onConflict: 'user_id,id', ignoreDuplicates: true });
}

function userStore(db: SupabaseClient, uid: string): McpStore {
  const must = <T,>(r: { data: T | null; error: { message: string } | null }) => { if (r.error) throw new Error(r.error.message); return r.data as T; };
  return {
    demo: false,
    async brain() {
      const rows = must(await db.from('brain_items').select('id,kind,text,source,enabled,updated_at').eq('user_id', uid).order('created_at')) as Record<string, unknown>[];
      return rows.map(r => ({ id: String(r.id), kind: r.kind as BrainItem['kind'], text: String(r.text), source: (r.source as string) ?? undefined, enabled: !!r.enabled, updatedAt: String(r.updated_at) }));
    },
    async skills() {
      const rows = must(await db.from('skills').select('id,name,description,fields,version,credits').eq('user_id', uid)) as Skill[];
      return mergeSkills(rows);
    },
    async rules(skillId) {
      const rows = must(await db.from('skill_rules').select('id,skill_id,text,version,locked,created_at').eq('user_id', uid).eq('skill_id', skillId).order('created_at')) as Record<string, unknown>[];
      return rows.map(r => ({ id: String(r.id), skillId: String(r.skill_id), text: String(r.text), version: Number(r.version), locked: !!r.locked, createdAt: String(r.created_at) }));
    },
    async candidates(skillId) {
      let q = db.from('rule_candidates').select('id,skill_id,feedback,text,reason,status').eq('user_id', uid);
      if (skillId) q = q.eq('skill_id', skillId);
      const rows = must(await q) as Record<string, unknown>[];
      return rows.map(r => ({ id: String(r.id), skillId: String(r.skill_id), feedback: String(r.feedback), text: String(r.text), reason: String(r.reason), status: r.status as RuleCandidate['status'] }));
    },
    async tasks() {
      const rows = must(await db.from('content_tasks').select('id,title,skill,channel,status,due,progress,posted').eq('user_id', uid).order('created_at')) as Record<string, unknown>[];
      return rows.map(r => ({ id: String(r.id), title: String(r.title), skill: String(r.skill), channel: String(r.channel), status: r.status as TaskStatus, due: (r.due as string) ?? undefined, progress: (r.progress as number) ?? undefined, posted: (r.posted as PostedKind) ?? undefined }));
    },
    async saveRun(skillId, inputs, output, ruleIds) {
      await ensureSkill(db, uid, skillId);
      const r = must(await db.from('skill_runs').insert({ user_id: uid, skill_id: skillId, inputs, output, provider: 'connector', model: 'claude (사용자 구독)', credits_used: 0, applied_rule_ids: ruleIds }).select('id').single()) as { id: string };
      return r.id;
    },
    async addCandidate(skillId, feedback, text, reason, runId) {
      await ensureSkill(db, uid, skillId);
      const r = must(await db.from('rule_candidates').insert({ user_id: uid, skill_id: skillId, feedback, text, reason, run_id: runId ?? null }).select('id').single()) as { id: string };
      return r.id;
    },
    async addTask(t) {
      const r = must(await db.from('content_tasks').insert({ user_id: uid, title: t.title, skill: t.skill, channel: t.channel, due: t.due ?? null, status: t.status ?? 'idea' }).select('id').single()) as { id: string };
      return r.id;
    },
    async markPosted(runId, posted) {
      must(await db.from('skill_runs').update({ posted }).eq('user_id', uid).eq('id', runId));
    },
    async addBrain(kind, text, source) {
      must(await db.from('brain_items').insert({ user_id: uid, kind, text, source, enabled: true }));
      return true;
    },
  };
}
