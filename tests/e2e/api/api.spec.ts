import { test, expect } from '../../../src/fixtures';
import type { ApiUser } from '../../../src/api/ApiClient';
import {
  BRAND_SHAPE,
  NO_SUCH_USER,
  PRODUCT_SHAPE,
  RESPONSES,
  UPDATED_CITY,
  buildUser,
  expectedStoredUser,
} from './api.data';

// These tests call the site's public API directly (no browser) through the `apiClient` fixture.
// The API always answers HTTP 200; the real status is `responseCode` in the JSON body, so that is
// what every test checks. Plan: specs/api.md. Client: src/api/ApiClient.ts.
// Inputs and expected values: api.data.ts.

test.describe('1. Products', () => {
  test(
    '1.1 get all products returns the catalogue',
    { tag: ['@smoke', '@regression'] },
    async ({ apiClient }) => {
      const body = await apiClient.getProducts();
      expect(body).toMatchObject(RESPONSES.ok);

      expect(body.products.length).toBeGreaterThan(0);
      for (const product of body.products) {
        expect.soft(product).toMatchObject(PRODUCT_SHAPE);
      }
    },
  );

  test(
    '1.2 post to products list is not supported',
    { tag: '@regression' },
    async ({ apiClient }) => {
      const body = await apiClient.postProductsList();

      expect(body).toMatchObject(RESPONSES.notSupported);
    },
  );
});

test.describe('2. Brands', () => {
  test(
    '2.1 get all brands returns the brand list',
    { tag: '@regression' },
    async ({ apiClient }) => {
      const body = await apiClient.getBrands();
      expect(body).toMatchObject(RESPONSES.ok);

      expect(body.brands.length).toBeGreaterThan(0);
      for (const brand of body.brands) {
        expect.soft(brand).toMatchObject(BRAND_SHAPE);
      }
    },
  );

  test('2.2 put to brands list is not supported', { tag: '@regression' }, async ({ apiClient }) => {
    const body = await apiClient.putBrandsList();

    expect(body).toMatchObject(RESPONSES.notSupported);
  });
});

test.describe('3. Search', () => {
  test(
    '3.1 search returns the matching product',
    { tag: ['@smoke', '@regression'] },
    async ({ apiClient }) => {
      // The term is the full name of the first product, read now so the test does not depend on
      // a fixed word in a catalogue that changes.
      const { products } = await apiClient.getProducts();
      expect(products.length, 'the products list must not be empty').toBeGreaterThan(0);
      const first = products[0]!;

      const body = await apiClient.searchProducts(first.name);
      expect(body).toMatchObject(RESPONSES.ok);

      expect(body.products.map((product) => product.id)).toContain(first.id);
      for (const { name } of body.products) {
        expect.soft(name.toLowerCase()).toContain(first.name.toLowerCase());
      }
    },
  );

  test('3.2 search without a term is rejected', { tag: '@regression' }, async ({ apiClient }) => {
    const body = await apiClient.searchProducts();

    expect(body).toMatchObject(RESPONSES.searchTermMissing);
  });
});

test.describe('4. Verify login', () => {
  test(
    '4.1 verify login without an email is rejected',
    { tag: '@regression' },
    async ({ apiClient }) => {
      const body = await apiClient.verifyLogin(undefined, NO_SUCH_USER.password);

      expect(body).toMatchObject(RESPONSES.loginParamMissing);
    },
  );

  test(
    '4.2 verify login with unknown details finds no user',
    { tag: '@regression' },
    async ({ apiClient }) => {
      const body = await apiClient.verifyLogin(NO_SUCH_USER.email, NO_SUCH_USER.password);

      expect(body).toMatchObject(RESPONSES.userNotFound);
    },
  );

  test(
    '4.3 delete to verify login is not supported',
    { tag: '@regression' },
    async ({ apiClient }) => {
      const body = await apiClient.deleteVerifyLogin();

      expect(body).toMatchObject(RESPONSES.notSupported);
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

  test.afterEach(async ({ apiClient }) => {
    await apiClient.deleteUser(user.email, user.password);
  });

  test('5.1 create account succeeds', { tag: '@regression' }, async ({ apiClient }) => {
    const body = await apiClient.createUser(user);

    expect(body).toMatchObject(RESPONSES.userCreated);
  });

  test.describe('with an existing account', () => {
    test.beforeEach(async ({ apiClient }) => {
      const body = await apiClient.createUser(user);
      expect(body).toMatchObject(RESPONSES.userCreated);
    });

    test(
      '5.2 create account with an existing email is rejected',
      { tag: '@regression' },
      async ({ apiClient }) => {
        const body = await apiClient.createUser(user);

        expect(body).toMatchObject(RESPONSES.emailTaken);
      },
    );

    test(
      '5.3 verify login finds an existing account',
      { tag: '@regression' },
      async ({ apiClient }) => {
        const body = await apiClient.verifyLogin(user.email, user.password);

        expect(body).toMatchObject(RESPONSES.userExists);
      },
    );

    test(
      '5.4 get user details returns the stored account',
      { tag: '@regression' },
      async ({ apiClient }) => {
        const body = await apiClient.getUserByEmail(user.email);
        expect(body).toMatchObject(RESPONSES.ok);

        expect.soft(body.user).toMatchObject(expectedStoredUser(user));
      },
    );

    test(
      '5.5 update account changes the stored details',
      { tag: '@regression' },
      async ({ apiClient }) => {
        const updated = await apiClient.updateUser({ ...user, city: UPDATED_CITY });
        expect(updated).toMatchObject(RESPONSES.userUpdated);

        const body = await apiClient.getUserByEmail(user.email);
        expect.soft(body.user).toMatchObject({ city: UPDATED_CITY });
      },
    );

    test(
      '5.6 delete account removes the account',
      { tag: '@regression' },
      async ({ apiClient }) => {
        const deleted = await apiClient.deleteUser(user.email, user.password);
        expect(deleted).toMatchObject(RESPONSES.accountDeleted);

        const login = await apiClient.verifyLogin(user.email, user.password);
        expect.soft(login).toMatchObject(RESPONSES.userNotFound);
      },
    );
  });
});
