import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import fs from 'node:fs';
import os from 'node:os';
import { env, STORAGE_STATE } from './src/utils/env';

const isCI = !!process.env.CI;
const targetEnv = env.testEnv ?? (isCI ? undefined : 'dev');
if (targetEnv) {
  const envFile = `.env.${targetEnv}`;
  if (!fs.existsSync(envFile)) {
    throw new Error(
      `Environment "${targetEnv}" selected but ${envFile} does not exist. Create it first.`,
    );
  }
  dotenv.config({ path: envFile, quiet: true });
}
// Allure keeps its default step detail, so every Playwright step (including Fill "<value>") is
// shown and typed credentials are readable in the raw results. CI removes traces and videos and
// replaces the account email and password with *** before the report is built (merge-reports job).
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
    {
      name: 'chrome',
      testIgnore: [/.*\.setup\.ts/, /.*\/authenticated\/.*/, /.*\/visual\/.*/, /.*\/api\/.*/],
      use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    },
    {
      name: 'chrome-authenticated',
      testMatch: /.*\/authenticated\/.*\.spec\.ts/,
      testIgnore: /.*\/visual\/.*/,
      dependencies: ['setup'],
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
      dependencies: ['setup'],
      use: { ...devices['Desktop Firefox'], storageState: STORAGE_STATE },
    },
  ],
});
