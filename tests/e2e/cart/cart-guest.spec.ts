import { test, expect } from '../../../src/fixtures';

// Logged-out specs: each test gets a fresh browser, so the guest cart starts empty and nothing
// touches the shared test account. Everything else about the cart runs logged in (authenticated/).
test.describe('View cart (guest)', () => {
  test.describe('4. Checkout as a guest', () => {
    // Every scenario starts with one product in the guest cart and the Cart page open.
    let addedName: string;

    test.beforeEach(async ({ productsPage }) => {
      await productsPage.goto();
      ({ name: addedName } = await productsPage.addProductAndContinue(0));
      await productsPage.header.openCart();
    });

    test(
      '4.1 guest checkout asks the user to register or log in',
      { tag: '@regression' },
      async ({ page, cartPage }) => {
        const { checkoutModal } = cartPage;

        await cartPage.proceedToCheckout();

        await expect.soft(checkoutModal.heading).toBeVisible();
        await expect.soft(checkoutModal.message).toBeVisible();
        await expect.soft(checkoutModal.registerLoginLink).toBeVisible();
        await expect.soft(checkoutModal.continueOnCartButton).toBeVisible();

        await checkoutModal.continueOnCartButton.click();

        await expect.soft(checkoutModal.heading).toBeHidden();
        await expect.soft(page).toHaveURL('/view_cart');
        await expect.soft(cartPage.rowOf(addedName).row).toHaveCount(1);
      },
    );

    test(
      '4.2 checkout modal register / login link opens the login page',
      { tag: '@regression' },
      async ({ page, cartPage, loginPage }) => {
        await cartPage.proceedToCheckout();

        await cartPage.checkoutModal.registerLoginLink.click();

        await expect.soft(page).toHaveURL('/login');
        await expect.soft(loginPage.heading).toBeVisible();
      },
    );
  });
});
