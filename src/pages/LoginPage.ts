import { test, type Locator, type Page } from '@playwright/test';
import { env } from '../utils/env';
import { BasePage } from './BasePage';

export class LoginPage extends BasePage {
  protected readonly path = '/login';

  readonly heading: Locator;
  readonly signupHeading: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly errorMessage: Locator;
  /** The email field, only while the browser considers it invalid (same in every browser, unlike the message text). */
  readonly invalidEmailInput: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Login to your account' });
    this.signupHeading = page.getByRole('heading', { name: 'New User Signup!' });
    // The page has two forms with an "Email Address" box, so use the data-qa test ids
    // (testIdAttribute is set to "data-qa" in playwright.config.ts).
    this.emailInput = page.getByTestId('login-email');
    this.passwordInput = page.getByTestId('login-password');
    this.loginButton = page.getByTestId('login-button');
    this.errorMessage = page.getByText('Your email or password is incorrect!');
    // CSS on purpose: ":invalid" is the browser's own validity state and has no role, label or test id.
    this.invalidEmailInput = this.emailInput.and(page.locator(':invalid'));
  }

  async login(email: string, password: string): Promise<void> {
    // Fixed step title: Playwright's own "Fill <value>" steps would otherwise put the
    // email and password in reports. Pair with `detail: false` on the Allure reporter.
    await test.step('Log in with credentials', async () => {
      await this.emailInput.fill(email);
      await this.passwordInput.fill(password);
      await this.loginButton.click();
    });
  }

  /** Log in with the test account from AE_EMAIL / AE_PASSWORD (.env or CI secrets). */
  async loginAsTestUser(): Promise<void> {
    await this.login(env.email, env.password);
  }
}
