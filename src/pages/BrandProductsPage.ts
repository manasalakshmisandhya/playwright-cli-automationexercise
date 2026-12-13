import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** The product list shown after choosing a brand (URL: /brand_products/<brand>). */
export class BrandProductsPage extends BasePage {
  // The brand is part of the URL, so this page is reached by clicking a brand in the sidebar.
  protected readonly path = '/brand_products/';

  /** The heading reads "Brand - <Brand> Products", e.g. "Brand - Polo Products". */
  readonly heading: (brand: string) => Locator;
  /** One entry per product in the list, holding the product name. */
  readonly productNames: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = (brand) => page.getByRole('heading', { name: `Brand - ${brand} Products` });
    // CSS on purpose: product cards have no role, label or test id to target.
    this.productNames = page.locator('.productinfo p');
  }
}
