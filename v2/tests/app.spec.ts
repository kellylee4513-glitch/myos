import { test, expect } from '@playwright/test';
import { parseMemoryImport } from '../lib/memory-import';

const PAGES = ['/', '/memory', '/approval', '/workplace', '/skills', '/growth', '/explore', '/pricing', '/settings', '/login'];

test('모든 화면이 오류 없이 열리고 가로 스크롤이 없다', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  for (const url of PAGES) {
    const res = await page.goto(url);
    expect(res?.status(), url).toBe(200);
    await expect(page.locator('h1').first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), url).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
  }
  expect(errors).toEqual([]);
});

test('스킬 실행 → 게시 기록 → 규칙 승인', async ({ page }) => {
  await page.goto('/skills');
  await page.getByRole('button', { name: /실행하기/ }).click();
  await expect(page.getByText('이번 결과')).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: '그대로 게시' }).click();
  await expect(page.getByText('게시 기록에 남았어요')).toBeVisible();
  const before = await page.locator('.k-rules li:not(.wait)').count();
  await page.getByRole('button', { name: /승인하고 적용/ }).first().click();
  await expect(page.locator('.k-rules li:not(.wait)')).toHaveCount(before + 1);
});

test('Workplace 승인 → 예약됨, 요금제 결제창 열기', async ({ page }) => {
  await page.goto('/workplace');
  const appr = page.locator('.t-col.appr .t-card');
  const n = await appr.count();
  await page.locator('.t-col.appr .myai-button').first().click();
  await expect(appr).toHaveCount(n - 1);
  await page.goto('/pricing');
  await page.getByRole('button', { name: '프로 시작' }).click();
  await expect(page.getByRole('dialog', { name: '결제' })).toBeVisible();
});

test('Claude 커넥터(MCP) 데모 주소가 도구 목록을 돌려준다', async ({ request }) => {
  const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream' };
  const init = await request.post('/api/mcp/demo', { headers, data: { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } } } });
  expect(init.ok()).toBe(true);
  const list = await request.post('/api/mcp/demo', { headers, data: { jsonrpc: '2.0', id: 2, method: 'tools/list' } });
  const names = (await list.json()).result.tools.map((t: { name: string }) => t.name);
  expect(names).toEqual(expect.arrayContaining(['prepare_skill_run', 'save_result', 'propose_rule', 'search', 'fetch', 'save_business_memory']));
  const s = await request.post('/api/mcp/demo', { headers, data: { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'search', arguments: { query: '블로그' } } } });
  const hits = JSON.parse((await s.json()).result.content[0].text).results;
  expect(hits.length).toBeGreaterThan(0);
  const mem = await request.post('/api/mcp/demo', { headers, data: { jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'save_business_memory', arguments: { items: [{ kind: 'customer', text: '시험 2주 전 급한 수험생' }, { kind: 'tone', text: '친근한 존댓말, 짧은 문장' }] } } } });
  const memText = (await mem.json()).result.content[0].text as string;
  expect(memText).toContain('중복 1개 건너뜀');
  expect(memText).toContain('데모 연결');
  const bad = await request.post('/api/mcp/not-a-token', { headers, data: { jsonrpc: '2.0', id: 3, method: 'tools/list' } });
  expect(bad.status()).toBe(401);
});

test('비서 답변 · 빠른 기록 저장 · 새 콘텐츠 추가', async ({ page }, info) => {
  await page.goto('/');
  await page.getByRole('textbox', { name: 'AI 요청' }).fill('이번 주 홍보 계획 세워 줘');
  await page.getByRole('textbox', { name: 'AI 요청' }).press('Enter');
  await expect(page.locator('#chat-message')).toContainText('Workplace 아이디어 칸');
  if (info.project.name === 'mobile') return; // 모바일은 비서 패널이 열리고 닫히는 흐름이 달라 PC에서만 확인
  await page.getByRole('textbox', { name: '빠른 기록' }).fill('고객 문의: 기출 해설 PDF 언제 나와요?');
  await page.getByRole('button', { name: '저장' }).click();
  await expect(page.locator('#record-status')).toContainText('사업 기억(고객)');
  await page.goto('/workplace');
  await expect(page.locator('.t-col.idea .t-card')).toHaveCount(5);
  await page.getByRole('button', { name: '＋ 새 콘텐츠' }).click();
  await page.getByRole('textbox', { name: '새 콘텐츠 제목' }).fill('시험 D-14 공부법 릴스');
  await page.getByRole('button', { name: '아이디어로 추가' }).click();
  await expect(page.locator('.t-col.idea .t-card')).toHaveCount(6);
});

test('내 AI로 쓰기: 지시문 복사 → 새 탭 → 결과 붙여 넣어 저장', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await page.goto('/skills');
  const popup = context.waitForEvent('page');
  await page.getByRole('button', { name: /Claude에서 쓰기/ }).click();
  await (await popup).close();
  await page.getByRole('textbox', { name: '내 AI 결과 붙여 넣기' }).fill('제목 후보\n1. 투운사 출제 비중\n본문\n시험 2주 전, 어디부터 볼까요?');
  await page.getByRole('button', { name: '결과 저장' }).click();
  await expect(page.getByText('이번 결과')).toBeVisible();
  await expect(page.getByText('시험 2주 전, 어디부터 볼까요?')).toBeVisible();
});

test('Workplace 3D 사무실: 대표실 두 번 → 승인함, 팀 삭제·추가 · 최대 8개', async ({ page }) => {
  await page.goto('/workplace');
  const rooms = page.locator('#rooms');
  await expect(rooms).toHaveClass(/office/);
  await expect(rooms.locator('.room.ceo')).toContainText('2건 대기');
  await expect(rooms.locator('.room.vacant')).toHaveCount(3);
  page.on('dialog', d => d.accept());
  await rooms.locator('.room', { hasText: '고객팀' }).click();
  await page.getByRole('button', { name: '팀 삭제' }).click();
  await expect(rooms.locator('.room.vacant')).toHaveCount(4);
  for (let i = 0; i < 4; i++) {
    await page.locator('#add').click();
    await page.getByRole('textbox', { name: '팀 이름' }).fill('새팀' + i);
    await page.getByRole('dialog', { name: '팀 방 설정' }).getByRole('button', { name: '저장' }).click();
  }
  await expect(page.locator('#add')).toBeDisabled();
  await expect(page.locator('#add')).toHaveText('팀 방 8/8 · 최대');
  await page.reload();
  await expect(rooms.locator('.room.vacant')).toHaveCount(0);
  await page.getByRole('button', { name: '조직도' }).click();
  await expect(rooms).toHaveClass(/org/);
  const ceo = rooms.locator('.room.ceo');
  await ceo.click(); await ceo.click();
  await expect(page).toHaveURL(/\/approval/);
});

test('사업 기억 가져오기: AI 답 붙여 넣기 → 항목 나누기 → 저장 → 완성도 변화', async ({ page }) => {
  await page.goto('/memory');
  const ring = page.locator('.x-ring');
  await expect(ring).toHaveText('63%');
  await expect(page.getByRole('heading', { name: 'Claude·ChatGPT에서 가져오기' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Claude에서 가져오기/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /ChatGPT에서 가져오기/ })).toBeVisible();
  const box = page.getByRole('textbox', { name: 'AI 답 붙여 넣기' });
  await box.fill('안녕하세요, 정리해 드릴게요.');
  await page.getByRole('button', { name: '항목 나누기' }).click();
  await expect(page.getByText(/나눌 항목을 찾지 못했어요/)).toBeVisible();
  await box.fill([
    '[브랜드] 과장 없이, 책 내용 그대로 핵심만 정리한다',
    '- **고객**: 시험 2주 전 급하게 정리가 필요한 수험생',
    'Audience: 은행·증권사 신입 직원',
    '[피하는 표현] 오늘만 특가',
    '[상품] 모름',
    '[상품] 기출 해설 PDF · 9,900원',
  ].join('\n'));
  await page.getByRole('button', { name: '항목 나누기' }).click();
  await expect(page.getByText('이미 있어요')).toHaveCount(1);
  await expect(page.getByRole('textbox', { name: '말투 내용' })).toHaveValue('피하는 표현: 오늘만 특가');
  await page.getByRole('button', { name: '체크한 4개 저장' }).click();
  await expect(page.getByText('4개 저장했어요 · 완성도 63% → 93%')).toBeVisible();
  await expect(ring).toHaveText('93%');
  await expect(page.locator('.x-mem p', { hasText: '은행·증권사 신입 직원' })).toBeVisible();
  await expect(page.locator('.x-mem', { hasText: '기출 해설 PDF · 9,900원' }).getByText(/ChatGPT에서 가져옴|Claude에서 가져옴/)).toBeVisible();
});

test('설정: Claude 탭에 "Claude에 바로 연결" 버튼, 주소 직접 넣기는 접혀 있다', async ({ page, context }) => {
  await context.route('https://claude.ai/**', r => r.fulfill({ contentType: 'text/html', body: '<title>claude</title>' }));
  await page.goto('/settings');
  const btn = page.getByRole('button', { name: 'Claude에 바로 연결' });
  await expect(btn).toBeVisible();
  const popup = context.waitForEvent('page');
  await btn.click();
  const w = await popup;
  await expect.poll(() => w.url(), { timeout: 10_000 }).toContain('claude.ai/customize/connectors');
  expect(decodeURIComponent(w.url())).toContain('/api/mcp/demo');
  await w.close();
  await expect(page.getByText("Claude가 열렸어요. '추가'만 누르면 끝나요.")).toBeVisible();
  await page.getByText('주소 직접 넣기').click();
  await expect(page.getByRole('button', { name: '새 주소 만들기' })).toBeVisible();
  await page.getByRole('tab', { name: 'ChatGPT' }).click();
  await expect(page.getByRole('button', { name: 'Claude에 바로 연결' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /주소 만들기/ })).toBeVisible();
});

test('사업 기억 가져오기 해석기: 여러 형식 · 피하는 표현 · 모름 · 중복 · 길이', () => {
  const r = parseMemoryImport([
    '다음은 정리예요:', '[브랜드] 요약 PDF 브랜드', '브랜드: 요약  PDF 브랜드', 'Tone: 친근한 존댓말', '- **금지**: 무조건 합격',
    '## 고객', '- 퇴근 후 공부하는 직장인', '1. 시험 2주 전 수험생', '[상품] 모름', 'Product - 이건 무시', '상품: ' + '가'.repeat(200),
  ].join('\n'), [{ text: '친근한  존댓말' }]);
  expect(r.map(i => [i.kind, i.text.slice(0, 20), i.dup])).toEqual([
    ['brand', '요약 PDF 브랜드', false], ['tone', '친근한 존댓말', true], ['tone', '피하는 표현: 무조건 합격', false],
    ['customer', '퇴근 후 공부하는 직장인', false], ['customer', '시험 2주 전 수험생', false], ['product', '가'.repeat(20), false],
  ]);
  expect(r[5].text.length).toBeLessThanOrEqual(120);
  expect(parseMemoryImport('안녕하세요')).toEqual([]);
});
