import { test, expect } from '../../../../src/fixtures';
import { screenshotOptions } from '../visual.data';

// Read-only visual comparisons while logged in. Only the content block is captured, not the header,
// because the header shows the account name.
test.describe('Visual comparison (signed in)', () => {
  test.describe('3. Product details', () => {
    test(
      '3.1 product details block looks as expected',
      { tag: '@regression' },
      async ({ productsPage, productDetailsPage }) => {
        await productsPage.goto();
        // The first product is "Blue Top"; its details never change.
        await productsPage.productCard.viewProductLink.first().click();
        await expect(productDetailsPage.name).toBeVisible();

        await expect(productDetailsPage.details).toHaveScreenshot('product-details.png', {
          ...screenshotOptions,
        });
      },
    );
  });

  // The slider is public content with no account name, so only its own block is captured.
  // The pointer is parked in the middle of the slider (which also pauses auto-advance), so the arrows
  // never show their hover style. A screenshot of the slide just reached also tells the next click
  // that the slide has finished moving.
  test.describe('4. Home page slider', () => {
    test.beforeEach(async ({ homePage }) => {
      await homePage.goto();
      await expect(homePage.slider.root).toBeVisible();
      await homePage.slider.root.hover();
    });

    test('4.1 first slide looks as expected', { tag: '@regression' }, async ({ homePage }) => {
      await expect(homePage.slider.root).toHaveScreenshot('home-slider-slide-1.png', {
        ...screenshotOptions,
      });
    });

    test('4.2 right arrow shows the second slide', { tag: '@regression' }, async ({ homePage }) => {
      await homePage.nextSlide();

      await expect(homePage.slider.root).toHaveScreenshot('home-slider-slide-2.png', {
        ...screenshotOptions,
      });
    });

    test(
      '4.3 left arrow shows the previous slide',
      { tag: '@regression' },
      async ({ homePage }) => {
        await homePage.nextSlide();
        await expect(homePage.slider.root).toHaveScreenshot('home-slider-slide-2.png', {
          ...screenshotOptions,
        });

        await homePage.previousSlide();

        await expect(homePage.slider.root).toHaveScreenshot('home-slider-slide-1.png', {
          ...screenshotOptions,
        });
      },
    );

    test(
      '4.4 left arrow on the first slide wraps to the last slide',
      { tag: '@regression' },
      async ({ homePage }) => {
        await homePage.previousSlide();

        await expect(homePage.slider.root).toHaveScreenshot('home-slider-slide-3.png', {
          ...screenshotOptions,
        });
      },
    );

    test(
      '4.5 right arrow on the last slide wraps to the first slide',
      { tag: '@regression' },
      async ({ homePage }) => {
        await homePage.previousSlide(); // from the first slide, the left arrow goes to the last one
        await expect(homePage.slider.root).toHaveScreenshot('home-slider-slide-3.png', {
          ...screenshotOptions,
        });

        await homePage.nextSlide();

        await expect(homePage.slider.root).toHaveScreenshot('home-slider-slide-1.png', {
          ...screenshotOptions,
        });
      },
    );
  });
});
