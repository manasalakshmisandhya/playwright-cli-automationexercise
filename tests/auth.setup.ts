import { test as setup, expect } from '../src/fixtures';
import { env, STORAGE_STATE } from '../src/utils/env';

/** Logs in once and saves the session for the "chromium-authenticated" project. */
setup('authenticate', async ({ page, loginPage, homePage }) => {
  await loginPage.goto();
  await loginPage.loginAsTestUser();
  await expect(homePage.header.loggedInAs).toContainText(env.name);
  await page.context().storageState({ path: STORAGE_STATE });
});
