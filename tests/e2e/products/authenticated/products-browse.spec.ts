import { test, expect } from '../../../../src/fixtures';
import { escapeRegExp } from '../../../../src/utils/text';
import { EXPECTED_BRANDS, EXPECTED_CATEGORIES } from '../products.data';

// The catalogue changes over time, so behaviour tests (sections 3 and 4) work on whatever categories
// and brands the page shows. Only the content tests (2.3, 2.4, 2.5) compare against expected lists.
test.describe('Products page', () => {
  test.beforeEach(async ({ productsPage }) => {
    await productsPage.goto();
  });

  test.describe('2. Page content', () => {
    test(
      '2.1 product-list-shows-name-price-and-actions',
      { tag: '@regression' },
      async ({ page, productsPage }) => {
        const { productCard } = productsPage;

        await expect.soft(page).toHaveURL('/products');
        await expect.soft(page).toHaveTitle('Automation Exercise - All Products');
        await expect.soft(productsPage.heading).toBeVisible();
        await expect(productCard.all).not.toHaveCount(0);
        const total = await productCard.all.count(); // read once, after the list has loaded
        // Each child locator matches one element per card, so a card missing a part changes the count.
        await expect.soft(productCard.name).toHaveCount(total);
        await expect.soft(productCard.price).toHaveCount(total);
        await expect.soft(productCard.image).toHaveCount(total);
        await expect.soft(productCard.addToCartLink).toHaveCount(total);
        await expect.soft(productCard.viewProductLink).toHaveCount(total);
        await expect.soft(productCard.price.filter({ hasNotText: /^Rs\. \d+/ })).toHaveCount(0);
      },
    );

    test(
      '2.2 category-and-brand-sidebars-are-visible',
      { tag: '@regression' },
      async ({ productsPage }) => {
        const { categories, brands } = productsPage;

        await expect.soft(categories.heading).toBeVisible();
        await expect.soft(categories.groups).not.toHaveCount(0);
        await expect.soft(brands.heading).toBeVisible();
        await expect.soft(brands.links).not.toHaveCount(0);
        // Whatever the brands are, each one shows a count in brackets.
        await expect.soft(brands.links.filter({ hasNotText: /\(\d+\)/ })).toHaveCount(0);
      },
    );

    test(
      '2.3 category groups are as expected',
      { tag: '@regression' },
      async ({ productsPage }) => {
        await expect(productsPage.categories.groups).toHaveText(
          EXPECTED_CATEGORIES.map(({ group }) => group),
        );
      },
    );

    for (const { group, subCategories } of EXPECTED_CATEGORIES) {
      test(
        `2.4 ${group} sub-categories are as expected`,
        { tag: '@regression' },
        async ({ productsPage }) => {
          await productsPage.expandCategory(group);

          await expect(productsPage.categories.subCategoryLinks(group)).toHaveText(subCategories);
        },
      );
    }

    test('2.5 brands are as expected', { tag: '@regression' }, async ({ productsPage }) => {
      // Each brand is "(<count>)<name>"; the counts change, so only require a number in brackets.
      await expect(productsPage.brands.links).toHaveText(
        EXPECTED_BRANDS.map((brand) => new RegExp(`^\\s*\\(\\d+\\)\\s*${escapeRegExp(brand)}$`)),
      );
    });
  });

  test.describe('3. Categories', () => {
    test(
      '3.1 every category expands to show its sub-categories',
      { tag: '@regression' },
      async ({ productsPage }) => {
        const { categories } = productsPage;
        await expect(categories.groups).not.toHaveCount(0);
        const groups = await productsPage.categoryGroupNames();

        for (const group of groups) {
          await test.step(`${group} expands`, async () => {
            const subLinks = categories.subCategoryLinks(group);
            await expect.soft(subLinks.first()).toBeHidden(); // collapsed until the group is clicked
            await productsPage.expandCategory(group);
            await expect.soft(subLinks.first()).toBeVisible(); // the panel is now expanded
          });
        }
      },
    );

    test(
      '3.2 every sub-category opens its own product list',
      { tag: '@regression' },
      async ({ page, productsPage, categoryProductsPage }) => {
        // One page visit per sub-category, so this test needs more than the default time.
        test.slow();
        const { categories } = productsPage;
        await expect(categories.groups).not.toHaveCount(0);

        // Read every sub-category from the page first, then open each one from a fresh list.
        const targets: { group: string; index: number; sub: string; href: string }[] = [];
        for (const group of await productsPage.categoryGroupNames()) {
          await productsPage.expandCategory(group);
          const links = categories.subCategoryLinks(group);
          const subs = (await links.allTextContents()).map((text) => text.trim());
          for (const [index, sub] of subs.entries()) {
            const href = await links.nth(index).getAttribute('href');
            targets.push({ group, index, sub, href: href ?? '' });
          }
        }
        expect(targets.length).toBeGreaterThan(0);

        for (const { group, index, sub, href } of targets) {
          await test.step(`${group} > ${sub}`, async () => {
            await productsPage.goto();
            await productsPage.expandCategory(group);

            await categories.subCategoryLinks(group).nth(index).click();

            // The address comes from the link itself (the id differs per sub-category).
            await expect.soft(page).toHaveURL(href);
            await expect.soft(page).toHaveTitle(`Automation Exercise - ${sub} Products`);
            await expect.soft(categoryProductsPage.heading(group, sub)).toBeVisible();
            await expect.soft(categoryProductsPage.productNames).not.toHaveCount(0);
          });
        }
      },
    );

    test(
      '3.3 opening a category closes the one that was open',
      { tag: '@regression' },
      async ({ productsPage }) => {
        const { categories } = productsPage;
        await expect(categories.groups).not.toHaveCount(0);
        const groups = await productsPage.categoryGroupNames();
        expect(groups.length).toBeGreaterThan(1); // the test needs at least two groups
        const [first = '', second = ''] = groups;
        await categories.group(first).click();
        await expect(categories.panel(first)).toHaveClass(/\bin\b/); // fully open

        await categories.group(second).click();

        await expect.soft(categories.subCategoryLinks(second).first()).toBeVisible();
        await expect.soft(categories.subCategoryLinks(first).first()).toBeHidden();
      },
    );

    test(
      '3.4 clicking an open category closes it',
      { tag: '@regression' },
      async ({ productsPage }) => {
        const { categories } = productsPage;
        await expect(categories.groups).not.toHaveCount(0);
        const [first = ''] = await productsPage.categoryGroupNames();
        await categories.group(first).click();
        // Wait until the panel has finished opening: a click while it animates is ignored.
        await expect(categories.panel(first)).toHaveClass(/\bin\b/);

        await categories.group(first).click();

        await expect(categories.subCategoryLinks(first).first()).toBeHidden();
      },
    );
  });

  test.describe('4. Brands', () => {
    test(
      '4.1 every brand opens its own product list',
      { tag: '@regression' },
      async ({ page, productsPage, brandProductsPage }) => {
        // One page visit per brand, so this test needs more than the default time.
        test.slow();
        const { brands } = productsPage;
        await expect(brands.links).not.toHaveCount(0);
        const list = await productsPage.brandList();

        for (const [index, { name, count, href }] of list.entries()) {
          await test.step(`brand ${name}`, async () => {
            await productsPage.goto();

            await brands.links.nth(index).click();

            // The address comes from the link itself (spaces and & are encoded by the browser).
            await expect.soft(page).toHaveURL(href);
            await expect.soft(page).toHaveTitle(`Automation Exercise - ${name} Products`);
            await expect.soft(brandProductsPage.heading(name)).toBeVisible();
            // The count shown next to the brand is what the brand page should list.
            await expect.soft(brandProductsPage.productNames).toHaveCount(count);
          });
        }
      },
    );
  });
});
