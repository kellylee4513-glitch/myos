// 공통 데이터 계약. UI·API·DB가 같은 모양을 쓴다.

export type BrainKind = 'brand' | 'tone' | 'customer' | 'product';
export interface BrainItem { id: string; kind: BrainKind; text: string; source?: string; updatedAt: string; enabled: boolean }

export interface SkillField { key: string; label: string; placeholder?: string; value?: string }
export interface Skill { id: string; name: string; description: string; fields: SkillField[]; version: number; credits: number }

export interface SkillRule { id: string; skillId: string; text: string; version: number; locked?: boolean; createdAt: string }
export interface RuleCandidate { id: string; skillId: string; feedback: string; text: string; reason: string; status: 'pending' | 'approved' | 'held' }

export type Provider = 'anthropic' | 'sample' | 'connector';
export interface SkillRunRequest { skillId: string; inputs: Record<string, string>; brain: BrainItem[]; rules: SkillRule[] }
export interface SkillRunResult { output: string; provider: Provider; model?: string; creditsUsed: number; appliedRuleIds: string[] }

export interface FeedbackRequest { skillId: string; output: string; feedback: string; rules: SkillRule[] }
export interface FeedbackResult { candidate: Pick<RuleCandidate, 'text' | 'reason'>; provider: Provider }

export type TaskStatus = 'idea' | 'make' | 'appr' | 'sched' | 'done';
export interface ContentTask { id: string; title: string; skill: string; channel: string; status: TaskStatus; due?: string; progress?: number; posted?: 'as_is' | 'edited' | 'unused' }

export type PlanId = 'free' | 'starter' | 'pro';
export interface Plan { id: PlanId; name: string; monthly: number; yearlyPerMonth: number; credits: number; features: string[] }

// ── 데이터 저장소(lib/repo.ts) 보조 타입
export type RepoMode = 'supabase' | 'local';
export type PostedKind = NonNullable<ContentTask['posted']>;
export interface SkillRun { id: string; skillId: string; inputs: Record<string, string>; output: string; provider: Provider; model?: string; creditsUsed: number; appliedRuleIds: string[]; posted?: PostedKind; createdAt: string }
export interface CreditInfo { balance: number; total: number; planId: PlanId }

// ── Workplace 3D 사무실 팀 방 (최대 8개, 자리 고정)
export type TeamApp = 'Claude' | 'Higgsfield' | 'MYAI';
export type TeamStatus = '대기' | '작업 중' | '완료' | '예약 대기';
export type TeamSlot = 'left1' | 'left2' | 'left3' | 'left4' | 'right1' | 'right2' | 'right3' | 'right4';
export interface WorkplaceTeam { id: string; name: string; app: TeamApp; status: TeamStatus; note: string; slot: TeamSlot }
