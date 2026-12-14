import { randomUUID } from 'node:crypto';
import { expect } from '../../../src/fixtures';
import type { ApiUser } from '../../../src/api/ApiClient';

/**
 * Test data for the API specs: every input and every expected value lives here, so the specs hold
 * only steps and assertions.
 *
 * Products, brands and search results come from the live catalogue, which changes over time, so the
 * specs check their shape and read real values at run time instead of hard-coding them.
 */

const NOT_EMPTY = expect.stringMatching(/\S/);

// ---------------------------------------------------------------- inputs

/** 4.1 and 4.2: credentials that match no account. */
export const NO_SUCH_USER = { email: 'nobody-here@example.com', password: 'not-a-real-password' };

/** 5.5: the field the update test changes. */
export const UPDATED_CITY = 'Chennai';

/**
 * Data for a new throwaway user. The email and password are random, so parallel tests and
 * repeated runs never collide, and nothing secret is stored in the repo.
 */
export function buildUser(overrides: Partial<ApiUser> = {}): ApiUser {
  const id = randomUUID();
  return {
    name: 'Api Tester',
    email: `api-${id.slice(0, 12)}@example.com`,
    password: `Pw-${id}`,
    title: 'Mr',
    birth_date: '15',
    birth_month: 'June',
    birth_year: '1990',
    firstname: 'Api',
    lastname: 'Tester',
    company: 'Acme',
    address1: '1 Test Street',
    address2: 'Suite 2',
    country: 'India',
    zipcode: '500001',
    state: 'Telangana',
    city: 'Hyderabad',
    mobile_number: '9999999999',
    ...overrides,
  };
}

// ---------------------------------------------------------------- expected values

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

/** The full answer (responseCode + message) the API gives for each outcome. */
export const RESPONSES = {
  ok: { responseCode: 200 },
  notSupported: { responseCode: 405, message: MESSAGES.notSupported },
  searchTermMissing: { responseCode: 400, message: MESSAGES.searchTermMissing },
  loginParamMissing: { responseCode: 400, message: MESSAGES.loginParamMissing },
  userNotFound: { responseCode: 404, message: MESSAGES.userNotFound },
  userExists: { responseCode: 200, message: MESSAGES.userExists },
  userCreated: { responseCode: 201, message: MESSAGES.userCreated },
  userUpdated: { responseCode: 200, message: MESSAGES.userUpdated },
  accountDeleted: { responseCode: 200, message: MESSAGES.accountDeleted },
  emailTaken: { responseCode: 400, message: MESSAGES.emailTaken },
} as const;

/** 1.1: the shape of every product in the list. */
export const PRODUCT_SHAPE = {
  id: expect.any(Number),
  name: NOT_EMPTY,
  price: expect.stringMatching(/^Rs\. \d+$/),
  brand: NOT_EMPTY,
  category: { usertype: { usertype: NOT_EMPTY }, category: NOT_EMPTY },
};

/** 2.1: the shape of every brand in the list. */
export const BRAND_SHAPE = { id: expect.any(Number), brand: NOT_EMPTY };

/**
 * 5.4: what getUserDetailByEmail returns for a user. The API stores the same data under different
 * names (birth_date -> birth_day, firstname -> first_name, lastname -> last_name).
 */
export function expectedStoredUser(user: ApiUser) {
  return {
    name: user.name,
    email: user.email,
    title: user.title,
    birth_day: user.birth_date,
    birth_month: user.birth_month,
    birth_year: user.birth_year,
    first_name: user.firstname,
    last_name: user.lastname,
    company: user.company,
    address1: user.address1,
    address2: user.address2,
    country: user.country,
    state: user.state,
    city: user.city,
    zipcode: user.zipcode,
  };
}
