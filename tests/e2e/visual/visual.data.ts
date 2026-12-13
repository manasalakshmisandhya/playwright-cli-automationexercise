/**
 * Options shared by the visual comparisons in tests/e2e/visual/.
 * Baseline images are saved next to each spec in a <spec>-snapshots folder, one per browser and OS,
 * so create them on each platform that runs the tests (npx playwright test <file> --update-snapshots).
 */
export const screenshotOptions = {
  /** Allow tiny anti-aliasing differences; a layout change is far larger than 1 % of the pixels. */
  maxDiffPixelRatio: 0.01,
  animations: 'disabled',
  caret: 'hide',
} as const;
