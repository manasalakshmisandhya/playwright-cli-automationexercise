/**
 * Test data for the login specs. Kept apart from the specs so they hold only steps and assertions.
 */

/**
 * 4.1: credentials the server must reject. None of these emails is a registered account, so a
 * failed attempt cannot lock the shared test account. Each row becomes its own test.
 */
export const REJECTED_CREDENTIALS: { label: string; email: string; password: string }[] = [
  {
    label: 'unregistered email with a plus tag',
    email: 'nobody+tag@example.com',
    password: 'Passw0rd!',
  },
  { label: 'password made only of spaces', email: 'nobody@example.com', password: '   ' },
  { label: 'very long password', email: 'nobody@example.com', password: 'a'.repeat(200) },
  {
    label: 'quote characters in the password',
    email: 'nobody@example.com',
    password: "' OR '1'='1",
  },
];
