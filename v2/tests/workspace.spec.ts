import { test, expect } from '@playwright/test';

test('home, sample assistant, actions, and navigation', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Good morning/ })).toBeVisible();
  await expect(page.getByText('샘플 데이터', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => innerWidth));
  expect(await page.evaluate(async () => {
    const images = await Promise.all(['silk', 'crystal', 'orb', 'star'].map(async name => {
      const img = new Image();
      img.src = '/assets/' + name + '.webp';
      await img.decode();
      return img.naturalWidth;
    }));
    return images.every(width => width > 0);
  })).toBe(true);
  if (process.env.MYAI_SCREENSHOTS) await page.screenshot({ path: process.env.MYAI_SCREENSHOTS+'/'+info.project.name+'-home.png', fullPage: true });
  await page.getByRole('button', {name: '구매자 후기 요청 DM 보내기'}).click();
  await expect(page.getByRole('button', {name: '구매자 후기 요청 DM 보내기'})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('textbox',{ name:'MYAI에 요청' }).fill('오늘 일정 알려줘');
  await page.getByRole('textbox',{ name:'MYAI에 요청' }).press('Enter');
  await expect(page.getByText(/오전 10시 원고 검토/)).toBeVisible();
  if(info.project.name==='mobile') await page.getByRole('button',{name:'AI 비서 닫기'}).last().click();
  await page.getByRole('link',{name:'전체 보기'}).click();
  await expect(page.getByRole('heading',{name:'인스타그램 콘텐츠 제작'})).toBeVisible();
  expect(errors).toEqual([]);
});

test('edit a node, connect ports, apply a rule and save across reload', async ({ page }, info) => {
  await page.goto('/skills');
  await expect(page.getByText('노드 6개 · 연결 6개')).toBeVisible();
  await expect(page.locator('[data-id="input"] .graph-node')).toBeVisible();
  await expect(page.locator('.react-flow__edge-path')).toHaveCount(6);
  if (process.env.MYAI_SCREENSHOTS) await page.screenshot({ path: process.env.MYAI_SCREENSHOTS+'/'+info.project.name+'-skills.png', fullPage: true });
  await page.getByRole('button',{name:'노드 추가'}).click();
  await expect(page.getByText('노드 7개 · 연결 6개')).toBeVisible();
  await page.getByRole('textbox',{name:'이름',exact:true}).fill('검토 단계');
  await page.getByRole('button',{name:'적용',exact:true}).click();
  await expect(page.locator('.graph-node strong').filter({hasText:'검토 단계'})).toBeVisible();
  const source = page.locator('[data-id="input"] .react-flow__handle.source');
  const target = page.locator('[data-id="rules"] .react-flow__handle.target');
  if (info.project.name === 'mobile') {
    await source.tap();
    await target.tap();
  } else {
    const node = page.locator('.react-flow__node[data-id="input"]');
    const before = await node.getAttribute('style');
    const box = await node.boundingBox();
    if (!box) throw new Error('The start node is outside the canvas');
    await page.mouse.move(box.x + box.width / 2, box.y + 14);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 30, box.y + 40, { steps: 5 });
    await page.mouse.up();
    await expect(node).not.toHaveAttribute('style', before ?? '');
    await source.click();
    await target.click();
  }
  await expect(page.getByText('노드 7개 · 연결 7개')).toBeVisible();
  await page.getByRole('button',{name:/질문으로 시작하기/}).click();
  await page.getByRole('button',{name:'테스트 실행'}).click();
  await expect(page.getByText(/오늘 어떤 공부 습관을 바꿔볼까요/)).toBeVisible();
  await page.getByRole('button',{name:'스킬 저장'}).click();
  await expect(page.getByRole('status')).toContainText('이 브라우저에 스킬을 저장했어요.');
  await page.reload();
  await expect(page.getByText('노드 7개 · 연결 7개')).toBeVisible();
  await expect(page.locator('.graph-node strong').filter({hasText:'검토 단계'})).toBeVisible();
});
