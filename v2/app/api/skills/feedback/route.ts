import type { FeedbackResult } from '../../../../lib/types';
import { getSkill } from '../../../../lib/ai/skills';
import { buildFeedbackPrompt } from '../../../../lib/ai/prompt';
import { SAMPLE_CANDIDATE } from '../../../../lib/ai/sample';
import { CLAUDE_MODEL, FALLBACK_BETA, MAX_TOKENS } from '../../../../lib/ai/model';
import {
  LIMITS, REFUSAL_MESSAGE, ValidationError, anthropicError, getClient, jsonError,
  parseRules, readJson, reqString,
} from '../../../../lib/ai/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const RULE_MAX = 40;
const REASON_MAX = 80;

// 구조화 출력: 규칙 후보 하나를 JSON으로 받는다.
const CANDIDATE_SCHEMA = {
  type: 'object',
  properties: {
    text: { type: 'string', description: '한국어 명령형 규칙 한 문장, 40자 이하' },
    reason: { type: 'string', description: '제안 이유 한 줄' },
  },
  required: ['text', 'reason'],
  additionalProperties: false,
};

const norm = (s: string) => s.replace(/[\s.,!?·'"“”‘’]/g, '').toLowerCase();

export async function POST(req: Request) {
  let skillId: string, output: string, feedback: string, rules;
  try {
    const body = await readJson(req);
    skillId = reqString(body.skillId, '스킬', LIMITS.skillId);
    output = reqString(body.output ?? '', '결과물', LIMITS.output, true);
    feedback = reqString(body.feedback, '피드백', LIMITS.feedback);
    rules = parseRules(body.rules);
  } catch (e) {
    if (e instanceof ValidationError) return jsonError(400, 'invalid_request', e.message);
    throw e;
  }

  const skill = getSkill(skillId);
  if (!skill) return jsonError(404, 'skill_not_found', '해당 스킬을 찾지 못했어요.');

  const existing = new Set(rules.map((r) => norm(r.text)));
  const client = getClient();

  if (!client) {
    const candidate = existing.has(norm(SAMPLE_CANDIDATE.text))
      ? { text: '혜택·가격 언급은 한 번만', reason: '이미 있는 규칙 외에 광고 느낌을 줄일 방법이에요' }
      : SAMPLE_CANDIDATE;
    return Response.json({ candidate, provider: 'sample' } satisfies FeedbackResult);
  }

  const prompt = buildFeedbackPrompt(skill, output, feedback, rules);

  try {
    const res = await client.beta.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: MAX_TOKENS.feedback,
      betas: [FALLBACK_BETA],
      fallbacks: 'default',
      output_config: { effort: 'low', format: { type: 'json_schema', schema: CANDIDATE_SCHEMA } },
      system: prompt.system,
      messages: [{ role: 'user', content: prompt.user }],
    });

    if (res.stop_reason === 'refusal') return jsonError(422, 'ai_refused', REFUSAL_MESSAGE);

    const raw = res.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
    let parsed: { text?: unknown; reason?: unknown };
    try {
      parsed = JSON.parse(raw);
    } catch {
      return jsonError(502, 'ai_bad_output', '규칙 후보를 만들지 못했어요. 다시 시도해 주세요.');
    }
    const text = typeof parsed.text === 'string' ? parsed.text.trim().replace(/[.。]$/, '') : '';
    const reason = typeof parsed.reason === 'string' ? parsed.reason.trim() : '';
    if (!text) return jsonError(502, 'ai_bad_output', '규칙 후보를 만들지 못했어요. 다시 시도해 주세요.');
    if (existing.has(norm(text)))
      return jsonError(409, 'duplicate_rule', '이미 같은 규칙이 있어요. 피드백을 조금 더 구체적으로 적어 주세요.');

    const result: FeedbackResult = {
      candidate: {
        text: text.length > RULE_MAX ? text.slice(0, RULE_MAX).trim() : text,
        reason: reason.length > REASON_MAX ? `${reason.slice(0, REASON_MAX - 1).trim()}…` : reason,
      },
      provider: 'anthropic',
    };
    return Response.json(result);
  } catch (err) {
    return anthropicError(err);
  }
}
