import { test, expect } from '../../../src/fixtures';

// Link names start with an icon glyph, so match the end of each name.
const LOGGED_OUT_MENU = [
  /Home$/,
  /Products$/,
  /Cart$/,
  /Signup \/ Login$/,
  /Test Cases$/,
  /API Testing$/,
  /Video Tutorials$/,
  /Contact us$/,
];

// Logged-out menu checks. The logged-in menu, logo and header checks are in
// authenticated/navigation-panel-signed-in.spec.ts.
test.describe('Navigation panel', () => {
  test.describe('menu options are present', () => {
    test(
      '1.1 all menu options are visible when logged out',
      { tag: ['@smoke', '@regression'] },
      async ({ loginPage }) => {
        await loginPage.goto();

        await expect.soft(loginPage.header.menuLinks).toHaveText(LOGGED_OUT_MENU);
        await expect.soft(loginPage.header.logoutLink).toHaveCount(0);
        await expect.soft(loginPage.header.deleteAccountLink).toHaveCount(0);
        await expect.soft(loginPage.header.logoLink).toBeVisible();
      },
    );
  });

  test.describe('menu navigation (logged out)', () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.goto();
    });

    test('2.1 Home opens the home page', { tag: '@regression' }, async ({ page, loginPage }) => {
      await loginPage.header.homeLink.click();

      await expect.soft(page).toHaveURL('/');
      await expect.soft(page).toHaveTitle('Automation Exercise');
    });

    test(
      '2.2 Products opens the all products page',
      { tag: ['@smoke', '@regression'] },
      async ({ page, loginPage, productsPage }) => {
        await loginPage.header.openProducts();

        await expect.soft(page).toHaveURL('/products');
        await expect.soft(page).toHaveTitle('Automation Exercise - All Products');
        await expect.soft(productsPage.heading).toBeVisible();
      },
    );

    test('2.3 Cart opens the cart page', { tag: '@regression' }, async ({ page, loginPage }) => {
      await loginPage.header.cartLink.click();

      await expect.soft(page).toHaveURL('/view_cart');
      await expect.soft(page).toHaveTitle('Automation Exercise - Checkout');
    });

    test(
      '2.4 Signup / Login opens the login page',
      { tag: '@regression' },
      async ({ page, homePage, loginPage }) => {
        await homePage.goto();
        await homePage.header.signupLoginLink.click();

        await expect.soft(page).toHaveURL('/login');
        await expect.soft(page).toHaveTitle('Automation Exercise - Signup / Login');
        await expect.soft(loginPage.heading).toBeVisible();
      },
    );

    test(
      '2.5 Test Cases opens the test cases page',
      { tag: '@regression' },
      async ({ page, loginPage, testCasesPage }) => {
        await loginPage.header.testCasesLink.click();

        await expect.soft(page).toHaveURL('/test_cases');
        await expect
          .soft(page)
          .toHaveTitle('Automation Practice Website for UI Testing - Test Cases');
        await expect.soft(testCasesPage.heading).toBeVisible();
      },
    );

    test(
      '2.6 API Testing opens the API list page',
      { tag: '@regression' },
      async ({ page, loginPage, apiListPage }) => {
        await loginPage.header.apiTestingLink.click();

        await expect.soft(page).toHaveURL('/api_list');
        await expect.soft(page).toHaveTitle('Automation Practice for API Testing');
        await expect.soft(apiListPage.heading).toBeVisible();
      },
    );

    test(
      '2.7 Contact us opens the contact page',
      { tag: '@regression' },
      async ({ page, loginPage, contactUsPage }) => {
        await loginPage.header.contactUsLink.click();

        await expect.soft(page).toHaveURL('/contact_us');
        await expect.soft(page).toHaveTitle('Automation Exercise - Contact Us');
        await expect.soft(contactUsPage.heading).toBeVisible();
      },
    );

    test(
      '2.8 Video Tutorials opens the YouTube channel',
      { tag: '@regression' },
      async ({ page, loginPage }) => {
        await loginPage.header.videoTutorialsLink.click();

        // Third-party site: assert the URL only, not YouTube's page content.
        await expect(page).toHaveURL('https://www.youtube.com/c/AutomationExercise');
      },
    );
  });
});
