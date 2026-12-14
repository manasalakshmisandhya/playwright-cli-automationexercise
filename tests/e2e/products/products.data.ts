/**
 * Test data for the products specs. Kept apart from the specs so they hold only steps and assertions.
 *
 * The catalogue changes over time. Behaviour tests therefore read categories, brands and products
 * from the page at run time. The two EXPECTED_* lists below are used only by the content tests that
 * check the lists themselves (2.3, 2.4 and 2.5); when the menu legitimately changes, only those tests
 * fail, and the lists here are what to update.
 */

/** 1.2: a term that matches no product. */
export const NO_MATCH_TERM = 'zzzzqqqq';

// Group names are capitalised on purpose: they match the accessible name and the panel id (`#Women`).
export const EXPECTED_CATEGORIES: { group: string; subCategories: string[] }[] = [
  { group: 'Women', subCategories: ['Dress', 'Tops', 'Saree'] },
  { group: 'Men', subCategories: ['Tshirts', 'Jeans'] },
  { group: 'Kids', subCategories: ['Dress', 'Tops & Shirts'] },
];

/** The brands in the sidebar, in display order. The count in brackets is not part of the name. */
export const EXPECTED_BRANDS = [
  'Polo',
  'H&M',
  'Madame',
  'Mast & Harbour',
  'Babyhug',
  'Allen Solly Junior',
  'Kookie Kids',
  'Biba',
];

/** 1.5: words that match at least one product (observed live: dress 9, top 14, jeans 3, tshirt 6, saree 3). */
export const MATCHING_TERMS = ['dress', 'top', 'jeans', 'tshirt', 'saree'];

/** 1.6: words that match no product. */
export const NO_RESULT_TERMS = [NO_MATCH_TERM, 'xylophone', '12345'];
