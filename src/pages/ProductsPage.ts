import type { Locator, Page } from '@playwright/test';
import { normalizeSpace } from '../utils/text';
import { BasePage } from './BasePage';

export class ProductsPage extends BasePage {
  protected readonly path = '/products';

  readonly heading: Locator;
  readonly searchBox: Locator;
  readonly searchButton: Locator;
  /** The Category sidebar: heading, the Women/Men/Kids groups and their sub-category links. */
  readonly categories: {
    heading: Locator;
    groups: Locator;
    group: (name: string) => Locator;
    /** A group's collapsible panel: class "in" once fully open, "collapsing" while it animates. */
    panel: (group: string) => Locator;
    subCategoryLinks: (group: string) => Locator;
  };
  /** The Brands sidebar: heading and the brand links, each shown as "(<count>)<name>". */
  readonly brands: {
    heading: Locator;
    links: Locator;
    link: (name: string) => Locator;
  };
  /** Everything about the product cards, scoped so each locator matches one element per card. */
  readonly productCard: {
    all: Locator;
    name: Locator;
    price: Locator;
    image: Locator;
    addToCartLink: Locator;
    viewProductLink: Locator;
    /** The Add to cart control inside the hover overlay: the only one a user can click. Hover the card first. */
    addToCartOverlayLink: Locator;
  };
  /** The "Added!" modal shown after adding a product. */
  readonly cartModal: {
    heading: Locator;
    message: Locator;
    viewCartLink: Locator;
    continueShoppingButton: Locator;
  };

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'All Products' });
    this.searchBox = page.getByRole('textbox', { name: 'Search Product' });
    // CSS id on purpose: the search button is icon-only (no accessible name, no data-qa).
    this.searchButton = page.locator('#submit_search');
    // CSS on purpose: the accordion is a plain div with no role, so this is the only way to scope the groups.
    const sidebar = page.locator('.category-products');
    this.categories = {
      heading: page.getByRole('heading', { name: 'Category' }),
      groups: sidebar.getByRole('heading', { level: 4 }), // Women, Men, Kids
      group: (name) => sidebar.getByRole('link', { name: new RegExp(`${name}$`) }),
      // Sub-links sit in the group's collapsible panel (id = group name), hidden until it is expanded.
      // CSS on purpose: the panel is a plain div whose id is the group name, with no role.
      panel: (group) => page.locator(`#${group}`),
      subCategoryLinks: (group) => page.locator(`#${group}`).getByRole('link'),
    };
    // CSS on purpose: the brand list is a plain ul with no role or label, so this scopes it.
    const brandList = page.locator('.brands-name');
    this.brands = {
      heading: page.getByRole('heading', { name: 'Brands' }),
      links: brandList.getByRole('link'),
      // The name is shown as "(<count>)<name>", so match the end of it.
      link: (name) => brandList.getByRole('link', { name: new RegExp(`${name}$`) }),
    };
    // CSS on purpose: product cards have no role, label or test id to target.
    const cards = page.locator('.features_items .product-image-wrapper');
    this.productCard = {
      all: cards,
      name: cards.locator('.productinfo p'),
      price: cards.locator('.productinfo h2'),
      image: cards.locator('.productinfo img'),
      addToCartLink: cards.locator('.productinfo a', { hasText: 'Add to cart' }),
      viewProductLink: cards.getByRole('link', { name: /View Product/ }),
      // CSS on purpose: the overlay is a plain div, and the control has no href so it is not a link role.
      addToCartOverlayLink: cards.locator('.product-overlay a', { hasText: 'Add to cart' }),
    };
    // CSS id on purpose: the modal has no dialog role.
    const modal = page.locator('#cartModal');
    this.cartModal = {
      heading: modal.getByRole('heading', { name: 'Added!' }),
      message: modal.getByText('Your product has been added to cart.'),
      viewCartLink: modal.getByRole('link', { name: 'View Cart' }),
      continueShoppingButton: modal.getByRole('button', { name: 'Continue Shopping' }),
    };
  }

  /** Name and price of the first product in the list (waits for the list to load). */
  async firstProduct(): Promise<{ name: string; price: string }> {
    return {
      name: await this.productCard.name.first().innerText(),
      price: await this.productCard.price.first().innerText(),
    };
  }

  /**
   * Add the product at `index` (0 = first) to the cart from its hover overlay and return the name and
   * price read from its card before adding. The "Added!" modal stays open for the caller.
   */
  async addProduct(index: number): Promise<{ name: string; price: string }> {
    const card = this.productCard.all.nth(index);
    const name = (await this.productCard.name.nth(index).innerText()).trim();
    const price = (await this.productCard.price.nth(index).innerText()).trim();
    await card.hover();
    // The site opens the "Added!" modal only when /add_to_cart/<id> succeeds. Under load it can answer
    // 503 (a Cloudflare error page), and the test would then wait for a modal that never opens and
    // fail with a timeout that hides the cause. Watch the response so the error names the status.
    // Promise.all starts listening before the click, so the response cannot be missed.
    const [response] = await Promise.all([
      this.page.waitForResponse(/\/add_to_cart\/\d+/),
      this.productCard.addToCartOverlayLink.nth(index).click(),
    ]);
    if (!response.ok()) {
      throw new Error(
        `Add to cart failed for "${name}": ${response.url()} returned HTTP ${response.status()} ` +
          `${response.statusText()} (a site error, not a locator problem)`,
      );
    }
    return { name, price };
  }

  /** Same as addProduct, then closes the "Added!" modal with Continue Shopping. */
  async addProductAndContinue(index: number): Promise<{ name: string; price: string }> {
    const product = await this.addProduct(index);
    await this.cartModal.continueShoppingButton.click();
    return product;
  }

  /** The names of the category groups shown in the sidebar (Women, Men, Kids, ...), read from the page. */
  async categoryGroupNames(): Promise<string[]> {
    const names = await this.categories.groups.allTextContents();
    return names.map(normalizeSpace);
  }

  /** Open a category group and wait until its first sub-category is visible. */
  async expandCategory(group: string): Promise<void> {
    await this.categories.group(group).click();
    await this.categories.subCategoryLinks(group).first().waitFor();
  }

  /** Every brand in the sidebar, read from the page: its name, the count in brackets and its address. */
  async brandList(): Promise<{ name: string; count: number; href: string }[]> {
    const texts = await this.brands.links.allTextContents();
    const list: { name: string; count: number; href: string }[] = [];
    for (const [index, text] of texts.entries()) {
      const match = /^\s*\((\d+)\)\s*(.+?)\s*$/.exec(text);
      const href = await this.brands.links.nth(index).getAttribute('href');
      if (!match || href === null) {
        throw new Error(`Unexpected brand link "${text}" (href: ${String(href)})`);
      }
      const [, count = '', name = ''] = match;
      list.push({ name: normalizeSpace(name), count: Number(count), href });
    }
    return list;
  }

  async search(term: string): Promise<void> {
    await this.searchBox.fill(term);
    await this.searchButton.click();
  }
}
