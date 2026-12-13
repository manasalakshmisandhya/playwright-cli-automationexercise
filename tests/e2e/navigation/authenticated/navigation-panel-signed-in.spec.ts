import { test, expect } from '../../../../src/fixtures';
import { env } from '../../../../src/utils/env';

// Link names start with an icon glyph, so match the end of each name.
const LOGGED_IN_MENU = [
  /Home$/,
  /Products$/,
  /Cart$/,
  /Logout$/,
  /Delete Account$/,
  /Test Cases$/,
  /API Testing$/,
  /Video Tutorials$/,
  /Contact us$/,
];

// Logged-in navigation checks. They only read the header and follow links, so they never change
// the shared account and can run in parallel. The logged-out menu is in ../navigation-panel.spec.ts.
test.describe('Navigation panel (signed in)', () => {
  test.describe('menu options are present', () => {
    test(
      '1.2 menu options are visible when logged in',
      { tag: '@regression' },
      async ({ homePage }) => {
        await homePage.goto();

        await expect(homePage.header.loggedInAs).toContainText(env.name);
        // Visibility only: never click Delete Account (it destroys the shared test account).
        await expect.soft(homePage.header.menuLinks).toHaveText(LOGGED_IN_MENU);
        await expect.soft(homePage.header.signupLoginLink).toHaveCount(0);
      },
    );
  });

  test.describe('logo and header consistency', () => {
    test(
      '3.1 logo click returns to the home page',
      { tag: '@regression' },
      async ({ page, productsPage }) => {
        await productsPage.goto();
        await productsPage.header.logoLink.click();

        await expect(page).toHaveURL('/');
      },
    );

    test(
      '3.2 header menu is the same on every page',
      { tag: '@regression' },
      async ({ page, homePage, productsPage, testCasesPage, contactUsPage, apiListPage }) => {
        for (const visited of [homePage, productsPage, testCasesPage, contactUsPage, apiListPage]) {
          await visited.goto();
          await expect.soft(visited.header.menuLinks).toHaveText(LOGGED_IN_MENU);
        }

        // /view_cart has no page object, so reach it through the menu.
        await homePage.header.cartLink.click();
        await expect(page).toHaveURL('/view_cart');
        await expect.soft(homePage.header.menuLinks).toHaveText(LOGGED_IN_MENU);
      },
    );
  });
});
