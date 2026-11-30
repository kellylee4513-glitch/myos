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
  const mem = await request.post('/api/mcp/demo', { headers, data: { jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'save_business_memory', arguments: { items: [{ kind: 'audience', text: '시험 2주 전 급한 수험생' }, { kind: 'tone', text: '친근한 존댓말, 짧은 문장' }, { kind: 'weather', text: '맑음' }] } } } });
  const memText = (await mem.json()).result.content[0].text as string;
  expect(memText).toContain('중복 1개 건너뜀');
  expect(memText).toContain('데모 연결');
  expect(memText).toContain('저장할 항목 1개');
  expect(memText).toContain('종류를 알 수 없는 1개');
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

test('사업 기억 가져오기: AI 답 붙여 넣기 → 항목 나누기 → 저장 → 완성도 변화 → 되돌리기', async ({ page }) => {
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
  // 취소하면 붙여 넣은 글도 지운다
  await box.fill('[고객] 취소할 항목입니다');
  await page.getByRole('button', { name: '항목 나누기' }).click();
  await page.getByRole('button', { name: '취소' }).click();
  await expect(box).toHaveValue('');
  await box.fill([
    '[브랜드] 과장 없이, 책 내용 그대로 핵심만 정리한다',
    '- **고객**: 시험 2주 전 급하게 정리가 필요한 수험생',
    'Audience: 은행·증권사 신입 직원',
    '[피하는 표현] 오늘만 특가',
    '[상품] 모름',
    '[상품] 실전 모의고사 PDF · 월 9,900원',
    '[말투] 이모지는 쓰지 않아요',
  ].join('\n'));
  await page.getByRole('button', { name: '항목 나누기' }).click();
  await expect(page.getByText('이미 있어요')).toHaveCount(1);
  await expect(page.getByRole('textbox', { name: '말투 내용' }).first()).toHaveValue('피하는 표현: 오늘만 특가');
  // 종류 바꾸기: 말투로 잘못 온 항목을 빼려고 체크 해제, 전체 해제·선택
  await page.getByRole('button', { name: '전체 선택' }).click();
  await expect(page.getByRole('button', { name: '체크한 6개 저장' })).toBeVisible();
  await page.getByRole('button', { name: '전체 해제' }).click();
  await expect(page.getByRole('button', { name: '체크한 0개 저장' })).toBeDisabled();
  for (const t of ['시험 2주 전 급하게 정리가 필요한 수험생', '은행·증권사 신입 직원', '피하는 표현: 오늘만 특가', '이모지는 쓰지 않아요'])
    await page.getByRole('checkbox', { name: `${t} 저장` }).check();
  // "이모지는 쓰지 않아요"를 상품으로 옮겼다가 다시 말투로
  const row = page.locator('.mi-row', { has: page.getByRole('checkbox', { name: '이모지는 쓰지 않아요 저장' }) });
  await row.getByRole('combobox', { name: '종류 바꾸기' }).selectOption('product');
  await expect(page.locator('fieldset', { has: page.locator('legend', { hasText: /^상품$/ }) }).getByRole('textbox')).toHaveCount(2);
  await page.locator('.mi-row', { has: page.getByRole('checkbox', { name: '이모지는 쓰지 않아요 저장' }) }).getByRole('combobox', { name: '종류 바꾸기' }).selectOption('tone');
  await page.getByRole('button', { name: '체크한 4개 저장' }).click();
  await expect(page.getByText('4개 저장했어요 · 완성도 63% → 93%')).toBeVisible();
  await expect(ring).toHaveText('93%');
  const fresh = page.locator('.x-mem.mi-new', { hasText: '은행·증권사 신입 직원' });
  await expect(fresh).toBeVisible();
  await expect(fresh.getByText('고객 · AI에서 가져옴')).toBeVisible();
  await page.getByRole('button', { name: '방금 가져온 4개 되돌리기' }).click();
  await expect(page.getByText('방금 가져온 4개를 지웠어요.')).toBeVisible();
  await expect(ring).toHaveText('63%');
  await expect(page.locator('.x-mem p', { hasText: '은행·증권사 신입 직원' })).toHaveCount(0);
});

test('설정: Claude 탭 "Claude에 바로 연결" · 내 컴퓨터 주소면 열지 않음 · 주소 직접 넣기', async ({ page, context }) => {
  await context.route('https://claude.ai/**', r => r.fulfill({ contentType: 'text/html', body: '<title>claude</title>' }));
  // 배포된 사이트처럼 공개 주소를 받는 경우
  await page.route('**/api/mcp-token', r => r.request().method() === 'POST'
    ? r.fulfill({ json: { demo: true, url: 'https://myai.example.com/api/mcp/demo', message: '데모 주소예요.' } }) : r.continue());
  await page.goto('/settings');
  const btn = page.getByRole('button', { name: 'Claude에 바로 연결' });
  await expect(btn).toBeVisible();
  const popup = context.waitForEvent('page');
  await btn.click();
  const w = await popup;
  await expect.poll(() => w.url(), { timeout: 10_000 }).toContain('claude.ai/customize/connectors');
  expect(decodeURIComponent(w.url())).toContain('connectorUrl=https://myai.example.com/api/mcp/demo');
  await w.close();
  await expect(page.getByText("Claude가 열렸어요. '추가'만 누르면 끝나요.")).toBeVisible();
  // 이 테스트 서버는 내 컴퓨터 주소(127.0.0.1)를 준다 → Claude를 열지 않고 안내
  await page.unroute('**/api/mcp-token');
  await btn.click();
  await expect(page.getByText('지금 주소는 내 컴퓨터용이라 Claude에서 연결이 안 돼요. 배포된 사이트에서 다시 눌러 주세요.')).toBeVisible();
  await page.getByText('주소 직접 넣기').click();
  await expect(page.getByRole('button', { name: /주소 다시 만들기/ })).toBeVisible();
  await page.getByRole('tab', { name: 'ChatGPT' }).click();
  await expect(page.getByRole('button', { name: 'Claude에 바로 연결' })).toHaveCount(0);
  await expect(page.getByText('이 주소는 내 컴퓨터에서만 열려요. 배포된 사이트에서 만들면 AI 앱이 접속할 수 있어요.')).toBeVisible();
  await page.getByRole('tab', { name: '기타 앱' }).click();
  await expect(page.getByText("앱의 '커넥터/MCP 서버 추가' 메뉴에 주소를 붙여 넣으세요")).toBeVisible();
});

test('390px 화면에서 사업 기억·설정이 가로로 넘치지 않는다', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const url of ['/memory', '/settings']) {
    await page.goto(url);
    await expect(page.locator('h1').first()).toBeVisible();
    await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => document.documentElement.scrollWidth), url).toBeLessThanOrEqual(390);
  }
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

test('해석기: 제목 "주요 고객"·모르는 제목 초기화·모름 표현·브랜드 이름·상품 나누기·비슷한 기억·종류별 4개 체크', () => {
  const r = parseMemoryImport([
    '## 말투', '- 친근한 존댓말',
    '## 주요 고객', '- 30대 직장인 수험생', '- 가격: 민감한 편',
    '### 연락처', '- 010-1234-5678',
    '**상품/서비스**', '- 투운사 3과목 요약 PDF (19,900원, 미리보기 5p), 기출 해설 PDF 9,900원', '- 실전 모의고사 PDF · 월 9,900원', '- 강의 / 스터디 모임',
    '[브랜드] 이름: 더오를패스', '- 핵심 가치: 과장 없이 핵심만',
    '[고객] 정보가 없어요', '[상품] 확인이 필요해요', '[브랜드] 기억나는 정보가 없습니다', '[말투] not sure', '타깃 고객: 알려진 바가 없어요',
    '[말투] 친근한 존댓말과 짧은 문장',
    '[말투] 이모지 1개', '[말투] 이모지 2개', '[말투] 이모지 3개', '[말투] 이모지 4개', '[말투] 이모지 5개',
  ].join('\n'), [{ text: '30대 직장인 수험생 (퇴근 후 공부)' }]);
  const view = r.map(i => `${i.kind}|${i.text}|${i.dup ? 'D' : ''}${i.similar ? 'S' : ''}${i.checked ? 'V' : ''}`);
  expect(view).toEqual([
    'tone|친근한 존댓말|S',
    'customer|30대 직장인 수험생|S',
    'customer|가격: 민감한 편|V',
    'product|투운사 3과목 요약 PDF (19,900원, 미리보기 5p)|V',
    'product|기출 해설 PDF 9,900원|V',
    'product|실전 모의고사 PDF · 월 9,900원|V',
    'product|강의 / 스터디 모임|V',
    'brand|더오를패스|V',
    'brand|핵심 가치: 과장 없이 핵심만|V',
    'tone|친근한 존댓말과 짧은 문장|V',
    'tone|이모지 1개|V', 'tone|이모지 2개|V', 'tone|이모지 3개|V', 'tone|이모지 4개|', 'tone|이모지 5개|',
  ]);
});
