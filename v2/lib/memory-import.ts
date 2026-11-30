// 쓰던 AI(Claude·ChatGPT)가 이미 아는 내 사업 정보를 한 번에 가져오기.
// 1) IMPORT_PROMPT 를 AI에 보내고 2) 받은 답을 parseMemoryImport 로 항목으로 나눈다. 순수 함수 (UI·서버·MCP 공용).
import type { BrainItem, BrainKind } from './types';

export const MEMORY_MAX = 120;
export const AVOID_PREFIX = '피하는 표현: ';
/** 종류마다 기본으로 체크하는 개수 */
export const PER_KIND_CHECKED = 4;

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

export type ImportLabel = BrainKind | 'avoid';
// 위에서부터 먼저 맞는 것 (예: "브랜드 말투" → 말투, "타깃 고객" → 고객)
const LABELS: [RegExp, ImportLabel][] = [
  [/피하는\s*(표현|말)|금지|쓰지\s*않는\s*(표현|말)|avoid|don'?ts?\b/i, 'avoid'],
  [/말투|어조|문체|^톤$|톤\s*앤\s*매너|tone|voice/i, 'tone'],
  [/고객|타깃|타겟|대상|customers?|audience|target/i, 'customer'],
  [/상품|제품|서비스|products?|services?|offers?/i, 'product'],
  [/브랜드|brand/i, 'brand'],
];
const PREFIX = /^(주요|핵심|대표|메인|나의|내)\s*/;
/** 라벨 글자 → 종류. 앞의 "주요/핵심/대표/메인/나의/내"는 떼고, 라벨 단어가 들어 있으면 맞는 것으로 본다. */
export function labelOf(s: string): ImportLabel | null {
  const t = s.replace(/[*_#`]/g, '').trim().replace(PREFIX, '').trim();
  if (!t || t.length > 20) return null;
  for (const [re, l] of LABELS) if (re.test(t)) return l;
  return null;
}
/** MCP 등에서 받은 종류 값(영어·한국어·비슷한 말) → BrainKind. 모르면 null */
export function kindOf(v: string): BrainKind | null {
  const l = labelOf(v);
  return l === 'avoid' ? 'tone' : l;
}

const UNKNOWN_START = /^(모름|모르겠|없음|없어요|없습니다|알\s*수\s*없|정보\s*없|unknown|not\s*(sure|known)|n\/?a\b|none\b|-+$|—|–)/i;
const UNKNOWN_ANY = /정보(가)?\s?없|없어요|없습니다|확인(이)?\s?필요|알려진\s(바|정보)(가)?\s?없|기억(나는|하는)\s(것|정보)(이)?\s?없|not\s(sure|known)|unknown|모름/i;
const isUnknown = (v: string) => UNKNOWN_START.test(v) || (v.length <= 30 && UNKNOWN_ANY.test(v));

// 제목 아래 글머리 줄에서는 "가격: …" 같은 작은 라벨과 헷갈리지 않게, 라벨 단어 그대로일 때만 새 종류로 본다
const STRICT = /^(브랜드(명|\s*이름)?|말투|톤|어조|문체|피하는\s*표현|금지(어)?|고객(층)?|타깃(\s*고객)?|타겟(\s*고객)?|상품|제품|서비스|상품\s*[·/]\s*서비스|brand|tone|voice|customers?|audience|target|products?|services?)$/i;
const strictLabel = (s: string) => STRICT.test(s.replace(/[*_#`]/g, '').trim().replace(PREFIX, '').trim());
const BULLET = /^([-*•·▪◦]|\d+[.)])\s+/;
const BRAND_SUB = /^(브랜드\s*이름|브랜드명|이름|name)\s*[:：]\s*/i;

/** 괄호 밖의 ", " " / " " · " 로 나눈다. 모든 조각이 4자 이상일 때만 */
export function splitProduct(v: string): string[] {
  const parts: string[] = [];
  let depth = 0, cur = '';
  for (let i = 0; i < v.length; i++) {
    const c = v[i];
    if ('([{（【'.includes(c)) depth++;
    else if (')]}）】'.includes(c)) depth = Math.max(0, depth - 1);
    const sep = depth === 0 && (v.startsWith(', ', i) ? 2 : v.startsWith(' / ', i) || v.startsWith(' · ', i) ? 3 : 0);
    if (sep) { parts.push(cur); cur = ''; i += sep - 1; continue; }
    cur += c;
  }
  parts.push(cur);
  const t = parts.map(p => p.trim());
  // 가격·수량만 있는 조각("9,900원", "월 9,900원")이 있으면 한 상품의 설명이라 나누지 않는다
  const priceOnly = /^(월|연|1회|회당|정가|할인가)?\s*[\d,.]+\s*(원|만\s*원|달러|%|p|페이지|개|권|회)?(\s*\/\s*\S{1,4})?$/;
  return t.length > 1 && t.every(p => p.length >= 4 && !priceOnly.test(p)) ? t : [v.trim()];
}

export interface ImportItem {
  kind: BrainKind; text: string;
  /** 이미 있는 기억과 같다 */
  dup: boolean;
  /** 이미 있는 기억이나 붙여 넣은 다른 항목과 비슷하다 (한쪽이 다른 쪽을 포함) */
  similar: boolean;
  /** 기본 체크 여부: 같음·비슷함이 아니고, 종류마다 앞의 4개까지 */
  checked: boolean;
}

/**
 * AI 답을 사업 기억 항목으로 나눈다.
 * 상품은 괄호 밖의 ", " " / " " · " 로 나누되 조각이 모두 4자 이상이고 가격만 있는 조각이 없을 때만.
 * 받는 형식: `[브랜드] x` · `브랜드: x` · `- **브랜드**: x` · 영어 라벨(brand/tone/voice/customer/audience/product)
 * · 라벨만 있는 제목 줄(`## 주요 고객`, `**고객**`, `[고객]`, `고객:`) 아래의 글머리 줄.
 * 모르는 제목 줄이나 설명 줄이 나오면 그 아래 글머리 줄은 건너뛴다.
 * 피하는 표현/금지 → 말투("피하는 표현: x"). 브랜드의 "이름:" 같은 작은 라벨은 뗀다. 상품은 쉼표·/·· 로 여러 개로 나눈다.
 * "모름"·"정보 없음" 같은 값은 건너뛴다. 붙여 넣은 답 안의 같은 항목은 하나만.
 */
export function parseMemoryImport(raw: string, existing: Pick<BrainItem, 'text'>[] = []): ImportItem[] {
  const have = existing.map(e => normMemory(e.text)).filter(Boolean);
  const haveSet = new Set(have);
  const out: (ImportItem & { key: string })[] = [];
  let current: ImportLabel | null = null;
  const push = (label: ImportLabel, value0: string) => {
    let value = value0.replace(/\*\*|__/g, '').replace(/^\s*[-*•·]\s+/, '').trim();
    if (!value || isUnknown(value)) return;
    const kind: BrainKind = label === 'avoid' ? 'tone' : label;
    if (kind === 'brand') value = value.replace(BRAND_SUB, '').trim();
    const values = kind === 'product' ? splitProduct(value) : [value];
    for (const v of values) {
      if (!v || isUnknown(v)) continue;
      const text = clipMemory(label === 'avoid' && !/^피하는\s*표현/.test(v) ? AVOID_PREFIX + v : v);
      const key = normMemory(text);
      if (!key || out.some(o => o.key === key)) continue;
      const dup = haveSet.has(key);
      const near = (a: string, b: string) => a !== b && Math.min(a.length, b.length) >= 4 && (a.includes(b) || b.includes(a));
      let similar = !dup && have.some(h => near(h, key));
      for (const o of out) {
        if (!near(o.key, key)) continue;
        if (key.length > o.key.length) o.similar = true; else similar = true; // 붙여 넣은 것끼리는 긴 쪽을 남긴다
      }
      out.push({ kind, text, dup, similar, checked: false, key });
    }
  };
  for (const line0 of raw.split(/\r?\n/)) {
    const t0 = line0.trim().replace(/^>\s*/, '');
    if (!t0) continue;
    const isBullet = BULLET.test(t0);
    const isHeading = /^#{1,6}\s/.test(t0);
    const line = t0.replace(/^#{1,6}\s*/, '').replace(BULLET, '').trim();
    const bracket = line.match(/^\*{0,2}[\[【［(（]\s*([^\]】］)）]{1,24}?)\s*[\]】］)）]\*{0,2}\s*[:：\-–—]?\s*(.*)$/);
    const colon = line.match(/^\*{0,2}([^:：]{1,24}?)\*{0,2}\s*[:：]\s*(.*)$/);
    let label: ImportLabel | null = null, value = '';
    if (bracket && labelOf(bracket[1])) { label = labelOf(bracket[1]); value = bracket[2]; }
    else if (colon && labelOf(colon[1]) && (!(isBullet && current) || /^\*\*/.test(line) || strictLabel(colon[1]))) { label = labelOf(colon[1]); value = colon[2]; }
    if (label) {
      current = label;
      if (value.trim()) push(label, value); // 값이 없으면 제목 줄
      continue;
    }
    const whole = isHeading || /^\*\*[^*]+\*\*:?$/.test(line) || /^[^\s].{0,20}[:：]$/.test(line) || (!isBullet && line.length <= 20);
    if (!isBullet && whole) { current = labelOf(line.replace(/[:：]$/, '')); continue; } // 제목 줄: 모르는 제목이면 초기화
    if (isBullet && current) { push(current, line); continue; }
    if (!isBullet) current = null; // 설명 줄
  }
  // 종류마다 앞의 4개까지 기본 체크
  const count: Partial<Record<BrainKind, number>> = {};
  return out.map(({ key: _k, ...o }) => {
    const ok = !o.dup && !o.similar && (count[o.kind] ?? 0) < PER_KIND_CHECKED;
    if (ok) count[o.kind] = (count[o.kind] ?? 0) + 1;
    return { ...o, checked: ok };
  });
}

export const IMPORT_EXAMPLE = '[고객] 퇴근 후 공부하는 30대 직장인';
