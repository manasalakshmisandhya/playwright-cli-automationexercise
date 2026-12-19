import { test, expect } from '../../../../src/fixtures';
import { getHref } from '../../../../src/utils/locators';
import { cartData, priceToNumber } from '../cart.data';

// Every test here changes a cart, so each one gets its own new user (the `cartUser` fixture creates
// it through the API and deletes it afterwards). The cart starts empty, and no test, browser or
// run can touch another test's cart, so the tests can run in parallel. The shared AE_* account is
// not used here: start logged out, then sign in as the new user.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('View cart (signed in)', () => {
  test.beforeEach(async ({ loginPage, cartUser }) => {
    await loginPage.goto();
    await loginPage.login(cartUser.email, cartUser.password);
  });

  test.describe('1. Cart contents', () => {
    test.beforeEach(async ({ productsPage }) => {
      await productsPage.goto();
    });

    test(
      '1.1 added products are listed in the cart',
      { tag: '@regression' },
      async ({ page, productsPage, cartPage }) => {
        // Products are picked by position; name and price are read from the card before adding.
        const added = [
          await productsPage.addProductAndContinue(0),
          await productsPage.addProductAndContinue(1),
        ];

        await productsPage.header.openCart();

        await expect.soft(page).toHaveURL('/view_cart');
        await expect.soft(page).toHaveTitle('Automation Exercise - Checkout');
        await expect(cartPage.itemRows).toHaveCount(added.length);
        for (const { name, price } of added) {
          const line = cartPage.rowOf(name);
          await expect.soft(line.row).toHaveCount(1);
          await expect.soft(line.description).toContainText(/\S+\s*>\s*\S+/); // a category such as "Women > Tops"
          await expect.soft(line.price).toHaveText(price);
          await expect.soft(line.quantity).toHaveText('1');
          await expect.soft(line.total).toHaveText(price);
        }
      },
    );

    test(
      '1.2 adding the same product twice increases the quantity',
      { tag: ['@smoke', '@regression'] },
      async ({ productsPage, cartPage }) => {
        const { name, price } = await productsPage.addProductAndContinue(0);
        await productsPage.addProductAndContinue(0);

        await productsPage.header.openCart();

        const line = cartPage.rowOf(name);
        await expect(cartPage.itemRows).toHaveCount(1);
        await expect.soft(line.quantity).toHaveText('2');
        await expect.soft(line.total).toHaveText(`Rs. ${priceToNumber(price) * 2}`);
      },
    );

    test(
      '1.3 cart keeps its items after reload',
      { tag: '@regression' },
      async ({ page, productsPage, cartPage }) => {
        const { name, price } = await productsPage.addProductAndContinue(0);
        await productsPage.header.openCart();
        await expect(cartPage.itemRows).toHaveCount(1);

        await page.reload();

        const line = cartPage.rowOf(name);
        await expect(cartPage.itemRows).toHaveCount(1);
        await expect.soft(line.quantity).toHaveText('1');
        await expect.soft(line.total).toHaveText(price);
      },
    );

    test(
      '1.4 product name opens the product details',
      { tag: '@regression' },
      async ({ page, productsPage, cartPage }) => {
        const { name } = await productsPage.addProductAndContinue(0);
        await productsPage.header.openCart();
        const nameLink = cartPage.rowOf(name).nameLink;
        // The id differs per product, so read the destination from the link itself.
        const href = await getHref(nameLink);
        expect(href).toMatch(/^\/product_details\/\d+$/);

        await nameLink.click();

        await expect.soft(page).toHaveURL(href);
        await expect.soft(page).toHaveTitle('Automation Exercise - Product Details');
      },
    );
  });

  test.describe('2. Empty cart', () => {
    test(
      '2.1 empty cart shows a message and a link to products',
      { tag: '@regression' },
      async ({ page, cartPage }) => {
        await cartPage.goto();

        await expect.soft(cartPage.emptyMessage).toBeVisible();
        await expect.soft(cartPage.itemRows).toHaveCount(0);
        await expect.soft(cartPage.checkoutButton).toBeHidden();

        await cartPage.emptyCartProductsLink.click();

        await expect(page).toHaveURL('/products');
      },
    );
  });

  test.describe('3. Remove items', () => {
    test.beforeEach(async ({ productsPage }) => {
      await productsPage.goto();
    });

    test(
      '3.1 removing a product updates the cart',
      { tag: '@regression' },
      async ({ productsPage, cartPage }) => {
        const first = await productsPage.addProductAndContinue(0);
        const second = await productsPage.addProductAndContinue(1);
        await productsPage.header.openCart();
        await expect(cartPage.itemRows).toHaveCount(2);

        await cartPage.removeItem(0);

        await expect.soft(cartPage.itemRows).toHaveCount(1);
        await expect.soft(cartPage.rowOf(second.name).row).toHaveCount(1);
        await expect.soft(cartPage.rowOf(first.name).row).toHaveCount(0);
      },
    );

    test(
      '3.2 removing the last product shows the empty cart',
      { tag: '@regression' },
      async ({ page, productsPage, cartPage }) => {
        await productsPage.addProductAndContinue(0);
        await productsPage.header.openCart();
        await expect(cartPage.itemRows).toHaveCount(1);

        await cartPage.removeItem(0);

        await expect.soft(cartPage.emptyMessage).toBeVisible();
        await expect.soft(cartPage.itemRows).toHaveCount(0);
        await expect.soft(page).toHaveURL('/view_cart');
      },
    );
  });

  test.describe('5. Subscription', () => {
    test(
      '5.1 footer subscription confirms a valid email',
      { tag: '@regression' },
      async ({ cartPage }) => {
        await cartPage.goto();

        await cartPage.subscription.emailInput.fill(cartData.subscriptionEmail);
        await cartPage.subscription.button.click();

        await expect(cartPage.subscription.successMessage).toBeVisible();
      },
    );
  });

  test.describe('6. Signed-in cart', () => {
    test.beforeEach(async ({ productsPage }) => {
      await productsPage.goto();
    });

    test(
      '6.2 proceed to checkout opens the checkout page',
      { tag: '@regression' },
      async ({ page, productsPage, cartPage, checkoutPage }) => {
        const { name } = await productsPage.addProductAndContinue(0);
        await productsPage.header.openCart();

        await cartPage.proceedToCheckout();

        // Stop at the checkout page: the order is never placed.
        await expect(page).toHaveURL('/checkout');
        await expect.soft(page).toHaveTitle('Automation Exercise - Checkout');
        await expect.soft(checkoutPage.addressDetailsHeading).toBeVisible();
        await expect.soft(checkoutPage.reviewOrderHeading).toBeVisible();
        await expect.soft(checkoutPage.orderItem(name)).toBeVisible();
      },
    );
  });

  // From the Products plan (specs/productspage.md, 6.1). It lives here because it changes the cart.
  // The Cart plan has its own 6.1 (guest cart items stay after login), so this title says "Products 6.1".
  test.describe('Products page: add to cart', () => {
    test.beforeEach(async ({ productsPage }) => {
      await productsPage.goto();
    });

    test(
      'Products 6.1 add product to cart from the list',
      { tag: ['@smoke', '@regression'] },
      async ({ page, productsPage, cartPage }) => {
        const { productCard, cartModal } = productsPage;

        const { name, price } = await productsPage.firstProduct();

        await test.step('add the first product from its hover overlay', async () => {
          await productCard.all.first().hover();
          await productCard.addToCartOverlayLink.first().click();

          await expect.soft(cartModal.heading).toBeVisible();
          await expect.soft(cartModal.message).toBeVisible();
          await expect.soft(cartModal.viewCartLink).toBeVisible();
          await expect.soft(cartModal.continueShoppingButton).toBeVisible();
        });

        await test.step('continue shopping', async () => {
          await cartModal.continueShoppingButton.click();

          await expect(cartModal.heading).toBeHidden();
          await expect.soft(page).toHaveURL('/products');
        });

        await test.step('open the cart from the header', async () => {
          await productsPage.header.openCart();

          await expect(page).toHaveURL('/view_cart');
          await expect(cartPage.itemRows).toHaveCount(1);
          await expect.soft(cartPage.item.description).toContainText(name);
          await expect.soft(cartPage.item.price).toHaveText(price);
          await expect.soft(cartPage.item.quantity).toHaveText('1');
          await expect.soft(cartPage.item.total).toHaveText(price);
        });
      },
    );
  });
});

// 6.1 needs a guest: the browser starts logged out, and the cart user signs in after adding a product.
test.describe('View cart (guest to signed-in)', () => {
  test.beforeEach(async ({ productsPage }) => {
    await productsPage.goto();
  });

  test(
    '6.1 guest cart items stay after login',
    { tag: '@regression' },
    async ({ productsPage, cartPage, loginPage, cartUser }) => {
      const { name, price } = await productsPage.addProductAndContinue(0);

      await loginPage.goto();
      await loginPage.login(cartUser.email, cartUser.password);
      await loginPage.header.openCart();

      const line = cartPage.rowOf(name);
      await expect(cartPage.itemRows).toHaveCount(1);
      await expect.soft(line.quantity).toHaveText('1');
      await expect.soft(line.total).toHaveText(price);
    },
  );
});
