/** Escapes a text so it can be used inside a regular expression as plain characters. */
export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Trims a text and collapses runs of whitespace into one space (page text often has extra spaces). */
export function normalizeSpace(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}
