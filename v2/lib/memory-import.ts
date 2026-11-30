// 쓰던 AI(Claude·ChatGPT)가 이미 아는 내 사업 정보를 한 번에 가져오기.
// 1) IMPORT_PROMPT 를 AI에 보내고 2) 받은 답을 parseMemoryImport 로 항목으로 나눈다. 순수 함수 (UI·서버·MCP 공용).
import type { BrainItem, BrainKind } from './types';

export const MEMORY_MAX = 120;
export const AVOID_PREFIX = '피하는 표현: ';

export const IMPORT_PROMPT = [
  '내 사업에 대해 이미 알고 있는 것(메모리, 지난 대화, 프로젝트)을 아래 형식으로만 정리해 주세요.',
  '',
  '[브랜드] 브랜드 이름·소개·핵심 가치',
  '[말투] 내가 글 쓸 때 쓰는 말투',
  '[피하는 표현] 내가 쓰지 않는 표현',
  '[고객] 주 고객과 그들의 고민',
  '[상품] 파는 상품·서비스 (가격 포함)',
  '',
  '규칙',
  '- 한 줄에 사실 하나, 종류마다 최대 4줄, 한 줄 60자 이내',
  '- 확실히 아는 것만 쓰고 지어내지 마세요. 모르면 "[고객] 모름"처럼 써 주세요',
  '- 위 형식의 줄 말고는 아무것도 쓰지 마세요 (인사·설명·제목 없이)',
].join('\n');

export const importLink = (app: 'claude' | 'chatgpt', prompt = IMPORT_PROMPT) =>
  (app === 'claude' ? 'https://claude.ai/new?q=' : 'https://chatgpt.com/?q=') + encodeURIComponent(prompt);

/** 중복 비교용: 공백·따옴표·끝 마침표 무시, 소문자 */
export const normMemory = (s: string) => s.toLowerCase().replace(/[\s"'“”‘’`.。]/g, '');

/** 한 줄 정리 + 길이 제한 */
export const clipMemory = (s: string) => {
  const t = s.replace(/\s+/g, ' ').trim();
  return t.length > MEMORY_MAX ? t.slice(0, MEMORY_MAX - 1).trimEnd() + '…' : t;
};

type Label = BrainKind | 'avoid';
const LABELS: [RegExp, Label][] = [
  [/^(피하는\s*(표현|말)|금지(어|\s*표현)?|쓰지\s*않는\s*(표현|말)|avoid(ed)?(\s*(words|phrases|expressions))?|don'?ts?)$/i, 'avoid'],
  [/^(브랜드|브랜드\s*(소개|정보|이름)|brand(ing)?)$/i, 'brand'],
  [/^(말투|어조|톤|문체|tone|voice|brand\s*voice|tone\s*(of\s*voice)?)$/i, 'tone'],
  [/^(고객|주\s*고객|타깃|타겟|대상|고객층|customers?|audience|target(\s*audience)?)$/i, 'customer'],
  [/^(상품|제품|서비스|상품\s*[·/]\s*서비스|products?|services?|offers?)$/i, 'product'],
];
const labelOf = (s: string): Label | null => {
  const t = s.replace(/[*_#]/g, '').trim();
  for (const [re, l] of LABELS) if (re.test(t)) return l;
  return null;
};
const UNKNOWN = /^(모름|모르겠|없음|알\s*수\s*없|정보\s*없|unknown|n\/?a|none|-|—|–)/i;

export interface ImportItem { kind: BrainKind; text: string; dup: boolean }

/**
 * AI 답을 사업 기억 항목으로 나눈다.
 * 받는 형식: `[브랜드] x` · `브랜드: x` · `- **브랜드**: x` · 영어 라벨(brand/tone/voice/customer/audience/product)
 * · 라벨만 있는 제목 줄(`## 고객`, `**고객**`, `[고객]`) 아래의 글머리 줄. 피하는 표현/금지 → 말투("피하는 표현: x").
 * "모름"·빈 값은 건너뛴다. 붙여 넣은 답 안의 중복은 하나만, 이미 있는 기억과 같으면 dup=true.
 */
export function parseMemoryImport(raw: string, existing: Pick<BrainItem, 'text'>[] = []): ImportItem[] {
  const have = new Set(existing.map(e => normMemory(e.text)));
  const seen = new Set<string>();
  const out: ImportItem[] = [];
  let current: Label | null = null;
  for (const line0 of raw.split(/\r?\n/)) {
    let line = line0.trim().replace(/^>\s*/, '').replace(/^(#{1,6}\s*|[-*•·▪◦]\s+|\d+[.)]\s+)/, '').trim();
    if (!line) continue;
    let label: Label | null = null;
    let value = '';
    const bracket = line.match(/^\*{0,2}[\[【［(（]\s*([^\]】］)）]{1,24}?)\s*[\]】］)）]\*{0,2}\s*[:：\-–—]?\s*(.*)$/);
    const colon = line.match(/^\*{0,2}([^:：]{1,24}?)\*{0,2}\s*[:：]\s*(.*)$/);
    if (bracket && labelOf(bracket[1])) { label = labelOf(bracket[1]); value = bracket[2]; }
    else if (colon && labelOf(colon[1])) { label = labelOf(colon[1]); value = colon[2]; }
    else if (labelOf(line)) { current = labelOf(line); continue; } // 제목 줄
    else if (current && /^([-*•·▪◦]|\d+[.)])\s+/.test(line0.trim())) { label = current; value = line; }
    else continue;
    if (label && !value.trim()) { current = label; continue; } // "[고객]" 만 있는 줄 = 제목
    current = label;
    value = value.replace(/\*\*|__/g, '').replace(/^\s*[-*•·]\s+/, '').trim();
    if (!value || UNKNOWN.test(value)) continue;
    const kind: BrainKind = label === 'avoid' ? 'tone' : label!;
    let text = label === 'avoid' && !/^피하는\s*표현/.test(value) ? AVOID_PREFIX + value : value;
    text = clipMemory(text);
    const key = normMemory(text);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push({ kind, text, dup: have.has(key) });
  }
  return out;
}

export const IMPORT_EXAMPLE = '[고객] 퇴근 후 공부하는 30대 직장인';
