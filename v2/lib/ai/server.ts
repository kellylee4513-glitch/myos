// 서버 전용: Route Handler에서만 import 한다. (API 키를 클라이언트로 보내지 않는다)
import Anthropic from '@anthropic-ai/sdk';
import type { BrainItem, BrainKind, SkillRule } from '../types';

export function getClient(): Anthropic | null {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) return null;
  return new Anthropic({ apiKey, maxRetries: 2, timeout: 120_000 });
}

// ---- 응답 헬퍼 ----

export interface ApiError { error: { code: string; message: string } }

export function jsonError(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } } satisfies ApiError, { status });
}

export function anthropicError(err: unknown) {
  console.error('[ai] Claude API error', err instanceof Error ? err.message : err);
  if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError)
    return jsonError(500, 'ai_auth', 'AI 연결 설정에 문제가 있어요. 관리자에게 알려 주세요.');
  if (err instanceof Anthropic.RateLimitError)
    return jsonError(429, 'ai_rate_limited', '요청이 몰리고 있어요. 잠시 후 다시 실행해 주세요.');
  if (err instanceof Anthropic.BadRequestError)
    return jsonError(400, 'ai_bad_request', '요청 내용을 처리하지 못했어요. 입력을 조금 줄여서 다시 시도해 주세요.');
  if (err instanceof Anthropic.APIConnectionTimeoutError)
    return jsonError(504, 'ai_timeout', 'AI 응답이 늦어지고 있어요. 다시 실행해 주세요.');
  if (err instanceof Anthropic.APIConnectionError)
    return jsonError(502, 'ai_unreachable', 'AI 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');
  if (err instanceof Anthropic.APIError)
    return jsonError(502, 'ai_unavailable', 'AI가 잠시 응답하지 않아요. 잠시 후 다시 시도해 주세요.');
  return jsonError(500, 'internal', '알 수 없는 오류가 났어요. 다시 시도해 주세요.');
}

export const REFUSAL_MESSAGE = '이 요청은 AI가 작성할 수 없는 내용으로 판단했어요. 입력을 바꿔서 다시 시도해 주세요.';

// ---- 입력 검증 (길이 제한은 잘라내지 않고 거절한다) ----

export const LIMITS = {
  skillId: 40,
  inputs: 12,
  inputKey: 40,
  inputValue: 1000,
  brainItems: 60,
  brainText: 1500,
  rules: 40,
  ruleText: 200,
  output: 20000,
  feedback: 1000,
} as const;

export class ValidationError extends Error {}

const BRAIN_KINDS: BrainKind[] = ['brand', 'tone', 'customer', 'product'];
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function reqString(v: unknown, name: string, max: number, allowEmpty = false): string {
  if (typeof v !== 'string') throw new ValidationError(`${name} 값이 올바르지 않아요.`);
  if (!allowEmpty && !v.trim()) throw new ValidationError(`${name}을(를) 입력해 주세요.`);
  if (v.length > max) throw new ValidationError(`${name}이(가) 너무 길어요. ${max.toLocaleString()}자 이내로 줄여 주세요.`);
  return v;
}

export function parseInputs(v: unknown): Record<string, string> {
  if (v === undefined) return {};
  if (!isObj(v)) throw new ValidationError('입력값 형식이 올바르지 않아요.');
  const entries = Object.entries(v);
  if (entries.length > LIMITS.inputs) throw new ValidationError('입력 항목이 너무 많아요.');
  const out: Record<string, string> = {};
  for (const [k, val] of entries) {
    if (k.length > LIMITS.inputKey) throw new ValidationError('입력 항목 이름이 너무 길어요.');
    out[k] = reqString(val ?? '', '입력값', LIMITS.inputValue, true);
  }
  return out;
}

export function parseBrain(v: unknown): BrainItem[] {
  if (v === undefined) return [];
  if (!Array.isArray(v)) throw new ValidationError('My Brain 정보 형식이 올바르지 않아요.');
  if (v.length > LIMITS.brainItems) throw new ValidationError(`My Brain 정보는 ${LIMITS.brainItems}개까지 보낼 수 있어요.`);
  return v.map((b, i) => {
    if (!isObj(b) || !BRAIN_KINDS.includes(b.kind as BrainKind)) throw new ValidationError(`My Brain ${i + 1}번째 항목이 올바르지 않아요.`);
    return {
      id: String(b.id ?? i),
      kind: b.kind as BrainKind,
      text: reqString(b.text, 'My Brain 내용', LIMITS.brainText, true),
      source: typeof b.source === 'string' ? b.source : undefined,
      updatedAt: typeof b.updatedAt === 'string' ? b.updatedAt : '',
      enabled: b.enabled !== false,
    };
  });
}

export function parseRules(v: unknown): SkillRule[] {
  if (v === undefined) return [];
  if (!Array.isArray(v)) throw new ValidationError('규칙 형식이 올바르지 않아요.');
  if (v.length > LIMITS.rules) throw new ValidationError(`규칙은 ${LIMITS.rules}개까지 적용할 수 있어요.`);
  return v.map((r, i) => {
    if (!isObj(r)) throw new ValidationError(`${i + 1}번째 규칙이 올바르지 않아요.`);
    return {
      id: String(r.id ?? `rule-${i}`),
      skillId: String(r.skillId ?? ''),
      text: reqString(r.text, '규칙', LIMITS.ruleText),
      version: typeof r.version === 'number' ? r.version : 1,
      locked: r.locked === true,
      createdAt: typeof r.createdAt === 'string' ? r.createdAt : '',
    };
  });
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new ValidationError('요청 형식(JSON)이 올바르지 않아요.');
  }
  if (!isObj(body)) throw new ValidationError('요청 형식이 올바르지 않아요.');
  return body;
}
