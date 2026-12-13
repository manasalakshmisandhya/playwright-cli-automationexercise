import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** The results page shown after searching on /products (URL: /products?search=<term>). */
export class SearchedProductsPage extends BasePage {
  // Reached by searching from ProductsPage, so goto() opens the unfiltered product list.
  protected readonly path = '/products';

  readonly searchedProductsHeader: Locator;
  /** One entry per product in the results, holding the product name. */
  readonly productNames: Locator;

  constructor(page: Page) {
    super(page);
    this.searchedProductsHeader = page.getByRole('heading', { name: 'Searched Products' });
    // CSS on purpose: product cards have no role, label or test id to target.
    this.productNames = page.locator('.productinfo p');
  }
}
