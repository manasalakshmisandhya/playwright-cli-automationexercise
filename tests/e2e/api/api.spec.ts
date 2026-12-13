import { test, expect } from '../../../src/fixtures';
import {
  apiCall,
  buildUser,
  createUser,
  deleteUser,
  getBrands,
  getProducts,
  getUserByEmail,
  searchProducts,
  updateUser,
  verifyLogin,
  type ApiUser,
} from '../../../src/utils/api';
import { MESSAGES, NO_SUCH_USER, UPDATED_CITY } from './api.data';

// These tests call the site's public API directly (no browser). The API always answers HTTP 200;
// the real status is `responseCode` in the JSON body, so that is what every test checks.
// Plan: specs/api.md. Helpers: src/utils/api.ts.

type Product = {
  id: number;
  name: string;
  price: string;
  brand: string;
  category: { usertype: { usertype: string }; category: string };
};
type Brand = { id: number; brand: string };

const NOT_EMPTY = expect.stringMatching(/\S/);

test.describe('1. Products', () => {
  test(
    '1.1 get all products returns the catalogue',
    { tag: ['@smoke', '@regression'] },
    async ({ request }) => {
      const body = await getProducts(request);
      expect(body.responseCode).toBe(200);

      const products = body.products as Product[];
      expect(products.length).toBeGreaterThan(0);
      for (const product of products) {
        expect.soft(product).toMatchObject({
          id: expect.any(Number),
          name: NOT_EMPTY,
          price: expect.stringMatching(/^Rs\. \d+$/),
          brand: NOT_EMPTY,
          category: { usertype: { usertype: NOT_EMPTY }, category: NOT_EMPTY },
        });
      }
    },
  );

  test(
    '1.2 post to products list is not supported',
    { tag: '@regression' },
    async ({ request }) => {
      const body = await apiCall(request, 'POST', '/api/productsList');

      expect(body).toMatchObject({ responseCode: 405, message: MESSAGES.notSupported });
    },
  );
});

test.describe('2. Brands', () => {
  test('2.1 get all brands returns the brand list', { tag: '@regression' }, async ({ request }) => {
    const body = await getBrands(request);
    expect(body.responseCode).toBe(200);

    const brands = body.brands as Brand[];
    expect(brands.length).toBeGreaterThan(0);
    for (const brand of brands) {
      expect.soft(brand).toMatchObject({ id: expect.any(Number), brand: NOT_EMPTY });
    }
  });

  test('2.2 put to brands list is not supported', { tag: '@regression' }, async ({ request }) => {
    const body = await apiCall(request, 'PUT', '/api/brandsList');

    expect(body).toMatchObject({ responseCode: 405, message: MESSAGES.notSupported });
  });
});

test.describe('3. Search', () => {
  test(
    '3.1 search returns the matching product',
    { tag: ['@smoke', '@regression'] },
    async ({ request }) => {
      // The term is the full name of the first product, read now so the test does not depend on
      // a fixed word in a catalogue that changes.
      const products = (await getProducts(request)).products as [Product, ...Product[]];
      expect(products.length, 'the products list must not be empty').toBeGreaterThan(0);
      const [first] = products;

      const body = await searchProducts(request, first.name);
      expect(body.responseCode).toBe(200);

      const results = body.products as Product[];
      expect(results.map((product) => product.id)).toContain(first.id);
      for (const { name } of results) {
        expect.soft(name.toLowerCase()).toContain(first.name.toLowerCase());
      }
    },
  );

  test('3.2 search without a term is rejected', { tag: '@regression' }, async ({ request }) => {
    const body = await searchProducts(request);

    expect(body).toMatchObject({ responseCode: 400, message: MESSAGES.searchTermMissing });
  });
});

test.describe('4. Verify login', () => {
  test(
    '4.1 verify login without an email is rejected',
    { tag: '@regression' },
    async ({ request }) => {
      const body = await verifyLogin(request, undefined, NO_SUCH_USER.password);

      expect(body).toMatchObject({ responseCode: 400, message: MESSAGES.loginParamMissing });
    },
  );

  test(
    '4.2 verify login with unknown details finds no user',
    { tag: '@regression' },
    async ({ request }) => {
      const body = await verifyLogin(request, NO_SUCH_USER.email, NO_SUCH_USER.password);

      expect(body).toMatchObject({ responseCode: 404, message: MESSAGES.userNotFound });
    },
  );

  test(
    '4.3 delete to verify login is not supported',
    { tag: '@regression' },
    async ({ request }) => {
      const body = await apiCall(request, 'DELETE', '/api/verifyLogin');

      expect(body).toMatchObject({ responseCode: 405, message: MESSAGES.notSupported });
    },
  );
});

test.describe('5. Account', () => {
  // Every test gets its own random user and the user is removed afterwards, so tests never share
  // data and nothing is left on the site, even when a test fails. This only ever deletes a user
  // created here, never the shared AE_* account.
  let user: ApiUser;

  test.beforeEach(() => {
    user = buildUser();
  });

  test.afterEach(async ({ request }) => {
    await deleteUser(request, user.email, user.password);
  });

  test('5.1 create account succeeds', { tag: '@regression' }, async ({ request }) => {
    const body = await createUser(request, user);

    expect(body).toMatchObject({ responseCode: 201, message: MESSAGES.userCreated });
  });

  test.describe('with an existing account', () => {
    test.beforeEach(async ({ request }) => {
      const body = await createUser(request, user);
      expect(body.responseCode).toBe(201);
    });

    test(
      '5.2 create account with an existing email is rejected',
      { tag: '@regression' },
      async ({ request }) => {
        const body = await createUser(request, user);

        expect(body).toMatchObject({ responseCode: 400, message: MESSAGES.emailTaken });
      },
    );

    test(
      '5.3 verify login finds an existing account',
      { tag: '@regression' },
      async ({ request }) => {
        const body = await verifyLogin(request, user.email, user.password);

        expect(body).toMatchObject({ responseCode: 200, message: MESSAGES.userExists });
      },
    );

    test(
      '5.4 get user details returns the stored account',
      { tag: '@regression' },
      async ({ request }) => {
        const body = await getUserByEmail(request, user.email);
        expect(body.responseCode).toBe(200);

        // The API stores the same data under different names (birth_date -> birth_day,
        // firstname -> first_name, lastname -> last_name).
        expect.soft(body.user).toMatchObject({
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
        });
      },
    );

    test(
      '5.5 update account changes the stored details',
      { tag: '@regression' },
      async ({ request }) => {
        const updated = await updateUser(request, { ...user, city: UPDATED_CITY });
        expect(updated).toMatchObject({ responseCode: 200, message: MESSAGES.userUpdated });

        const body = await getUserByEmail(request, user.email);
        expect.soft(body.user).toMatchObject({ city: UPDATED_CITY });
      },
    );

    test('5.6 delete account removes the account', { tag: '@regression' }, async ({ request }) => {
      const deleted = await deleteUser(request, user.email, user.password);
      expect(deleted).toMatchObject({ responseCode: 200, message: MESSAGES.accountDeleted });

      const login = await verifyLogin(request, user.email, user.password);
      expect.soft(login).toMatchObject({ responseCode: 404, message: MESSAGES.userNotFound });
    });
  });
});
