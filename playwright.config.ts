import { defineConfig } from '@playwright/test'

// Runs against the production build (`vite preview`) so the service worker and the
// /PocketRecord/ base path behave as on GitHub Pages. Chromium only (no WebKit here).
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4173',
    browserName: 'chromium',
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
    acceptDownloads: true,
    trace: 'off',
    actionTimeout: 10_000,
  },
  webServer: {
    command: 'npm run preview',
    url: 'http://localhost:4173/PocketRecord/',
    reuseExistingServer: true,
    timeout: 60_000,
  },
})
