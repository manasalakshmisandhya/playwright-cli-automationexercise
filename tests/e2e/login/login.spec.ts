import { test, expect } from '../../../src/fixtures';
import { env } from '../../../src/utils/env';
import { REJECTED_CREDENTIALS } from './login.data';

test.describe('Login', () => {
  test.describe('valid login and logout', () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.goto();
    });

    test(
      '1.1 valid login shows logged-in state',
      { tag: ['@smoke', '@regression'] },
      async ({ page, loginPage, homePage }) => {
        await test.step('Confirm the login page is shown', async () => {
          await expect(loginPage.heading).toBeVisible();
          await expect(loginPage.header.signupLoginLink).toBeVisible();
        });

        await test.step('Type the email address', async () => {
          await loginPage.emailInput.fill(env.email);
          await expect(loginPage.emailInput).toHaveValue(env.email);
        });

        await test.step('Type the password', async () => {
          await loginPage.passwordInput.fill(env.password);
          await expect(loginPage.passwordInput).toHaveAttribute('type', 'password');
        });

        await test.step('Click Login and verify the logged-in state', async () => {
          await loginPage.loginButton.click();
          await expect(page).toHaveURL('/');
          await expect(homePage.header.loggedInAs).toContainText(env.name);
          await expect(homePage.header.logoutLink).toBeVisible();
          // Visibility only: never click Delete Account (it destroys the shared test account).
          await expect(homePage.header.deleteAccountLink).toBeVisible();
          await expect(homePage.header.signupLoginLink).toHaveCount(0);
        });
      },
    );

    test(
      '1.2 logout navigates to login page',
      { tag: ['@smoke', '@regression'] },
      async ({ page, loginPage, homePage }) => {
        await test.step('Log in', async () => {
          await loginPage.loginAsTestUser();
          await expect(homePage.header.loggedInAs).toContainText(env.name);
        });

        await test.step('Log out and verify the logged-out state', async () => {
          await homePage.header.logout();
          await expect(page).toHaveURL('/login');
          await expect(loginPage.heading).toBeVisible();
          await expect(loginPage.header.signupLoginLink).toBeVisible();
          await expect(loginPage.header.logoutLink).toHaveCount(0);
          await expect(loginPage.header.deleteAccountLink).toHaveCount(0);
          await expect(loginPage.header.loggedInAs).toHaveCount(0);
        });
      },
    );
  });

  test.describe('input validation and failures', () => {
    // validationMessage wording below is Chromium's; this suite only runs on Chromium.
    const REQUIRED_MESSAGE = 'Please fill out this field.';

    test.beforeEach(async ({ loginPage }) => {
      await loginPage.goto();
    });

    test(
      '2.1 empty email is blocked by browser validation',
      { tag: '@regression' },
      async ({ page, loginPage }) => {
        await expect(loginPage.emailInput).toHaveValue('');
        await loginPage.login('', 'not-a-real-password');

        await expect(page).toHaveURL('/login');
        await expect(loginPage.emailInput).toBeFocused();
        await expect(loginPage.emailInput).toHaveJSProperty('validationMessage', REQUIRED_MESSAGE);
        await expect(loginPage.errorMessage).toHaveCount(0);
        await expect(loginPage.header.loggedInAs).toHaveCount(0);
      },
    );

    test(
      '2.2 empty password is blocked by browser validation',
      { tag: '@regression' },
      async ({ page, loginPage }) => {
        await loginPage.login('valid@example.com', '');

        await expect(page).toHaveURL('/login');
        await expect(loginPage.passwordInput).toBeFocused();
        await expect(loginPage.passwordInput).toHaveJSProperty(
          'validationMessage',
          REQUIRED_MESSAGE,
        );
        await expect(loginPage.errorMessage).toHaveCount(0);
        await expect(loginPage.header.loggedInAs).toHaveCount(0);
      },
    );

    test(
      '2.3 both fields empty focuses the email field',
      { tag: '@regression' },
      async ({ page, loginPage }) => {
        await loginPage.loginButton.click();

        await expect(page).toHaveURL('/login');
        await expect(loginPage.emailInput).toBeFocused();
        await expect(loginPage.emailInput).toHaveJSProperty('validationMessage', REQUIRED_MESSAGE);
        await expect(loginPage.errorMessage).toHaveCount(0);
      },
    );

    test(
      '2.4 malformed email is blocked by browser validation',
      { tag: '@regression' },
      async ({ page, loginPage }) => {
        await loginPage.login('foo', 'bar');

        await expect(page).toHaveURL('/login');
        await expect(loginPage.emailInput).toHaveJSProperty(
          'validationMessage',
          "Please include an '@' in the email address. 'foo' is missing an '@'.",
        );
        // The form was not submitted, so the server never answered.
        await expect(loginPage.errorMessage).toHaveCount(0);
        await expect(loginPage.header.loggedInAs).toHaveCount(0);
      },
    );

    test(
      '2.5 unknown email with wrong password shows an error',
      { tag: '@regression' },
      async ({ page, loginPage }) => {
        await loginPage.login('foo@bar.com', 'bar');

        await expect(page).toHaveURL('/login');
        await expect(loginPage.errorMessage).toBeVisible();
        await expect(loginPage.header.loggedInAs).toHaveCount(0);
        await expect(loginPage.header.logoutLink).toHaveCount(0);
      },
    );
  });

  test.describe('edge cases', () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.goto();
    });

    test(
      '3.1 valid email with wrong password shows an error',
      { tag: '@regression' },
      async ({ page, loginPage }) => {
        // One failed attempt only: repeated failures on a real account may trigger rate limiting.
        await loginPage.login(env.email, 'not-the-password');

        await expect(page).toHaveURL('/login');
        await expect(loginPage.errorMessage).toBeVisible();
        await expect(loginPage.header.loggedInAs).toHaveCount(0);
      },
    );

    test(
      '3.2 login with surrounding whitespace in the email succeeds',
      { tag: '@regression' },
      async ({ page, loginPage }) => {
        // The email field is type=email, so Chromium trims the spaces before submitting.
        await loginPage.login(` ${env.email} `, env.password);

        await expect(page).toHaveURL('/');
        await expect(loginPage.header.loggedInAs).toContainText(env.name);
        await expect(loginPage.header.logoutLink).toBeVisible();
        await expect(loginPage.errorMessage).toHaveCount(0);
      },
    );

    test(
      '3.3 login with an upper-case email succeeds',
      {
        tag: '@regression',
        annotation: { type: 'issue', description: 'AE-101: upper-case email is rejected on login' },
      },
      async ({ page, loginPage }) => {
        await loginPage.login(env.email.toUpperCase(), env.password);

        await expect(page).toHaveURL('/');
        await expect(loginPage.header.loggedInAs).toContainText(env.name);
        await expect(loginPage.header.logoutLink).toBeVisible();
        await expect(loginPage.errorMessage).toHaveCount(0);
      },
    );

    test(
      '3.4 session persists after reload and navigation',
      { tag: '@regression' },
      async ({ page, loginPage, homePage }) => {
        await test.step('Log in', async () => {
          await loginPage.loginAsTestUser();
          await expect(homePage.header.loggedInAs).toContainText(env.name);
        });

        await test.step('Reload the page', async () => {
          // The home page takes 7-14 s to fire "load" (heavy images and ads); the assertions below
          // wait for the elements that matter, so only wait for the DOM here.
          await page.reload({ waitUntil: 'domcontentloaded' });
          await expect(page).toHaveURL('/');
          await expect(homePage.header.loggedInAs).toContainText(env.name);
          await expect(homePage.header.logoutLink).toBeVisible();
          await expect(homePage.header.signupLoginLink).toHaveCount(0);
        });

        await test.step('Open the Products page', async () => {
          await homePage.header.openProducts();
          await expect(page).toHaveURL('/products');
          await expect(homePage.header.loggedInAs).toContainText(env.name);
        });
      },
    );

    test(
      '3.5 back after logout does not restore the session',
      { tag: '@regression' },
      async ({ page, loginPage, homePage }) => {
        await test.step('Log in and log out', async () => {
          await loginPage.loginAsTestUser();
          await expect(homePage.header.loggedInAs).toContainText(env.name);
          await homePage.header.logout();
          await expect(page).toHaveURL('/login');
        });

        await test.step('Press Back and verify the logged-out state', async () => {
          await page.goBack();
          await expect(page).toHaveURL('/');
          await expect(homePage.header.loggedInAs).toHaveCount(0);
          await expect(homePage.header.logoutLink).toHaveCount(0);
          await expect(homePage.header.signupLoginLink).toBeVisible();
        });
      },
    );

    test(
      '3.6 visiting /login while logged in redirects away from the login form',
      { tag: '@regression' },
      async ({ page, loginPage, homePage }) => {
        await test.step('Log in', async () => {
          await loginPage.loginAsTestUser();
          await expect(homePage.header.loggedInAs).toContainText(env.name);
        });

        await test.step('Open the login page again', async () => {
          await loginPage.goto();
          await expect(page).toHaveURL('/');
          await expect(loginPage.heading).toHaveCount(0);
          await expect(loginPage.signupHeading).toHaveCount(0);
          await expect(homePage.header.logoutLink).toBeVisible();
          await expect(homePage.header.loggedInAs).toContainText(env.name);
          await expect(homePage.header.signupLoginLink).toHaveCount(0);
        });
      },
    );
  });

  test.describe('rejected credentials (data-driven)', () => {
    test.beforeEach(async ({ loginPage }) => {
      await loginPage.goto();
    });

    // One test per row of REJECTED_CREDENTIALS: the steps are written once, the data varies.
    for (const { label, email, password } of REJECTED_CREDENTIALS) {
      test(
        `4.1 rejected credentials show an error: ${label}`,
        { tag: '@regression' },
        async ({ page, loginPage }) => {
          await loginPage.login(email, password);

          await expect(page).toHaveURL('/login');
          await expect(loginPage.errorMessage).toBeVisible();
          await expect(loginPage.header.loggedInAs).toHaveCount(0);
          await expect(loginPage.header.logoutLink).toHaveCount(0);
        },
      );
    }
  });
});
