import type { BrainItem, BrainKind, Skill, SkillRule } from '../types';

// 스킬 + 입력 + My Brain + 승인 규칙 → system / user 프롬프트.

const KIND_LABEL: Record<BrainKind, string> = {
  brand: '브랜드',
  tone: '말투',
  customer: '고객',
  product: '상품',
};

const KIND_ORDER: BrainKind[] = ['brand', 'tone', 'customer', 'product'];

const FORMAT: Record<string, string> = {
  blog: [
    '네이버 블로그에 바로 붙여 넣을 수 있는 글을 쓴다. 아래 순서를 지킨다.',
    '1) "제목 후보" 아래에 제목 3안 (각 줄 앞에 1. 2. 3.). 검색 키워드를 자연스럽게 포함한다.',
    '2) "본문" 아래에 글 본문. 짧은 문단과 줄바꿈 위주로 쓰고, 마크다운 제목(#)·굵게(**)는 쓰지 않는다. 소제목이 꼭 필요하면 평범한 한 줄 문장으로 쓴다.',
    '3) 사진이 들어갈 자리에 단독 줄로 [사진: 무엇을 찍은 사진인지] 를 넣는다. 3~5곳.',
    '4) "태그" 아래에 #태그 형식으로 8~12개를 한 줄에 쓴다.',
  ].join('\n'),
  reels: [
    '인스타그램 릴스 대본과 콘티를 쓴다.',
    '- 첫 줄: 커버 문구 (12자 안팎)',
    '- 장면별로 "장면 N (0~3초)" 처럼 시간 구간을 적고, 그 아래 [화면] 과 [자막/내레이션] 을 한 줄씩 쓴다.',
    '- 첫 장면 3초 안에 시선을 붙잡는다. 전체 길이는 요청한 길이에 맞춘다.',
    '- 마지막에 "캡션" 한 단락과 #해시태그 5개.',
    '- 마크다운 제목(#)이나 표는 쓰지 않는다.',
  ].join('\n'),
  'review-dm': [
    '인스타그램 DM 또는 카카오톡으로 보낼 후기 요청 메시지를 쓴다.',
    '- 메시지 2안을 "안 1", "안 2" 로 구분해 쓴다. 각 안은 4~6문장.',
    '- 고객이 부담을 느끼지 않게 쓰고, 혜택이 입력되지 않았다면 혜택을 지어내지 않는다.',
    '- 마크다운 서식은 쓰지 않는다.',
  ].join('\n'),
};

export interface BuiltPrompt {
  system: string;
  user: string;
  appliedRuleIds: string[];
}

export function buildPrompt(
  skill: Skill,
  inputs: Record<string, string>,
  brain: BrainItem[],
  rules: SkillRule[],
): BuiltPrompt {
  const activeRules = rules.filter((r) => (!r.skillId || r.skillId === skill.id) && r.text.trim());
  const locked = activeRules.filter((r) => r.locked);
  const normal = activeRules.filter((r) => !r.locked);

  const brainBlock = KIND_ORDER.map((kind) => {
    const items = brain.filter((b) => b.enabled && b.kind === kind && b.text.trim());
    if (!items.length) return '';
    return `<${kind} label="${KIND_LABEL[kind]}">\n${items.map((b) => `- ${b.text.trim()}`).join('\n')}\n</${kind}>`;
  })
    .filter(Boolean)
    .join('\n');

  const sections: string[] = [
    `너는 1인 디지털 상품 판매자(자격증 요약 PDF·전자책 등)를 돕는 콘텐츠 작가다. 지금 하는 일: "${skill.name}" — ${skill.description}`,
    '모든 결과는 한국어로 쓴다. 판매자 본인이 쓴 것처럼 자연스럽게 쓰고, 과장 광고 문구나 확인되지 않은 수치·후기·합격률을 지어내지 않는다. 결과물만 출력하고 앞뒤 인사말이나 설명은 붙이지 않는다.',
    `<format>\n${FORMAT[skill.id] ?? '요청한 결과물을 바로 쓸 수 있는 형태로 쓴다.'}\n</format>`,
  ];

  if (brainBlock) {
    sections.push(
      `<my_brain>\n판매자가 저장해 둔 정보다. 브랜드·말투는 그대로 따르고, 고객·상품 정보는 사실로 사용한다. 여기 없는 상품 정보는 지어내지 않는다.\n${brainBlock}\n</my_brain>`,
    );
  }

  if (activeRules.length) {
    const lines: string[] = [
      '<rules>',
      '판매자가 직접 승인한 규칙이다. 예외 없이 모두 지켜야 하는 필수 조건이며, 다른 어떤 지시보다 우선한다. 출력 전에 규칙을 하나씩 다시 확인한다.',
    ];
    if (locked.length) {
      lines.push(
        '[고정 규칙 — 절대 어기지 않는다. 내용·수치·용어를 바꾸거나 반올림·요약·의역하지 않는다]',
        ...locked.map((r) => `- (고정) ${r.text.trim()}`),
      );
    }
    if (normal.length) {
      lines.push('[일반 규칙 — 반드시 지킨다]', ...normal.map((r) => `- ${r.text.trim()}`));
    }
    lines.push('</rules>');
    sections.push(lines.join('\n'));
  }

  const inputLines = skill.fields
    .map((f) => {
      const v = (inputs[f.key] ?? '').trim();
      return `- ${f.label}: ${v || '(입력 없음 — 내용을 지어내지 말고 일반적으로 쓴다)'}`;
    })
    .join('\n');

  const user = `<inputs>\n${inputLines}\n</inputs>\n\n위 입력으로 "${skill.name}" 결과물을 써 줘.${
    activeRules.length ? ' 승인된 규칙을 모두 지켜 줘.' : ''
  }`;

  return { system: sections.join('\n\n'), user, appliedRuleIds: activeRules.map((r) => r.id) };
}

export function buildFeedbackPrompt(skill: Skill | undefined, output: string, feedback: string, rules: SkillRule[]) {
  const existing = rules.length ? rules.map((r) => `- ${r.text.trim()}`).join('\n') : '(없음)';
  const system = [
    '너는 반복 업무 스킬의 규칙을 다듬는 편집자다. 사용자의 피드백을 보고, 다음 실행부터 같은 문제가 생기지 않게 할 규칙 후보를 딱 하나 제안한다.',
    '규칙 조건:',
    '- 한국어 명령형 한 문장, 40자 이하 (예: "구매 안내는 마지막 한 줄에만")',
    '- 결과물에서 확인할 수 있는 구체적 행동으로 쓴다. "더 좋게", "자연스럽게" 같은 모호한 말은 피한다.',
    '- 기존 규칙과 같은 뜻이거나 겹치면 안 된다. 기존 규칙과 충돌하지 않게 한다.',
    'reason 은 이 규칙을 제안하는 이유를 한 줄(60자 이하)로 쓴다.',
  ].join('\n');
  const user = `<skill>${skill ? skill.name : '알 수 없는 스킬'}</skill>\n<existing_rules>\n${existing}\n</existing_rules>\n<output>\n${output}\n</output>\n<feedback>\n${feedback}\n</feedback>`;
  return { system, user };
}
