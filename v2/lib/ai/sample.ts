// API 키가 없을 때 쓰는 고정 샘플 결과 (투운사 요약 PDF 시나리오).
// 같은 입력이면 항상 같은 결과가 나온다.
import type { Skill, SkillRule } from '../types';

const LINK_LINE = '정리 노트는 프로필 링크의 요약 PDF에 담아 두었어요.';

const pick = (inputs: Record<string, string>, key: string, fallback: string) => inputs[key]?.trim() || fallback;

function ruleNote(rules: SkillRule[]) {
  if (!rules.length) return '';
  return `\n\n(적용한 규칙: ${rules.map((r) => (r.locked ? `[고정] ${r.text}` : r.text)).join(' / ')})`;
}

export function sampleOutput(skill: Skill, inputs: Record<string, string>, rules: SkillRule[]): string {
  const hasRules = rules.length > 0;

  if (skill.id === 'blog') {
    const topic = pick(inputs, 'topic', '투자자산운용사 요약 PDF');
    const keyword = pick(inputs, 'keyword', '투운사 독학');
    return [
      '제목 후보',
      `1. ${keyword}, 두꺼운 기본서 앞에서 막혔다면 이렇게 시작해 보세요`,
      `2. ${keyword} 3주 계획: 과목별로 먼저 볼 것만 골랐어요`,
      `3. ${keyword} 하면서 제가 가장 많이 틀린 부분 정리`,
      '',
      '본문',
      '투자자산운용사 기본서를 처음 펼치면 분량부터 부담이 됩니다.',
      '저도 첫 주에는 1과목만 붙잡고 있다가 진도가 거의 나가지 않았어요.',
      '',
      '[사진: 책상 위에 펼쳐 둔 기본서와 형광펜]',
      '',
      '그래서 방법을 바꿨습니다.',
      '과목마다 시험에 자주 나오는 개념을 먼저 훑고, 기본서는 그 개념을 확인하는 용도로만 봤어요.',
      '',
      '1과목은 금융상품과 세제, 2과목은 투자운용과 전략, 3과목은 직무윤리와 법규입니다.',
      '법규는 외울 양이 많지만 문제 유형이 반복돼서, 기출을 먼저 보고 돌아가는 편이 훨씬 빨랐어요.',
      '',
      '[사진: 과목별로 색을 나눈 공부 계획표]',
      '',
      '헷갈리는 수식은 따로 한 장에 모았습니다.',
      '책에 나온 공식과 수치는 그대로 옮겨 적고, 제 말로 바꾸지 않았어요. 시험장에서 헷갈리지 않으려면 원문 그대로가 제일 안전하더라고요.',
      '',
      '[사진: 손으로 정리한 공식 노트 한 장]',
      '',
      `이번에 만든 ${topic}에도 같은 기준을 그대로 적용했어요.`,
      '',
      '[사진: 요약 PDF 첫 페이지 화면]',
      '',
      hasRules ? LINK_LINE : `${LINK_LINE} 필요하신 분은 편하게 확인해 보세요.`,
      '',
      '태그',
      `#${keyword.replace(/\s+/g, '')} #투자자산운용사 #투운사 #투운사요약 #금융자격증 #자격증독학 #투운사기출 #자격증공부 #요약노트`,
    ].join('\n') + ruleNote(rules);
  }

  if (skill.id === 'reels') {
    const product = pick(inputs, 'product', '투운사 요약 PDF');
    const message = pick(inputs, 'message', '두꺼운 책 대신 핵심만');
    const length = pick(inputs, 'length', '30초');
    return [
      `커버 문구: ${message}`,
      `(길이: ${length})`,
      '',
      '장면 1 (0~3초)',
      '[화면] 책상 위에 쌓인 두꺼운 기본서 세 권, 위에서 내려다보는 구도',
      '[자막] 이걸 다 읽어야 할까요?',
      '',
      '장면 2 (3~10초)',
      '[화면] 손가락이 기본서를 빠르게 넘기다 멈춤',
      '[자막] 시험에 반복해서 나오는 건 생각보다 적어요',
      '',
      '장면 3 (10~22초)',
      '[화면] 과목별 핵심 개념이 한 장씩 넘어가는 화면',
      '[자막] 과목마다 먼저 볼 것만 골라 두었어요',
      '',
      '장면 4 (22~30초)',
      `[화면] ${product} 표지, 천천히 확대`,
      `[자막] ${message}`,
      '',
      '캡션',
      `투운사 준비하면서 가장 오래 걸린 건 "무엇부터 볼지" 정하는 일이었어요. ${hasRules ? '' : '필요하신 분은 프로필 링크에서 확인해 보세요. '}`.trim(),
      hasRules ? LINK_LINE : '',
      '#투운사 #투자자산운용사 #자격증공부 #금융자격증 #요약노트',
    ]
      .filter((l, i, arr) => !(l === '' && arr[i - 1] === ''))
      .join('\n') + ruleNote(rules);
  }

  // review-dm
  const product = pick(inputs, 'product', '투운사 요약 PDF');
  const benefit = inputs.benefit?.trim();
  return [
    '안 1',
    `안녕하세요! ${product} 구매해 주셔서 감사해요.`,
    '공부하시는 데 조금이라도 도움이 되고 있는지 궁금해서 연락드렸어요.',
    '괜찮으시다면 써 보신 느낌을 짧게 남겨 주실 수 있을까요?',
    benefit ? `후기를 남겨 주시면 감사의 마음으로 ${benefit} 보내 드릴게요.` : '한두 줄이어도 정말 큰 힘이 돼요.',
    '시험 준비 끝까지 응원할게요!',
    '',
    '안 2',
    `${product}로 공부하시는 건 어떠세요?`,
    '불편했던 점이나 더 있었으면 하는 내용이 있다면 그것도 편하게 알려 주세요.',
    '다음 판을 만들 때 꼭 반영할게요.',
    benefit ? `후기를 남겨 주신 분께는 ${benefit} 챙겨 드리고 있어요.` : '바쁘시면 답장 안 주셔도 괜찮아요.',
  ].join('\n') + ruleNote(rules);
}

export const SAMPLE_CANDIDATE = { text: '구매 안내는 마지막 한 줄에만', reason: '광고처럼 느껴진다는 피드백이 반복돼요' };
