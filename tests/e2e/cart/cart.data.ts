/** Test data for tests/e2e/cart/cart.spec.ts (logged out). */
export const cartData = {
  /** Any well-formed address; the footer form only shows a confirmation. */
  subscriptionEmail: 'cart.subscriber@example.com',
  subscriptionSuccess: 'You have been successfully subscribed!',
};

/** Turns a price such as "Rs. 500" into 500. */
export function priceToNumber(price: string): number {
  return Number(price.replace(/\D/g, ''));
}
