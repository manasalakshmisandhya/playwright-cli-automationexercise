import type { APIRequestContext } from '@playwright/test';

/**
 * Client for the site's public API (https://automationexercise.com/api_list). It only sends the
 * request and returns the parsed body; assertions stay in the specs and expected values in the
 * test data.
 *
 * The API always answers with HTTP 200. The real status is the `responseCode` field in the JSON
 * body (201, 400, 404, 405 ...), so that is what callers check.
 *
 * Paths are relative to `baseURL` from playwright.config.ts.
 */

/** Every API response carries a responseCode; the rest depends on the endpoint. */
export type ApiBody = { responseCode: number; message?: string; [key: string]: unknown };

export type Product = {
  id: number;
  name: string;
  price: string;
  brand: string;
  category: { usertype: { usertype: string }; category: string };
};

export type Brand = { id: number; brand: string };

export type ProductsBody = ApiBody & { products: Product[] };
export type BrandsBody = ApiBody & { brands: Brand[] };
export type UserBody = ApiBody & { user: Record<string, string> };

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

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';
type Fields = Record<string, string | number | boolean>;

export class ApiClient {
  constructor(private readonly request: APIRequestContext) {}

  private async send(
    method: Method,
    path: string,
    { form, params }: { form?: Fields; params?: Fields } = {},
  ): Promise<ApiBody> {
    const response = await this.request.fetch(path, { method, form, params });
    // Read the text first. When the site is overloaded or rate-limiting it can answer with an HTML
    // page, and response.json() would only say "Unexpected token '<'". Keep the status and the
    // start of the body so the failure says what really came back.
    const text = await response.text();
    try {
      return JSON.parse(text) as ApiBody;
    } catch {
      throw new Error(
        `${method} ${path} did not return JSON (HTTP ${response.status()}, ` +
          `${response.headers()['content-type'] ?? 'no content-type'}): ${text.slice(0, 200)}`,
      );
    }
  }

  // Products
  async getProducts(): Promise<ProductsBody> {
    return (await this.send('GET', '/api/productsList')) as ProductsBody;
  }

  /** The API does not allow POST here; the call exists to check the error answer. */
  async postProductsList(): Promise<ApiBody> {
    return this.send('POST', '/api/productsList');
  }

  // Brands
  async getBrands(): Promise<BrandsBody> {
    return (await this.send('GET', '/api/brandsList')) as BrandsBody;
  }

  /** The API does not allow PUT here; the call exists to check the error answer. */
  async putBrandsList(): Promise<ApiBody> {
    return this.send('PUT', '/api/brandsList');
  }

  // Search
  /** Pass no term to send the request without the `search_product` parameter. */
  async searchProducts(term?: string): Promise<ProductsBody> {
    return (await this.send('POST', '/api/searchProduct', {
      form: term === undefined ? undefined : { search_product: term },
    })) as ProductsBody;
  }

  // Login
  /** Pass no email or password to leave that parameter out. */
  async verifyLogin(email?: string, password?: string): Promise<ApiBody> {
    return this.send('POST', '/api/verifyLogin', {
      form: {
        ...(email === undefined ? {} : { email }),
        ...(password === undefined ? {} : { password }),
      },
    });
  }

  /** The API does not allow DELETE here; the call exists to check the error answer. */
  async deleteVerifyLogin(): Promise<ApiBody> {
    return this.send('DELETE', '/api/verifyLogin');
  }

  // Account
  async createUser(user: ApiUser): Promise<ApiBody> {
    return this.send('POST', '/api/createAccount', { form: user });
  }

  async updateUser(user: ApiUser): Promise<ApiBody> {
    return this.send('PUT', '/api/updateAccount', { form: user });
  }

  async getUserByEmail(email: string): Promise<UserBody> {
    return (await this.send('GET', '/api/getUserDetailByEmail', { params: { email } })) as UserBody;
  }

  /** Deletes a user. Only use it on users a test created itself, never on the shared AE_* account. */
  async deleteUser(email: string, password: string): Promise<ApiBody> {
    return this.send('DELETE', '/api/deleteAccount', { form: { email, password } });
  }
}
