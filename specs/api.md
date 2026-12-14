# Automation Exercise – API Test Plan

## Application Overview

The site publishes a REST API (`https://automationexercise.com/api_list`) for products, brands, search and user accounts. These tests call it directly with Playwright's `request` fixture. No browser opens, and no login is needed.

### API behaviour (observed live)

- **The HTTP status is always 200.** The real status is the `responseCode` field in the JSON body (200, 201, 400, 404, 405). Every assertion checks the body.
- Responses are JSON: `{ "responseCode": <n>, "message": "<text>" }`, or `{ "responseCode": 200, "products": [...] }`, `{ "brands": [...] }`, `{ "user": {...} }`.
- A product is `{ id, name, price: "Rs. 500", brand, category: { usertype: { usertype: "Women" }, category: "Tops" } }`.
- `getUserDetailByEmail` returns the stored fields with different names from the ones sent: `birth_day`, `first_name`, `last_name`.
- A missing parameter gives 400, an unknown user 404, an unsupported method 405.
- The brands list repeats some brand names (it lists one row per product group), so brand names are not unique.

### Notes

- **Spec file:** `tests/e2e/api/api.spec.ts`. Data and messages are in `api.data.ts`. The client is `src/api/ApiClient.ts`, used through the `apiClient` fixture.
- **Project:** these specs run only in the `api` project (no browser), not in the three browser projects.
- **Test users:** the account scenarios (section 5) create their own user with random data (`buildUser` in `api.data.ts`) and delete it afterwards, even when the test fails. They never touch the `AE_*` account. A new user is created through the API only; the UI "Delete Account" button is never used.
- **The catalogue changes**, so product and brand tests check structure and read real values at run time.
- Page objects: none. Tests call the `apiClient` fixture (`src/api/ApiClient.ts`); inputs and expected values (messages, response codes, response shapes, `buildUser`) are in `api.data.ts`.

## Test Scenarios

**Format:** each scenario is written as Given / When / Then. A Then / And step marked _(soft)_ is non-blocking (`expect.soft`); an unmarked step is a normal `expect`.

### 1. Products

#### 1.1. get-all-products-returns-the-catalogue

**Tags:** @smoke @regression

- **Given** the products API is available
- **When** a GET request is sent to `/api/productsList`
  - **Then** the responseCode is 200
  - **And** the list contains at least one product
  - **And** every product has a numeric id, a name, a price in the form `Rs. <number>`, a brand, and a category with a user type and a category name _(soft)_

#### 1.2. post-to-products-list-is-not-supported

**Tags:** @regression

- **Given** the products API is available
- **When** a POST request is sent to `/api/productsList`
  - **Then** the responseCode is 405 and the message is "This request method is not supported."

### 2. Brands

#### 2.1. get-all-brands-returns-the-brand-list

**Tags:** @regression

- **Given** the brands API is available
- **When** a GET request is sent to `/api/brandsList`
  - **Then** the responseCode is 200
  - **And** the list contains at least one brand
  - **And** every brand has a numeric id and a name _(soft)_

#### 2.2. put-to-brands-list-is-not-supported

**Tags:** @regression

- **Given** the brands API is available
- **When** a PUT request is sent to `/api/brandsList`
  - **Then** the responseCode is 405 and the message is "This request method is not supported."

### 3. Search

#### 3.1. search-returns-the-matching-product

**Tags:** @smoke @regression

**Note:** the term is the name of the first product from the products list, read at run time.

- **Given** the name of the first product is read from `/api/productsList`
- **When** a POST request with `search_product` set to that name is sent to `/api/searchProduct`
  - **Then** the responseCode is 200
  - **And** the results include that product's id
  - **And** every result name contains the term (case-insensitive) _(soft)_

#### 3.2. search-without-a-term-is-rejected

**Tags:** @regression

- **Given** the search API is available
- **When** a POST request with no `search_product` is sent to `/api/searchProduct`
  - **Then** the responseCode is 400 and the message is "Bad request, search_product parameter is missing in POST request."

### 4. Verify login

#### 4.1. verify-login-without-an-email-is-rejected

**Tags:** @regression

- **Given** the verify login API is available
- **When** a POST request with only a password is sent to `/api/verifyLogin`
  - **Then** the responseCode is 400 and the message is "Bad request, email or password parameter is missing in POST request."

#### 4.2. verify-login-with-unknown-details-finds-no-user

**Tags:** @regression

- **Given** no account exists for the email
- **When** a POST request with that email and a password is sent to `/api/verifyLogin`
  - **Then** the responseCode is 404 and the message is "User not found!"

#### 4.3. delete-to-verify-login-is-not-supported

**Tags:** @regression

- **Given** the verify login API is available
- **When** a DELETE request is sent to `/api/verifyLogin`
  - **Then** the responseCode is 405 and the message is "This request method is not supported."

### 5. Account

**Cleanup:** every scenario below deletes its user afterwards (`test.afterEach`), whether the test passed or failed.

#### 5.1. create-account-succeeds

**Tags:** @regression

- **Given** a new user with a random email
- **When** a POST request with the user's details is sent to `/api/createAccount`
  - **Then** the responseCode is 201 and the message is "User created!"

#### 5.2. create-account-with-an-existing-email-is-rejected

**Tags:** @regression

- **Given** an account exists
- **When** a POST request with the same email is sent to `/api/createAccount`
  - **Then** the responseCode is 400 and the message is "Email already exists!"

#### 5.3. verify-login-finds-an-existing-account

**Tags:** @regression

- **Given** an account exists
- **When** a POST request with its email and password is sent to `/api/verifyLogin`
  - **Then** the responseCode is 200 and the message is "User exists!"

#### 5.4. get-user-details-returns-the-stored-account

**Tags:** @regression

- **Given** an account exists
- **When** a GET request with its email is sent to `/api/getUserDetailByEmail`
  - **Then** the responseCode is 200
  - **And** the user's name, email, title, birth date, first name, last name, company, address, country, state, city and zip code match what was sent _(soft)_

#### 5.5. update-account-changes-the-stored-details

**Tags:** @regression

- **Given** an account exists
- **When** a PUT request with the city changed is sent to `/api/updateAccount`
  - **Then** the responseCode is 200 and the message is "User updated!"
- **When** the user details are fetched again
  - **Then** the city is the new value

#### 5.6. delete-account-removes-the-account

**Tags:** @regression

- **Given** an account exists
- **When** a DELETE request with its email and password is sent to `/api/deleteAccount`
  - **Then** the responseCode is 200 and the message is "Account deleted!"
- **When** verify login is called with the same details
  - **Then** the responseCode is 404 and the message is "User not found!"
