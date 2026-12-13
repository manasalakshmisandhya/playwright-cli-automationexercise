import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** The product list shown after choosing a sub-category (URL: /category_products/<id>). */
export class CategoryProductsPage extends BasePage {
  // The id depends on the sub-category, so this page is reached by clicking it in the sidebar.
  protected readonly path = '/category_products/';

  /** The heading reads "<Group> - <Sub-category> Products", e.g. "Women - Dress Products". */
  readonly heading: (group: string, subCategory: string) => Locator;
  /** One entry per product in the list, holding the product name. */
  readonly productNames: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = (group, subCategory) =>
      page.getByRole('heading', { name: `${group} - ${subCategory} Products` });
    // CSS on purpose: product cards have no role, label or test id to target.
    this.productNames = page.locator('.productinfo p');
  }
}
