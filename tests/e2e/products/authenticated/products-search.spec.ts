import { test, expect } from '../../../../src/fixtures';
import { escapeRegExp, normalizeSpace } from '../../../../src/utils/text';
import { MATCHING_TERMS, NO_MATCH_TERM, NO_RESULT_TERMS } from '../products.data';

// The catalogue changes over time, so the search term is the name of the first product on the page
// instead of a fixed word. Only the "no match" term is fixed.
test.describe('Products page', () => {
  test.describe('1. Search', () => {
    test.beforeEach(async ({ productsPage }) => {
      await productsPage.goto();
    });

    test(
      '1.1 search returns only matching products',
      { tag: ['@smoke', '@regression'] },
      async ({ page, productsPage, searchedProductsPage }) => {
        await expect(productsPage.heading).toBeVisible();
        const term = normalizeSpace((await productsPage.firstProduct()).name);
        const matching = new RegExp(escapeRegExp(term).replace(/ /g, '\\s+'), 'i');

        await productsPage.search(term);

        await expect.soft(page).toHaveURL(/\/products\?search=/);
        await expect.soft(searchedProductsPage.searchedProductsHeader).toBeVisible();
        await expect.soft(searchedProductsPage.productNames).not.toHaveCount(0);
        await expect
          .soft(searchedProductsPage.productNames.filter({ hasNotText: matching }))
          .toHaveCount(0);
      },
    );

    test(
      '1.2 search with no matches shows no products',
      { tag: '@regression' },
      async ({ productsPage, searchedProductsPage }) => {
        await productsPage.search(NO_MATCH_TERM);

        await expect.soft(searchedProductsPage.searchedProductsHeader).toBeVisible();
        await expect.soft(searchedProductsPage.productNames).toHaveCount(0);
      },
    );

    test(
      '1.3 empty search shows all products',
      { tag: '@regression' },
      async ({ page, productsPage, searchedProductsPage }) => {
        const { productCard } = productsPage;

        await expect(productCard.all).not.toHaveCount(0);
        const total = await productCard.all.count(); // read once, after the list has loaded

        await productsPage.search('');

        await expect.soft(page).toHaveURL('/products?search=');
        await expect.soft(productsPage.heading).toBeVisible();
        await expect.soft(searchedProductsPage.searchedProductsHeader).toHaveCount(0);
        await expect.soft(productCard.all).toHaveCount(total);
      },
    );

    test(
      '1.4 search is case-insensitive',
      { tag: '@regression' },
      async ({ productsPage, searchedProductsPage }) => {
        const term = normalizeSpace((await productsPage.firstProduct()).name);
        await productsPage.search(term);
        await expect(searchedProductsPage.productNames).not.toHaveCount(0);
        const expectedNames = await searchedProductsPage.productNames.allInnerTexts();

        await productsPage.goto();
        await productsPage.search(term.toUpperCase());

        await expect.soft(searchedProductsPage.searchedProductsHeader).toBeVisible();
        await expect.soft(searchedProductsPage.productNames).toHaveText(expectedNames);
      },
    );

    // 1.5 and 1.6 are data-driven: one test per word in the lists in products.data.ts.
    for (const term of MATCHING_TERMS) {
      test(
        `1.5 searching "${term}" lists products`,
        { tag: '@regression' },
        async ({ page, productsPage, searchedProductsPage }) => {
          await productsPage.search(term);

          await expect.soft(page).toHaveURL(/\/products\?search=/);
          await expect.soft(searchedProductsPage.searchedProductsHeader).toBeVisible();
          await expect.soft(searchedProductsPage.productNames).not.toHaveCount(0);
        },
      );
    }

    for (const term of NO_RESULT_TERMS) {
      test(
        `1.6 searching "${term}" lists no products`,
        { tag: '@regression' },
        async ({ productsPage, searchedProductsPage }) => {
          await productsPage.search(term);

          await expect.soft(searchedProductsPage.searchedProductsHeader).toBeVisible();
          await expect.soft(searchedProductsPage.productNames).toHaveCount(0);
        },
      );
    }
  });
});
