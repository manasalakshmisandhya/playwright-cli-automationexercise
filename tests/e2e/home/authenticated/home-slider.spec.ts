import { test, expect } from '../../../../src/fixtures';
import { indicatorClasses, SLIDE_BUTTONS, SLIDER } from '../home.data';

// Functional checks of the home page slider. What the slides and arrows look like is covered by the
// visual comparisons in tests/e2e/visual/authenticated/visual-signed-in.spec.ts (section 4).
// The home page is read-only, so these specs run logged in and in parallel with other read-only specs.
test.describe('Home page slider', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.goto();
    await expect(homePage.slider.root).toBeVisible();
    // The slider may advance on its own; having the pointer over it normally pauses it.
    await homePage.slider.root.hover();
  });

  test.describe('1. Indicators', () => {
    test('1.1 indicator shows its slide', { tag: '@regression' }, async ({ homePage }) => {
      const { slider } = homePage;
      const last = SLIDER.slideCount - 1;

      await slider.indicators.nth(last).click();

      // The slide that is showing is the one whose indicator dot has the class "active".
      await expect(slider.indicators).toHaveClass(indicatorClasses(last));
      await expect.soft(slider.activeSlide).toHaveCount(1);
    });
  });

  test.describe('2. Slide buttons', () => {
    for (const { name, button, url, title } of SLIDE_BUTTONS) {
      test(
        `2.1 slide button "${name}" opens its page`,
        { tag: '@regression' },
        async ({ page, homePage }) => {
          await homePage.slider[button].click();

          await expect(page).toHaveURL(url);
          await expect.soft(page).toHaveTitle(title);
        },
      );
    }
  });
});
