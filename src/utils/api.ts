import { randomUUID } from 'node:crypto';
import type { APIRequestContext } from '@playwright/test';

/**
 * Helpers for the site's public API (https://automationexercise.com/api_list). They only send the
 * request and return the parsed body; assertions stay in the specs.
 *
 * The API always answers with HTTP 200. The real status is the `responseCode` field in the JSON
 * body (201, 400, 404, 405 ...), so that is what callers check.
 *
 * Paths are relative to `baseURL` from playwright.config.ts.
 */

/** Every API response carries a responseCode; the rest depends on the endpoint. */
export type ApiBody = { responseCode: number; message?: string; [key: string]: unknown };

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';
type Fields = Record<string, string | number | boolean>;

/** The fields createAccount and updateAccount take. */
export type ApiUser = {
  name: string;
  email: string;
  password: string;
  title: string;
  birth_date: string;
  birth_month: string;
  birth_year: string;
  firstname: string;
  lastname: string;
  company: string;
  address1: string;
  address2: string;
  country: string;
  zipcode: string;
  state: string;
  city: string;
  mobile_number: string;
};

/**
 * Sends one request. `form` becomes the urlencoded body; `params` the query string.
 * Use it directly for calls with no wrapper below (for example an unsupported method).
 */
export async function apiCall(
  request: APIRequestContext,
  method: Method,
  path: string,
  { form, params }: { form?: Fields; params?: Fields } = {},
): Promise<ApiBody> {
  const response = await request.fetch(path, { method, form, params });
  return (await response.json()) as ApiBody;
}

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

export const getProducts = (request: APIRequestContext) =>
  apiCall(request, 'GET', '/api/productsList');

export const getBrands = (request: APIRequestContext) => apiCall(request, 'GET', '/api/brandsList');

/** Pass no term to send the request without the `search_product` parameter. */
export const searchProducts = (request: APIRequestContext, term?: string) =>
  apiCall(request, 'POST', '/api/searchProduct', {
    form: term === undefined ? undefined : { search_product: term },
  });

/** Pass no email or password to leave that parameter out. */
export const verifyLogin = (request: APIRequestContext, email?: string, password?: string) =>
  apiCall(request, 'POST', '/api/verifyLogin', {
    form: {
      ...(email === undefined ? {} : { email }),
      ...(password === undefined ? {} : { password }),
    },
  });

export const createUser = (request: APIRequestContext, user: ApiUser) =>
  apiCall(request, 'POST', '/api/createAccount', { form: user });

export const updateUser = (request: APIRequestContext, user: ApiUser) =>
  apiCall(request, 'PUT', '/api/updateAccount', { form: user });

export const getUserByEmail = (request: APIRequestContext, email: string) =>
  apiCall(request, 'GET', '/api/getUserDetailByEmail', { params: { email } });

/** Deletes a user. Only use it on users a test created itself, never on the shared AE_* account. */
export const deleteUser = (request: APIRequestContext, email: string, password: string) =>
  apiCall(request, 'DELETE', '/api/deleteAccount', { form: { email, password } });
