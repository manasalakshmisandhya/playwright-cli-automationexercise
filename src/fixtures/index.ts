import { test as base } from '@playwright/test';
import { ApiClient } from '../api/ApiClient';
import { ApiListPage } from '../pages/ApiListPage';
import { ContactUsPage } from '../pages/ContactUsPage';
import { HomePage } from '../pages/HomePage';
import { LoginPage } from '../pages/LoginPage';
import { ProductsPage } from '../pages/ProductsPage';
import { TestCasesPage } from '../pages/TestCasesPage';
import { SearchedProductsPage } from '../pages/SearchedProductsPage';
import { BrandProductsPage } from '../pages/BrandProductsPage';
import { CartPage } from '../pages/CartPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import { ProductDetailsPage } from '../pages/ProductDetailsPage';
import { CategoryProductsPage } from '../pages/CategoryProductsPage';

type Fixtures = {
  loginPage: LoginPage;
  homePage: HomePage;
  productsPage: ProductsPage;
  searchedProductsPage: SearchedProductsPage;
  testCasesPage: TestCasesPage;
  apiListPage: ApiListPage;
  contactUsPage: ContactUsPage;
  blockAds: void;
  apiClient: ApiClient;
  categoryProductsPage: CategoryProductsPage;
  brandProductsPage: BrandProductsPage;
  productDetailsPage: ProductDetailsPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
};

/** Third-party ad hosts that cause flaky overlays and slow page loads on the site. */
const AD_HOSTS = /(googlesyndication|doubleclick|googleadservices|adservice\.google)\./;

export const test = base.extend<Fixtures>({
  blockAds: [
    async ({ context }, use) => {
      await context.route(AD_HOSTS, (route) => route.abort());
      await use();
    },
    { auto: true },
  ],
  apiClient: async ({ request }, use) => {
    await use(new ApiClient(request));
  },
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
  productsPage: async ({ page }, use) => {
    await use(new ProductsPage(page));
  },
  searchedProductsPage: async ({ page }, use) => {
    await use(new SearchedProductsPage(page));
  },
  categoryProductsPage: async ({ page }, use) => {
    await use(new CategoryProductsPage(page));
  },
  brandProductsPage: async ({ page }, use) => {
    await use(new BrandProductsPage(page));
  },
  productDetailsPage: async ({ page }, use) => {
    await use(new ProductDetailsPage(page));
  },
  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },
  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },
  testCasesPage: async ({ page }, use) => {
    await use(new TestCasesPage(page));
  },
  apiListPage: async ({ page }, use) => {
    await use(new ApiListPage(page));
  },
  contactUsPage: async ({ page }, use) => {
    await use(new ContactUsPage(page));
  },
});

export { expect } from '@playwright/test';
