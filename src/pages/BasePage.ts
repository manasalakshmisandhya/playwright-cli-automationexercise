import type { Page } from '@playwright/test';
import { HeaderComponent } from './components/HeaderComponent';

/** Base class for every page object. URLs are relative to baseURL from playwright.config.ts. */
export abstract class BasePage {
  protected abstract readonly path: string;
  readonly header: HeaderComponent;

  constructor(protected readonly page: Page) {
    this.header = new HeaderComponent(page);
  }

  async goto(): Promise<void> {
    // "load" can hang for 30 s+ on this site (third-party ads and images); the tests' assertions
    // wait for the elements they need, so only wait for the DOM here.
    await this.page.goto(this.path, { waitUntil: 'domcontentloaded' });
  }
}
