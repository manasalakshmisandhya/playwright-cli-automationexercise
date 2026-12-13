import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class CartPage extends BasePage {
  protected readonly path = '/view_cart';

  /** One entry per product in the cart (the header row has no price, so it is filtered out). */
  readonly itemRows: Locator;
  /** The cells of the cart's items; a cell is matched by its column. */
  readonly item: {
    description: Locator;
    price: Locator;
    quantity: Locator;
    total: Locator;
  };
  /** Shown instead of the table when the cart has no products. */
  readonly emptyMessage: Locator;
  /** The "here" link in the empty-cart message (goes to /products). */
  readonly emptyCartProductsLink: Locator;
  readonly checkoutButton: Locator;
  /** The × icon of every cart row. */
  readonly removeLinks: Locator;
  /** The sign-in prompt shown when a guest clicks Proceed To Checkout. */
  readonly checkoutModal: {
    heading: Locator;
    message: Locator;
    registerLoginLink: Locator;
    continueOnCartButton: Locator;
  };
  /** The footer subscription form. */
  readonly subscription: {
    emailInput: Locator;
    button: Locator;
    successMessage: Locator;
  };

  constructor(page: Page) {
    super(page);
    this.itemRows = page.getByRole('row').filter({ hasText: /Rs\. \d+/ });
    // Columns: 0 image, 1 description (name + category), 2 price, 3 quantity, 4 total, 5 remove.
    const cell = (column: number): Locator => this.itemRows.getByRole('cell').nth(column);
    this.item = {
      description: cell(1),
      price: cell(2),
      quantity: cell(3),
      total: cell(4),
    };
    this.emptyMessage = page.getByText('Cart is empty!');
    this.emptyCartProductsLink = page.getByRole('link', { name: 'here' });
    // Static text on purpose: the button is an <a> without href, so it is not a link role.
    this.checkoutButton = page.getByText('Proceed To Checkout');
    // CSS on purpose: the × icon is an <a> with no href, accessible name or data-qa.
    this.removeLinks = page.locator('.cart_quantity_delete');
    // CSS id on purpose: the modal has no dialog role.
    const modal = page.locator('#checkoutModal');
    this.checkoutModal = {
      heading: modal.getByRole('heading', { name: 'Checkout' }),
      message: modal.getByText('Register / Login account to proceed on checkout.'),
      registerLoginLink: modal.getByRole('link', { name: 'Register / Login' }),
      continueOnCartButton: modal.getByRole('button', { name: 'Continue On Cart' }),
    };
    this.subscription = {
      emailInput: page.getByRole('textbox', { name: 'Your email address' }),
      // CSS id on purpose: the subscribe button is icon-only (no accessible name, no data-qa).
      button: page.locator('#subscribe'),
      successMessage: page.getByText('You have been successfully subscribed!'),
    };
  }

  /** The cart row of a product, with its cells. `name` is matched as a substring of the row text. */
  rowOf(name: string): {
    row: Locator;
    nameLink: Locator;
    description: Locator;
    price: Locator;
    quantity: Locator;
    total: Locator;
  } {
    const row = this.itemRows.filter({ hasText: name });
    const cell = (column: number): Locator => row.getByRole('cell').nth(column);
    return {
      row,
      nameLink: row.getByRole('link', { name }),
      description: cell(1),
      price: cell(2),
      quantity: cell(3),
      total: cell(4),
    };
  }

  /** Click Proceed To Checkout once the page is ready. */
  async proceedToCheckout(): Promise<void> {
    // The site only binds the click handler after the page has fully loaded; an earlier click does
    // nothing (no modal, no navigation). Ads are blocked by the blockAds fixture, so "load" is quick.
    await this.page.waitForLoadState('load');
    await this.checkoutButton.click();
  }

  /** Remove the product in the given row (0 = first) and wait until its × icon is gone. */
  async removeItem(index: number): Promise<void> {
    // Same as proceedToCheckout: the remove handler is only bound once the page has loaded.
    await this.page.waitForLoadState('load');
    const link = this.removeLinks.nth(index);
    const productId = await link.getAttribute('data-product-id');
    await link.click();
    // CSS on purpose: the same id-bearing attribute that identifies the removed row's × icon.
    await this.page.locator(`.cart_quantity_delete[data-product-id="${productId}"]`).waitFor({
      state: 'detached',
    });
  }

  /** Empty the cart (used to leave the shared test account clean). */
  async clearCart(): Promise<void> {
    await this.goto();
    while ((await this.removeLinks.count()) > 0) {
      await this.removeItem(0);
    }
  }
}
