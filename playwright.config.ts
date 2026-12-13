import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import fs from 'node:fs';
import os from 'node:os';
import { env, STORAGE_STATE } from './src/utils/env';

// TEST_ENV=qa loads .env.qa first, then .env for anything it does not set. Values already in
// the shell or CI are never overridden. A missing file throws, so a typo cannot silently run
// against the wrong account.
const envFile = env.testEnv ? `.env.${env.testEnv}` : undefined;
if (envFile && !fs.existsSync(envFile)) {
  throw new Error(`TEST_ENV=${env.testEnv} but ${envFile} does not exist. Create it first.`);
}
dotenv.config({ path: envFile ? [envFile, '.env'] : ['.env'], quiet: true });

const isCI = !!process.env.CI;

// Allure keeps its default step detail, so every Playwright step (including Fill "<value>")
// is shown and typed credentials are readable: keep the report private.
// `environmentInfo` fills the "Environment" widget on the report overview page.
const allureReporter = [
  'allure-playwright',
  {
    environmentInfo: {
      BASE_URL: env.baseURL,
      OS: `${os.type()} ${os.release()}`,
      NODE_VERSION: process.version,
      RUN_MODE: isCI ? 'CI' : 'local',
    },
  },
] as const;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 1,
  workers: isCI ? 2 : undefined,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  // CI writes blob reports (merged into one HTML report after sharding); locally use HTML.
  // reporter: isCI ? [['blob'], ['github']] : [['list'], ['html', { open: 'never' }]],
  reporter: isCI
    ? [['blob'], ['github'], allureReporter]
    : [['list'], ['html', { open: 'never' }], allureReporter],
  use: {
    baseURL: env.baseURL,
    headless: !env.headed,
    testIdAttribute: 'data-qa',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    {
      // API tests call the site's REST API with the `request` fixture. No browser is involved,
      // so they run once here and are ignored by the browser projects below.
      name: 'api',
      testMatch: /.*\/api\/.*\.spec\.ts/,
    },
    {
      // Logged-out tests (login, signup, public pages).
      name: 'chromium',
      testIgnore: [/.*\.setup\.ts/, /.*\/authenticated\/.*/, /.*\/api\/.*/],
      use: { ...devices['Desktop Chrome'] },
    },
    {
      // Tests under tests/**/authenticated/ start already logged in.
      name: 'chromium-authenticated',
      testMatch: /.*\/authenticated\/.*\.spec\.ts/,
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'], storageState: STORAGE_STATE },
    },
    // Extra browsers. Visual tests stay on Chromium only: baselines are per browser and OS.
    {
      // Installed Google Chrome (channel), not the bundled Chromium.
      name: 'chrome',
      testIgnore: [/.*\.setup\.ts/, /.*\/authenticated\/.*/, /.*\/visual\/.*/, /.*\/api\/.*/],
      use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    },
    {
      // Depends on the previous browser's logged-in project so the shared account and its
      // server-side cart are never used by two browsers at the same time.
      name: 'chrome-authenticated',
      testMatch: /.*\/authenticated\/.*\.spec\.ts/,
      testIgnore: /.*\/visual\/.*/,
      dependencies: ['setup', 'chromium-authenticated'],
      use: { ...devices['Desktop Chrome'], channel: 'chrome', storageState: STORAGE_STATE },
    },
    {
      name: 'firefox',
      testIgnore: [/.*\.setup\.ts/, /.*\/authenticated\/.*/, /.*\/visual\/.*/, /.*\/api\/.*/],
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'firefox-authenticated',
      testMatch: /.*\/authenticated\/.*\.spec\.ts/,
      testIgnore: /.*\/visual\/.*/,
      dependencies: ['setup', 'chrome-authenticated'],
      use: { ...devices['Desktop Firefox'], storageState: STORAGE_STATE },
    },
  ],
});
