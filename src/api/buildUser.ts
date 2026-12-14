import { randomUUID } from 'node:crypto';
import type { ApiUser } from './ApiClient';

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
