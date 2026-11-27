import { defineConfig } from '@playwright/test';
const BASE = process.env.BASE_URL || 'http://127.0.0.1:4173/';
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60000,
  use: { baseURL: BASE, viewport: { width: 1440, height: 900 } },
  webServer: process.env.BASE_URL ? undefined : { command: 'python3 -m http.server 4173 --bind 127.0.0.1', url: BASE, reuseExistingServer: true },
});
