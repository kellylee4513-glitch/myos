import type { SkillRunResult } from '../../../../lib/types';
import { getSkill } from '../../../../lib/ai/skills';
import { buildPrompt } from '../../../../lib/ai/prompt';
import { sampleOutput } from '../../../../lib/ai/sample';
import { CLAUDE_MODEL, FALLBACK_BETA, MAX_TOKENS } from '../../../../lib/ai/model';
import {
  LIMITS, REFUSAL_MESSAGE, ValidationError, anthropicError, getClient, jsonError,
  parseBrain, parseInputs, parseRules, readJson, reqString,
} from '../../../../lib/ai/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

export async function POST(req: Request) {
  let skillId: string, inputs: Record<string, string>, brain, rules;
  try {
    const body = await readJson(req);
    skillId = reqString(body.skillId, '스킬', LIMITS.skillId);
    inputs = parseInputs(body.inputs);
    brain = parseBrain(body.brain);
    rules = parseRules(body.rules);
  } catch (e) {
    if (e instanceof ValidationError) return jsonError(400, 'invalid_request', e.message);
    throw e;
  }

  const skill = getSkill(skillId);
  if (!skill) return jsonError(404, 'skill_not_found', '해당 스킬을 찾지 못했어요.');

  const prompt = buildPrompt(skill, inputs, brain, rules);
  const client = getClient();

  if (!client) {
    const applied = rules.filter((r) => prompt.appliedRuleIds.includes(r.id));
    const result: SkillRunResult = {
      output: sampleOutput(skill, inputs, applied),
      provider: 'sample',
      creditsUsed: 0,
      appliedRuleIds: prompt.appliedRuleIds,
    };
    return Response.json(result);
  }

  try {
    const res = await client.beta.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: MAX_TOKENS.run,
      betas: [FALLBACK_BETA],
      fallbacks: 'default',
      output_config: { effort: 'medium' },
      system: prompt.system,
      messages: [{ role: 'user', content: prompt.user }],
    });

    if (res.stop_reason === 'refusal') return jsonError(422, 'ai_refused', REFUSAL_MESSAGE);

    const output = res.content
      .flatMap((b) => (b.type === 'text' ? [b.text] : []))
      .join('')
      .trim();
    if (!output) return jsonError(502, 'ai_empty', 'AI가 빈 결과를 보냈어요. 다시 실행해 주세요.');

    const result: SkillRunResult = {
      output,
      provider: 'anthropic',
      model: res.model,
      creditsUsed: skill.credits,
      appliedRuleIds: prompt.appliedRuleIds,
    };
    return Response.json(result);
  } catch (err) {
    return anthropicError(err);
  }
}
