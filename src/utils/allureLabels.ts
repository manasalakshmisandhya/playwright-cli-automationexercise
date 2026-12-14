/**
 * Pure helper: builds the Allure labels (epic, feature, story, severity) for one test, so the
 * 200+ tests need no edits. The values are dummy ones for the report; change them here.
 * The fixture in src/fixtures passes them to allure-playwright at run time.
 */
export type AllureLabel = { name: string; value: string };

export const EPIC = 'Automation Exercise shop';

/** Severity from the test tags: the critical happy path is critical, the rest is normal. */
export function severityFor(tags: readonly string[], isApi: boolean): string {
  if (tags.includes('@smoke')) return 'critical';
  if (isApi) return 'minor';
  return tags.includes('@regression') ? 'normal' : 'trivial';
}

/** `tests/e2e/<area>/...` gives the feature name (login, cart, products, ...). */
export function featureFor(file: string): string {
  const match = /[\\/]e2e[\\/]([^\\/]+)[\\/]/.exec(file);
  return match?.[1] ?? 'setup';
}

/** The nearest `describe` title, without its leading number ("1. Cart contents" gives "Cart contents"). */
export function storyFor(titlePath: readonly string[]): string {
  const describes = titlePath.slice(1, -1).filter((part) => !/\.(spec|setup)\.ts$/.test(part));
  const nearest = describes[describes.length - 1] ?? titlePath[0] ?? 'General';
  return nearest.replace(/^\d+(\.\d+)*\.?\s+/, '');
}

export function allureLabels(input: {
  file: string;
  titlePath: readonly string[];
  tags: readonly string[];
}): AllureLabel[] {
  const feature = featureFor(input.file);
  return [
    { name: 'epic', value: EPIC },
    { name: 'feature', value: feature },
    { name: 'story', value: storyFor(input.titlePath) },
    { name: 'severity', value: severityFor(input.tags, feature === 'api') },
  ];
}
