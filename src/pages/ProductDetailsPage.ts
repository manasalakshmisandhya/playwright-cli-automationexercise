import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** A single product's page (URL: /product_details/<id>). */
export class ProductDetailsPage extends BasePage {
  // The id depends on the product, so this page is reached through a View Product link.
  protected readonly path = '/product_details/';

  /** The whole details block (name, price, category, availability, condition, brand). */
  readonly details: Locator;
  readonly name: Locator;
  readonly price: Locator;
  readonly category: Locator;
  readonly availability: Locator;
  readonly condition: Locator;
  readonly brand: Locator;

  constructor(page: Page) {
    super(page);
    // CSS on purpose: the details block is a plain div with no role, so it is the only way to scope them.
    const info = page.locator('.product-information');
    this.details = info;
    this.name = info.getByRole('heading', { level: 2 });
    this.price = info.getByText(/^Rs\. \d+/);
    this.category = info.getByRole('paragraph').filter({ hasText: /^Category:/ });
    this.availability = info.getByRole('paragraph').filter({ hasText: /^Availability:/ });
    this.condition = info.getByRole('paragraph').filter({ hasText: /^Condition:/ });
    this.brand = info.getByRole('paragraph').filter({ hasText: /^Brand:/ });
  }
}
