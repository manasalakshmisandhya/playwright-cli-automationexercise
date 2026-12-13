import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class ApiListPage extends BasePage {
  protected readonly path = '/api_list';

  readonly heading: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'APIs List for practice' });
  }
}
