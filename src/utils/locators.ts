import type { Locator } from '@playwright/test';

/** Reads a link's `href`, failing with a clear message when the attribute is missing. */
export async function getHref(link: Locator): Promise<string> {
  const href = await link.getAttribute('href');
  if (href === null) {
    throw new Error(`Expected ${String(link)} to have an href attribute`);
  }
  return href;
}
