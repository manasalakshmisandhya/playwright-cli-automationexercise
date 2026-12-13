import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class CheckoutPage extends BasePage {
  protected readonly path = '/checkout';

  readonly addressDetailsHeading: Locator;
  readonly reviewOrderHeading: Locator;

  constructor(page: Page) {
    super(page);
    this.addressDetailsHeading = page.getByRole('heading', { name: 'Address Details' });
    this.reviewOrderHeading = page.getByRole('heading', { name: 'Review Your Order' });
  }

  /** The product name in the order review. */
  orderItem(name: string): Locator {
    return this.page.getByRole('heading', { name });
  }
}
