import { test, expect } from '../../../../src/fixtures';
import { getHref } from '../../../../src/utils/locators';

// Add to cart (products plan 6.1) changes the shared account's cart, so it lives in
// tests/e2e/cart/authenticated/cart.spec.ts with the other cart tests.
test.describe('Products page', () => {
  test.describe('5. Product details', () => {
    test(
      '5.1 view product opens the product details',
      { tag: '@regression' },
      async ({ page, productsPage, productDetailsPage }) => {
        const viewProduct = productsPage.productCard.viewProductLink.first();

        await productsPage.goto();
        const { name, price } = await productsPage.firstProduct();
        // The id differs per product, so read the destination from the link itself.
        const href = await getHref(viewProduct);
        expect(href).toMatch(/^\/product_details\/\d+$/);

        await viewProduct.click();

        await expect.soft(page).toHaveURL(href);
        await expect.soft(page).toHaveTitle('Automation Exercise - Product Details');
        await expect.soft(productDetailsPage.name).toHaveText(name);
        await expect.soft(productDetailsPage.price).toHaveText(price);
        // The values depend on the product, so require each label to have a value.
        await expect.soft(productDetailsPage.category).toHaveText(/^Category:\s*\S/);
        await expect.soft(productDetailsPage.availability).toHaveText(/^Availability:\s*\S/);
        await expect.soft(productDetailsPage.condition).toHaveText(/^Condition:\s*\S/);
        await expect.soft(productDetailsPage.brand).toHaveText(/^Brand:\s*\S/);
      },
    );
  });
});
