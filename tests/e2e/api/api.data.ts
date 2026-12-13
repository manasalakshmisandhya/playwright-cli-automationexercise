/**
 * Test data for the API specs. Kept apart from the specs so they hold only steps and assertions.
 *
 * Products, brands and search results come from the live catalogue, which changes over time, so the
 * specs check their shape and read real values at run time instead of hard-coding them.
 */

/** 4.1 and 4.2: credentials that match no account. */
export const NO_SUCH_USER = { email: 'nobody-here@example.com', password: 'not-a-real-password' };

/** The `message` the API returns for each outcome. */
export const MESSAGES = {
  notSupported: 'This request method is not supported.',
  searchTermMissing: 'Bad request, search_product parameter is missing in POST request.',
  loginParamMissing: 'Bad request, email or password parameter is missing in POST request.',
  userNotFound: 'User not found!',
  userExists: 'User exists!',
  userCreated: 'User created!',
  userUpdated: 'User updated!',
  accountDeleted: 'Account deleted!',
  emailTaken: 'Email already exists!',
} as const;

/** 5.5: the field the update test changes. */
export const UPDATED_CITY = 'Chennai';
