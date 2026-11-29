import { test, expect } from '@playwright/test';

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
