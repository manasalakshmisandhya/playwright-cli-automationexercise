import type { Locator, Page } from '@playwright/test';

/** The site header that appears on every page. */
export class HeaderComponent {
  /** The whole header (the banner), for visual checks of the menu bar. */
  readonly root: Locator;
  readonly logoLink: Locator;
  /** Every clickable menu item in the header, in page order. */
  readonly menuLinks: Locator;
  readonly homeLink: Locator;
  readonly productsLink: Locator;
  readonly cartLink: Locator;
  readonly signupLoginLink: Locator;
  readonly logoutLink: Locator;
  readonly deleteAccountLink: Locator;
  readonly testCasesLink: Locator;
  readonly apiTestingLink: Locator;
  readonly videoTutorialsLink: Locator;
  readonly contactUsLink: Locator;
  readonly loggedInAs: Locator;

  constructor(page: Page) {
    // Menu locators are scoped to the header: the home page has a second "Test Cases" link.
    // Most link names start with an icon glyph (" Products"), so match the end, not exact.
    const header = page.getByRole('banner');
    this.root = header;
    this.logoLink = header.getByRole('link', { name: 'Website for automation practice' });
    this.menuLinks = header.getByRole('listitem').getByRole('link');
    this.homeLink = header.getByRole('link', { name: /Home$/ });
    this.productsLink = page.getByRole('link', { name: /Products$/ });
    this.cartLink = header.getByRole('link', { name: /Cart$/ });
    this.signupLoginLink = page.getByRole('link', { name: 'Signup / Login' });
    this.logoutLink = page.getByRole('link', { name: 'Logout' });
    this.deleteAccountLink = page.getByRole('link', { name: 'Delete Account' });
    this.testCasesLink = header.getByRole('link', { name: /Test Cases$/ });
    this.apiTestingLink = header.getByRole('link', { name: /API Testing$/ });
    this.videoTutorialsLink = header.getByRole('link', { name: /Video Tutorials$/ });
    this.contactUsLink = header.getByRole('link', { name: /Contact us$/ });
    // The banner is an <a> without href, so it is exposed as a listitem, not a link.
    this.loggedInAs = page.getByRole('listitem').filter({ hasText: /Logged in as/ });
  }

  async logout(): Promise<void> {
    await this.logoutLink.click();
  }

  async openCart(): Promise<void> {
    await this.cartLink.click();
  }

  async openProducts(): Promise<void> {
    await this.productsLink.click();
  }
}
