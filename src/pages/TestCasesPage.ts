import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class TestCasesPage extends BasePage {
  protected readonly path = '/test_cases';

  readonly heading: Locator;

  constructor(page: Page) {
    super(page);
    // exact: other headings on the page also contain "Test Cases" (e.g. "Test Case 7: Verify Test Cases Page").
    this.heading = page.getByRole('heading', { name: 'Test Cases', exact: true });
  }
}
