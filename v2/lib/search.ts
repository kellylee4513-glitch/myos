// 전체 검색 (브라우저에서만): 사업 기억 · 스킬 · 작업 · 실행 기록을 한 번에 찾는다.
import { getBrain, getSkills, listRuns, listTasks } from './repo';
import { SKILLS } from './ai/skills';
import type { BrainItem, ContentTask, Skill, SkillRun } from './types';

export type SearchGroup = '사업 기억' | '스킬' | '작업' | '실행 기록';
export const SEARCH_GROUPS: SearchGroup[] = ['사업 기억', '스킬', '작업', '실행 기록'];
export interface SearchHit { key: string; group: SearchGroup; title: string; sub?: string; href: string }
export interface SearchIndex { brain: BrainItem[]; skills: Skill[]; tasks: ContentTask[]; runs: SkillRun[] }

const KIND: Record<string, string> = { brand: '브랜드', tone: '말투', customer: '고객', product: '상품' };
const firstLine = (s: string) => (s.split('\n').find(l => l.trim()) ?? '').replace(/^[#\s*>-]+/, '').trim();

export async function loadSearchIndex(): Promise<SearchIndex> {
  const safe = <T,>(p: Promise<T[]>) => p.catch(() => [] as T[]);
  const [brain, stored, tasks, runs] = await Promise.all([safe(getBrain()), safe(getSkills()), safe(listTasks()), safe(listRuns(undefined, 50))]);
  const skills = [...stored, ...SKILLS.filter(s => !stored.some(x => x.id === s.id))];
  return { brain, skills, tasks, runs };
}

export function searchIndex(ix: SearchIndex, query: string, perGroup = 5): SearchHit[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const match = (...parts: (string | undefined)[]) => { const h = parts.join(' ').toLowerCase(); return words.every(w => h.includes(w)); };
  const skillName = (id: string) => ix.skills.find(s => s.id === id)?.name ?? id;
  const hits: SearchHit[] = [
    ...ix.brain.filter(b => match(b.text, KIND[b.kind], b.source)).slice(0, perGroup)
      .map(b => ({ key: 'b' + b.id, group: '사업 기억' as const, title: b.text, sub: `${KIND[b.kind]}${b.enabled ? '' : ' · 사용 안 함'}`, href: '/memory' })),
    ...ix.skills.filter(s => match(s.name, s.description)).slice(0, perGroup)
      .map(s => ({ key: 's' + s.id, group: '스킬' as const, title: s.name, sub: s.description, href: `/skills?skill=${encodeURIComponent(s.id)}` })),
    ...ix.tasks.filter(t => match(t.title, t.channel, t.skill)).slice(0, perGroup)
      .map(t => ({ key: 't' + t.id, group: '작업' as const, title: t.title, sub: [t.channel, t.skill, t.due].filter(Boolean).join(' · '), href: '/workplace' })),
    ...ix.runs.filter(r => match(firstLine(r.output), skillName(r.skillId))).slice(0, perGroup)
      .map(r => ({ key: 'r' + r.id, group: '실행 기록' as const, title: firstLine(r.output) || '(빈 결과)', sub: `${skillName(r.skillId)} · ${new Date(r.createdAt).toLocaleDateString('ko-KR')}`, href: `/skills?skill=${encodeURIComponent(r.skillId)}` })),
  ];
  return hits;
}
