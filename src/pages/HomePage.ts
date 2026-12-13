import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class HomePage extends BasePage {
  protected readonly path = '/';

  /** The slider in the first section of the home page. */
  readonly slider: {
    root: Locator;
    activeSlide: Locator;
    testCasesButton: Locator;
    apiListButton: Locator;
    indicators: Locator;
    previousArrow: Locator;
    nextArrow: Locator;
  };

  constructor(page: Page) {
    super(page);
    // CSS id on purpose: the slider has no landmark role, label or test id.
    const root = page.locator('#slider-carousel');
    // CSS on purpose: the slide that is showing is only marked by the class "active".
    const activeSlide = root.locator('.item.active');
    this.slider = {
      root,
      activeSlide,
      testCasesButton: activeSlide.getByRole('button', { name: 'Test Cases' }),
      apiListButton: activeSlide.getByRole('button', { name: 'APIs list for practice' }),
      // CSS on purpose: the indicator dots are empty list items with no name or role to target.
      indicators: root.locator('.carousel-indicators li'),
      // CSS on purpose: both arrows are icon-only links with no accessible name and no test id.
      previousArrow: root.locator('a.left'),
      nextArrow: root.locator('a.right'),
    };
  }

  /** Click the right arrow, then park the pointer in the middle of the slider (away from the arrows). */
  async nextSlide(): Promise<void> {
    await this.slider.nextArrow.click();
    await this.slider.root.hover();
  }

  /** Click the left arrow, then park the pointer in the middle of the slider (away from the arrows). */
  async previousSlide(): Promise<void> {
    await this.slider.previousArrow.click();
    await this.slider.root.hover();
  }
}
