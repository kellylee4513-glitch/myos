// MYAI OS 원격 MCP 서버 정의. 사용자가 자기 Claude(구독) 안에서 MYAI의 사업 기억·스킬·규칙을 쓰게 한다.
// 글은 사용자의 Claude가 쓰고(우리 AI 비용 0), 결과·피드백·작업은 MYAI에 저장된다.
// 규칙은 여기서 바로 반영하지 않는다: 후보로만 저장하고 대표님이 MYAI 승인함에서 승인해야 반영된다.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { buildPrompt } from '../ai/prompt';
import { clipMemory, kindOf, normMemory } from '../memory-import';
import type { McpStore } from './store';

const text = (t: string) => ({ content: [{ type: 'text' as const, text: t }] });
const KIND: Record<string, string> = { brand: '브랜드', tone: '말투', customer: '고객', product: '상품' };
const STATUS: Record<string, string> = { idea: '아이디어', make: '만드는 중', appr: '승인 대기', sched: '예약됨', done: '게시됨' };

export function buildMcpServer(store: McpStore, appUrl: string) {
  const server = new McpServer({ name: 'myai-os', title: 'MYAI OS', version: '1.0.0' }, {
    instructions: [
      'MYAI OS는 1인 판매자의 사업 기억(브랜드·말투·고객·상품)과 반복 업무 스킬(지시문+규칙)을 저장하는 앱이다.',
      '글·대본을 쓸 때는 먼저 prepare_skill_run 으로 지시문을 받아 그대로 따르고, 완성본은 save_result 로 저장한다.',
      '사용자가 사업 정보(브랜드·말투·고객·상품)를 MYAI로 가져오거나 저장해 달라고 하면, 네가 이미 아는 것(메모리·지난 대화·프로젝트)으로 save_business_memory 를 한 번에 호출한다. 확실한 사실만, 지어내지 않는다.',
      '사용자가 결과에 불만을 말하면 짧은 규칙 후보 1개를 propose_rule 로 저장한다. 규칙은 사용자가 MYAI 승인함에서 승인해야 반영된다.',
      store.demo ? '지금은 데모 연결이라 샘플 데이터만 읽고, 저장은 되지 않는다.' : '',
    ].filter(Boolean).join('\n'),
  });
  const demoNote = store.demo ? '\n\n(데모 연결이라 실제로 저장되지 않았어요. MYAI 설정에서 내 연결 주소를 만들면 저장돼요.)' : '';

  server.registerTool('get_business_memory', {
    title: '사업 기억 보기',
    description: '브랜드·말투·고객·상품 등 저장된 사업 기억을 가져온다. 사용 중인 항목만 결과물에 반영해야 한다.',
    inputSchema: {},
    annotations: { readOnlyHint: true },
  }, async () => {
    const items = (await store.brain()).filter(b => b.enabled);
    if (!items.length) return text('저장된 사업 기억이 없어요. MYAI 앱의 사업 기억 화면에서 추가할 수 있어요.');
    return text(items.map(b => `- [${KIND[b.kind] ?? b.kind}] ${b.text}`).join('\n'));
  });

  server.registerTool('save_business_memory', {
    title: '사업 기억 저장',
    description: '사용자의 사업 정보를 MYAI 사업 기억에 한 번에 저장한다. 네가 이미 아는 것(메모리, 지난 대화, 프로젝트, 이 대화)에서 확실한 사실만 골라 항목 하나에 사실 하나씩 넣는다. 추측하거나 지어내지 말 것. 모르는 종류는 빼도 된다. 쓰지 않는 표현은 kind="tone", text="피하는 표현: …" 으로. 이미 있는 기억과 같은 항목은 건너뛴다.',
    inputSchema: {
      items: z.array(z.object({
        // 정해진 4개를 권하지만 audience·voice·service·고객 같은 비슷한 말도 받아서 바꾼다
        kind: z.union([z.enum(['brand', 'tone', 'customer', 'product']), z.string().max(40)]).describe('brand=브랜드, tone=말투, customer=고객, product=상품'),
        text: z.string().min(1).max(120).describe('사실 하나, 한국어 60자 안팎. 예: 퇴근 후 공부하는 30대 직장인'),
      })).min(1).max(20).describe('저장할 항목 (최대 20개, 종류마다 4개 이내 권장)'),
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
  }, async ({ items }) => {
    const seen = new Set((await store.brain()).map(b => normMemory(b.text)));
    let saved = 0, skipped = 0, unknown = 0;
    for (const it of items) {
      const kind = kindOf(it.kind);
      if (!kind) { unknown++; continue; }
      const t = clipMemory(/^(avoid|금지|피하는)/i.test(it.kind) && !/^피하는\s*표현/.test(it.text) ? '피하는 표현: ' + it.text : it.text);
      const key = normMemory(t);
      if (!key || seen.has(key)) { skipped++; continue; }
      seen.add(key);
      if (await store.addBrain(kind, t, '내 AI에서 가져옴')) saved++;
    }
    const extra = unknown ? ` 종류를 알 수 없는 ${unknown}개는 뺐어요 (brand·tone·customer·product 중 하나로 보내 주세요).` : '';
    const head = (store.demo ? `저장할 항목 ${items.length - skipped - unknown}개를 확인했어요 (중복 ${skipped}개 건너뜀).` : `사업 기억에 ${saved}개 저장했어요 (중복 ${skipped}개 건너뜀).`) + extra;
    return text(`${head} MYAI 사업 기억에서 확인·수정할 수 있어요: ${appUrl}/memory${demoNote}`);
  });

  server.registerTool('list_skills', {
    title: '스킬 목록',
    description: '저장된 스킬(반복 업무)과 각 스킬의 입력 칸, 승인된 규칙 수를 보여준다.',
    inputSchema: {},
    annotations: { readOnlyHint: true },
  }, async () => {
    const skills = await store.skills();
    const lines = await Promise.all(skills.map(async s => {
      const rules = await store.rules(s.id);
      return `- ${s.id} · ${s.name}: ${s.description}\n  입력 칸: ${s.fields.map(f => `${f.key}(${f.label})`).join(', ')} · 승인된 규칙 ${rules.length}개`;
    }));
    return text(lines.join('\n'));
  });

  server.registerTool('prepare_skill_run', {
    title: '스킬 실행 준비',
    description: '스킬 하나를 실행하기 위한 전체 지시문(사업 기억 + 승인된 규칙 포함)을 돌려준다. 받은 지시문을 그대로 따라 결과물을 작성한 뒤 save_result 로 저장할 것.',
    inputSchema: {
      skill_id: z.string().describe('list_skills 의 스킬 id (예: blog, reels, review-dm)'),
      inputs: z.record(z.string(), z.string()).describe('스킬 입력 칸 값. 예: {"topic":"투운사 요약 PDF","keyword":"투운사 독학"}'),
    },
    annotations: { readOnlyHint: true },
  }, async ({ skill_id, inputs }) => {
    const skill = (await store.skills()).find(s => s.id === skill_id);
    if (!skill) return { ...text(`스킬을 찾지 못했어요: ${skill_id}. list_skills 로 id를 확인해 주세요.`), isError: true };
    const [brain, rules] = await Promise.all([store.brain(), store.rules(skill_id)]);
    const p = buildPrompt(skill, inputs, brain, rules);
    return text(`# 작성 지시 (반드시 따를 것)\n${p.system}\n\n# 요청\n${p.user}\n\n# 저장할 때\nsave_result 에 skill_id="${skill_id}", applied_rule_ids=${JSON.stringify(p.appliedRuleIds)} 를 함께 넘겨 주세요.`);
  });

  server.registerTool('save_result', {
    title: '결과 저장',
    description: '작성한 결과물을 MYAI 실행 기록에 저장한다. 사용자가 MYAI 앱에서 게시 여부를 기록하고 피드백을 남길 수 있다.',
    inputSchema: {
      skill_id: z.string(),
      inputs: z.record(z.string(), z.string()).optional(),
      output: z.string().max(20000).describe('완성된 결과물 전문'),
      applied_rule_ids: z.array(z.string()).optional(),
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
  }, async ({ skill_id, inputs, output, applied_rule_ids }) => {
    const id = await store.saveRun(skill_id, inputs ?? {}, output, applied_rule_ids ?? []);
    return text(`저장했어요 (실행 기록 ${id}). MYAI → My Skills 에서 "그대로 게시 / 고쳐서 게시 / 안 씀"을 기록할 수 있어요: ${appUrl}/skills${demoNote}`);
  });

  server.registerTool('propose_rule', {
    title: '규칙 후보 제안',
    description: '사용자의 피드백(예: "너무 광고 같아요")을 다음 실행에 쓸 짧은 규칙 후보 1개로 바꿔 저장한다. 바로 반영되지 않고 MYAI 승인함에서 사용자가 승인해야 반영된다. 기존 규칙과 겹치지 않게 할 것.',
    inputSchema: {
      skill_id: z.string(),
      feedback: z.string().max(1000).describe('사용자가 한 말 그대로'),
      rule: z.string().max(60).describe('명령형 한국어 규칙, 40자 이내. 예: 구매 안내는 마지막 한 줄에만'),
      reason: z.string().max(200).describe('왜 이 규칙이 필요한지 한 줄'),
      run_id: z.string().optional(),
    },
    annotations: { readOnlyHint: false, destructiveHint: false },
  }, async ({ skill_id, feedback, rule, reason, run_id }) => {
    const norm = (s: string) => s.replace(/\s/g, '');
    const [rules, cands] = await Promise.all([store.rules(skill_id), store.candidates(skill_id)]);
    if (rules.some(r => norm(r.text) === norm(rule)) || cands.some(c => c.status === 'pending' && norm(c.text) === norm(rule)))
      return text(`이미 있는 규칙이에요: "${rule}". 다른 표현이 필요하면 다시 제안해 주세요.`);
    await store.addCandidate(skill_id, feedback, rule, reason, run_id);
    return text(`규칙 후보를 저장했어요: "${rule}". MYAI 승인함에서 승인하면 다음 실행부터 반영돼요: ${appUrl}/approval${demoNote}`);
  });

  server.registerTool('list_week_tasks', {
    title: '이번 주 작업 보기',
    description: 'MYAI Workplace의 이번 주 콘텐츠 작업(아이디어·만드는 중·승인 대기·예약됨·게시됨)을 보여준다.',
    inputSchema: {},
    annotations: { readOnlyHint: true },
  }, async () => {
    const ts = await store.tasks();
    if (!ts.length) return text('이번 주 작업이 없어요.');
    return text(ts.map(t => `- [${STATUS[t.status]}] ${t.title} · ${t.channel}${t.due ? ' · ' + t.due : ''}`).join('\n'));
  });

  server.registerTool('add_task', {
    title: '작업 추가',
    description: 'MYAI Workplace 보드에 콘텐츠 작업을 아이디어로 추가한다.',
    inputSchema: {
      title: z.string().max(120),
      channel: z.string().max(40).describe('예: 인스타, 블로그, DM, 스마트스토어'),
      skill: z.string().max(60).optional().describe('어떤 스킬로 만들지 (예: 네이버 블로그 글)'),
      due: z.string().max(40).optional().describe('예: 금 28 · 09:00'),
    },
    annotations: { readOnlyHint: false, destructiveHint: false },
  }, async ({ title, channel, skill, due }) => {
    await store.addTask({ title, channel, skill: skill ?? '', due });
    return text(`Workplace 보드에 아이디어로 추가했어요: ${title}. ${appUrl}/workplace${demoNote}`);
  });

  // ChatGPT 커넥터(일반 채팅·딥 리서치)가 요구하는 검색/가져오기 도구. 읽기 전용.
  type Doc = { id: string; title: string; text: string; url: string };
  const docs = async (): Promise<Doc[]> => {
    const [brain, skills, tasks] = await Promise.all([store.brain(), store.skills(), store.tasks()]);
    const out: Doc[] = brain.filter(b => b.enabled).map(b => ({ id: 'brain:' + b.id, title: `사업 기억 · ${KIND[b.kind] ?? b.kind}`, text: b.text, url: `${appUrl}/memory` }));
    for (const s of skills) {
      const rules = await store.rules(s.id);
      out.push({ id: 'skill:' + s.id, title: `스킬 · ${s.name}`, url: `${appUrl}/skills?skill=${s.id}`,
        text: `${s.description}\n입력 칸: ${s.fields.map(f => f.label).join(', ')}\n승인된 규칙:\n${rules.map(r => '- ' + r.text).join('\n') || '- 없음'}` });
    }
    out.push(...tasks.map(t => ({ id: 'task:' + t.id, title: `작업 · ${t.title}`, text: `${STATUS[t.status]} · ${t.channel}${t.due ? ' · ' + t.due : ''} · ${t.skill}`, url: `${appUrl}/workplace` })));
    return out;
  };

  server.registerTool('search', {
    title: 'MYAI 검색',
    description: 'MYAI의 사업 기억·스킬(규칙 포함)·이번 주 작업에서 검색한다. 결과의 id로 fetch 하면 본문을 볼 수 있다.',
    inputSchema: { query: z.string().describe('찾을 말. 비우면 전체') },
    annotations: { readOnlyHint: true },
  }, async ({ query }) => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = (await docs()).filter(d => !words.length || words.some(w => (d.title + ' ' + d.text).toLowerCase().includes(w))).slice(0, 20);
    return text(JSON.stringify({ results: hits.map(({ id, title, url }) => ({ id, title, url })) }));
  });

  server.registerTool('fetch', {
    title: 'MYAI 항목 가져오기',
    description: 'search 결과의 id로 항목 전체 내용을 가져온다.',
    inputSchema: { id: z.string() },
    annotations: { readOnlyHint: true },
  }, async ({ id }) => {
    const d = (await docs()).find(x => x.id === id);
    if (!d) return { ...text(JSON.stringify({ error: '찾지 못했어요: ' + id })), isError: true };
    return text(JSON.stringify({ id: d.id, title: d.title, text: d.text, url: d.url, metadata: { source: 'MYAI OS' } }));
  });

  return server;
}
