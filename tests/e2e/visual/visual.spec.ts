import { test, expect } from '../../../src/fixtures';
import { screenshotOptions } from './visual.data';

// Visual comparisons of static, public pages. They run logged out: no account, no dynamic name in the header.
test.describe('Visual comparison', () => {
  test.describe('1. Login page', () => {
    test(
      '1.1 login page looks as expected',
      { tag: '@regression' },
      async ({ page, loginPage }) => {
        await loginPage.goto();
        await expect(loginPage.heading).toBeVisible(); // the page has rendered

        await expect(page).toHaveScreenshot('login-page.png', {
          ...screenshotOptions,
          fullPage: true,
        });
      },
    );

    test(
      '1.2 logged-out header menu looks as expected',
      { tag: '@regression' },
      async ({ loginPage }) => {
        await loginPage.goto();
        await expect(loginPage.header.logoLink).toBeVisible();

        await expect(loginPage.header.root).toHaveScreenshot('header-logged-out.png', {
          ...screenshotOptions,
        });
      },
    );
  });

  test.describe('2. Empty cart', () => {
    test(
      '2.1 empty guest cart page looks as expected',
      { tag: '@regression' },
      async ({ page, cartPage }) => {
        await cartPage.goto();
        await expect(cartPage.emptyMessage).toBeVisible();

        await expect(page).toHaveScreenshot('cart-empty.png', {
          ...screenshotOptions,
          fullPage: true,
        });
      },
    );
  });
});
