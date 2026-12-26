import { defineConfig, devices } from '@playwright/test';

// Two shops are tested: the full one (API and storefront from one server, embedded Postgres), and the
// browse-only copy that GitHub Pages serves under /<repo>. Build both first: npm run build:e2e
const FULL = 'http://localhost:4100', PAGES = 'http://localhost:4200/nova-device-intelligence/';
export default defineConfig({
  testDir: 'e2e', fullyParallel: true, retries: process.env.CI ? 1 : 0, workers: process.env.CI ? 2 : 4, timeout: 40_000, reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'line',
  // CI uses Playwright's own browser. Locally, PW_CHANNEL=chrome uses the installed one.
  use: { trace: 'retain-on-failure', channel: process.env.PW_CHANNEL || undefined, launchOptions: { args: ['--enable-unsafe-swiftshader'] } },
  projects: [
    { name: 'full', testMatch: /shop|account/, use: { ...devices['Desktop Chrome'], baseURL: FULL } },
    { name: 'full-phone', testMatch: /shop/, use: { ...devices['Pixel 7'], baseURL: FULL } },
    { name: 'pages', testMatch: /pages/, use: { ...devices['Desktop Chrome'], baseURL: PAGES } },
    { name: 'quality', testMatch: /quality/, use: { ...devices['Desktop Chrome'], baseURL: FULL } },
  ],
  webServer: [
    { command: 'node apps/api/src/server.ts', url: `${FULL}/api/health`, reuseExistingServer: !process.env.CI, env: { PORT: '4100', SITE_URL: FULL, DATABASE_URL: process.env.TEST_DATABASE_URL ?? 'memory', WEB_DIR: 'apps/web/dist-full', SEED_STOCK: '40', PAY_ON_DELIVERY: 'true', TRUST_PROXY: 'true' } },
    { command: 'node e2e/static-server.mjs apps/web/dist-pages /nova-device-intelligence 4200', url: PAGES, reuseExistingServer: !process.env.CI },
  ],
});
