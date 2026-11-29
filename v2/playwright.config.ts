import { defineConfig, devices } from '@playwright/test';

// 기본은 Playwright Chromium. 다른 브라우저 실행 파일은 PW_CHROMIUM, Edge는 PW_CHANNEL=msedge 로 지정.
const launchOptions = process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {};
const channel = process.env.PW_CHANNEL;

export default defineConfig({
  testDir: './tests',
  use: { baseURL: 'http://127.0.0.1:3071', channel, launchOptions, trace: 'off' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 1000 } } },
    { name: 'mobile', use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium', channel, launchOptions } },
  ],
  webServer: { command: 'npm run start -- -p 3071 -H 127.0.0.1', url: 'http://127.0.0.1:3071', reuseExistingServer: !process.env.CI },
});
