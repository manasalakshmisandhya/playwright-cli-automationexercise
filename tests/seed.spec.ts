import { test, expect } from '../src/fixtures';

// Seed for the planner/generator/healer prompts: starts a logged-out browser on /login.
test('seed', async ({ loginPage }) => {
  await loginPage.goto();
  await expect(loginPage.heading).toBeVisible();
});
