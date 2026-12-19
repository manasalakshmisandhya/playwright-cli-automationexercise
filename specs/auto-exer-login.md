# Automation Exercise – Login Test Plan

## Application Overview

https://automationexercise.com/ is an e-commerce practice site. Login lives at `/login` (header link **Signup / Login**). The page shows two side-by-side forms: **Login to your account** (this plan) and **New User Signup!** (out of scope).

### Login form (observed live through the seed + `playwright-cli attach`)

| Element             | Locator                                                                                                                                                                                                | Notes                                                                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Email field         | `getByTestId('login-email')`                                                                                                                                                                           | `type=email`, `required`. Labelled "Email Address". The Signup form has a second "Email Address" box, so do not use the bare role locator. |
| Password field      | `getByTestId('login-password')`                                                                                                                                                                        | `type=password`, `required`                                                                                                                |
| Login button        | `getByTestId('login-button')`                                                                                                                                                                          | `type=submit`                                                                                                                              |
| Server error        | `getByText('Your email or password is incorrect!')`                                                                                                                                                    | rendered in the login form, above the button                                                                                               |
| Logged-in banner    | `getByText(/Logged in as/)` is **not** reliable; use `getByRole('listitem').filter({ hasText: /Logged in as/ })` (the `<a>` has no `href`, so it is not a link role; see `HeaderComponent.loggedInAs`) | markup: `<a><i class="fa fa-user"></i> Logged in as <b>NAME</b></a>`                                                                       |
| Logout link         | `getByRole('link', { name: 'Logout' })`                                                                                                                                                                | `href=/logout`                                                                                                                             |
| Delete Account link | `getByRole('link', { name: 'Delete Account' })`                                                                                                                                                        | `href=/delete_account`. **Never click it.**                                                                                                |

### Observed behaviour

- **Valid login** → redirected to `https://automationexercise.com/`. Header shows `Logged in as <b>NAME</b>`, **Logout**, **Delete Account**, and the "Signup / Login" link is gone.
- **Logout** → redirected to `https://automationexercise.com/login`. "Signup / Login" and "Login to your account" are back; Logout, Delete Account and the banner are gone.
- **Empty email, empty password, both empty** → browser validation blocks submission. URL stays `/login`, no server error text, the first invalid field is focused with `validationMessage` = `Please fill out this field.`
- **`foo` / `bar`** → blocked by `type=email` validation: `Please include an '@' in the email address. 'foo' is missing an '@'.` The form is not submitted.
- **`foo@bar.com` / `bar`** → submitted; page stays on `/login` and shows `Your email or password is incorrect!`.

### Notes and deviations

- Login uses **email + password**; there is no username. `$username` in the banner is the **Name** chosen at signup (for the test account it is rendered as `reva`, so assert against `AE_NAME`, not a hard-coded value).
- Credentials: tests read `AE_EMAIL`, `AE_PASSWORD`, `AE_NAME` from the environment. No real values are stored in this repo.
- `validationMessage` wording differs per browser for a malformed email (the "empty field" text is the same everywhere); assert on the `:invalid` state there.
- Ref ids (`e44`...) change after the page re-renders (ad frames), so use `data-qa` locators or roles, not refs.
- Console shows third-party/ad errors on every page; never assert on an empty console.

## Test Scenarios

**File (all scenarios):** `tests/e2e/login/login.spec.ts`. Each numbered section below becomes a nested `test.describe`; each scenario becomes one `test()` titled with its number.

**Account:** scenarios that log in use the registered account from `AE_EMAIL`, `AE_PASSWORD`, `AE_NAME`. Each such scenario is independent and logs in on its own.

**Format:** each scenario is written as Given / When / Then. Several When/Then pairs mean the assertions sit between steps.

### 1. Valid Login and Logout

**Seed:** `tests/seed.spec.ts` (opens `/login`, logged out, via the `loginPage` fixture)

#### 1.1. valid-login-shows-logged-in-state

**Tags:** @smoke @regression

- **Given** the user is logged out on `/login`
  - **Then** the heading "Login to your account" is visible
  - **And** the header shows the "Signup / Login" link
- **When** the user types `AE_EMAIL` into the login Email Address field
  - **Then** the field has the typed value
- **When** the user types `AE_PASSWORD` into the login Password field
  - **Then** the field is masked (`type=password`)
- **When** the user clicks **Login**
  - **Then** the URL is `https://automationexercise.com/`
  - **And** the header shows "Logged in as" followed by `AE_NAME`
  - **And** the **Logout** link is visible
  - **And** the **Delete Account** link is visible (visibility only; do not click)
  - **And** the "Signup / Login" link is not present

#### 1.2. logout-navigates-to-login-page

**Tags:** @smoke @regression

- **Given** the user is logged in with `AE_EMAIL` / `AE_PASSWORD`
  - **Then** "Logged in as" `AE_NAME` is visible
- **When** the user clicks **Logout** in the header
  - **Then** the URL is `https://automationexercise.com/login`
  - **And** the heading "Login to your account" is visible
  - **And** the "Signup / Login" link is visible again
  - **And** the Logout link, the Delete Account link and the "Logged in as" banner are not present

### 2. Login Validation and Failures

**Seed:** `tests/seed.spec.ts` (opens `/login`, logged out, via the `loginPage` fixture)

All scenarios in this section are read-only: no real credentials are submitted.

#### 2.1. login-with-empty-email

**Tags:** @regression

- **Given** the user is logged out on `/login` with the Email Address empty
  - **Then** the email field is empty
- **When** the user types any password (e.g. `not-a-real-password`) into Password and clicks **Login**
  - **Then** the URL stays `/login`
  - **And** the email field is focused and invalid, with `validationMessage` `Please fill out this field.`
  - **And** "Your email or password is incorrect!" is not shown
  - **And** there is no "Logged in as" banner

#### 2.2. login-with-empty-password

**Tags:** @regression

- **Given** the user is logged out on `/login`
- **When** the user types a well-formed email (e.g. `valid@example.com`) into Email Address, leaves Password empty and clicks **Login**
  - **Then** the URL stays `/login`
  - **And** the password field is focused and invalid, with `validationMessage` `Please fill out this field.`
  - **And** "Your email or password is incorrect!" is not shown
  - **And** there is no "Logged in as" banner

#### 2.3. login-with-both-fields-empty

**Tags:** @regression

- **Given** the user is logged out on `/login`
- **When** the user clicks **Login** without typing anything
  - **Then** the URL stays `/login`
  - **And** the email field (the first invalid field) is focused with `Please fill out this field.`
  - **And** no server error text is shown

#### 2.4. login-with-malformed-email-foo-bar

**Tags:** @regression

- **Given** the user is logged out on `/login`
- **When** the user types `foo` into Email Address and `bar` into Password and clicks **Login**
  - **Then** the URL stays `/login`
  - **And** the email field is invalid (`:invalid`). The message text is not checked: Chromium says `Please include an '@' in the email address`, Firefox says `Please enter an email address.`
  - **And** the form was not submitted: no "Your email or password is incorrect!" and no banner

#### 2.5. login-with-unknown-email-and-wrong-password

**Tags:** @regression

**Precondition:** `foo@bar.com` is not a registered account.

- **Given** the user is logged out on `/login`
- **When** the user types `foo@bar.com` into Email Address and `bar` into Password and clicks **Login**
  - **Then** the URL stays `/login`
  - **And** "Your email or password is incorrect!" is visible in the login form
  - **And** there is no "Logged in as" banner and no Logout link

### 3. Edge Cases

**Seed:** `tests/seed.spec.ts` (opens `/login`, logged out, via the `loginPage` fixture)

3.1 has not been observed yet (verify it before generating). 3.2 to 3.6 were recorded live and the observed behaviour is stated in each scenario. 3.3 is a known bug.

#### 3.1. valid-email-with-wrong-password

**Tags:** @regression

**Note:** repeated failures on a real account may trigger rate limiting; keep it to one attempt.

- **Given** the user is logged out on `/login`
- **When** the user types `AE_EMAIL` and a wrong password and clicks **Login**
  - **Then** "Your email or password is incorrect!" is visible
  - **And** the URL stays `/login`
  - **And** there is no banner

#### 3.2. login-with-surrounding-whitespace-in-email

**Tags:** @regression

**Observed (recorded live):** login succeeds. The email field is `type=email`, and Chromium strips leading and trailing spaces from such fields, so the server receives the trimmed address.

- **Given** the user is logged out on `/login`
- **When** the user types ` AE_EMAIL ` (leading and trailing space) into Email Address and `AE_PASSWORD` into Password and clicks **Login**
  - **Then** the URL is `https://automationexercise.com/`
  - **And** "Logged in as" `AE_NAME` is visible
  - **And** the **Logout** link is visible
  - **And** "Your email or password is incorrect!" is not shown

#### 3.3. email-case-insensitivity (KNOWN BUG)

**Tags:** @regression

**Status:** KNOWN BUG **AE-101** (dummy ticket ID). The expected behaviour fails on the live site. The test asserts the expected behaviour and is **left failing**: never mask it with `test.fail()`, `skip` or `fixme`. It carries an `issue` annotation with the ticket ID (`annotation: { type: 'issue', description: 'AE-101: ...' }`) so the report links the failure to the bug. It goes green by itself once the bug is fixed.

**Expected:** email addresses are treated case-insensitively, so logging in with the registered email typed in upper case and the correct password succeeds.

**Actual (recorded live):** login is rejected with "Your email or password is incorrect!" and the URL stays `/login`. Nothing on `/login` documents email case rules (no help text, and the input has no `pattern` or `title`).

- **Given** the user is logged out on `/login`
- **When** the user types `AE_EMAIL` in upper case into Email Address and the correct `AE_PASSWORD` into Password and clicks **Login**
  - **Then** the URL is `https://automationexercise.com/`
  - **And** "Logged in as" `AE_NAME` is visible
  - **And** the **Logout** link is visible
  - **And** "Your email or password is incorrect!" is not shown

#### 3.4. session-persists-after-reload

**Tags:** @regression

**Observed (recorded live):** the session survives a reload and navigation to another page.

- **Given** the user is logged in with `AE_EMAIL` / `AE_PASSWORD`
  - **Then** "Logged in as" `AE_NAME` is visible
- **When** the user reloads the page
  - **Then** the URL is still `https://automationexercise.com/`
  - **And** "Logged in as" `AE_NAME` is visible
  - **And** the **Logout** link is visible
  - **And** the "Signup / Login" link is not present
- **When** the user opens `/products`
  - **Then** "Logged in as" `AE_NAME` is still visible

#### 3.5. back-after-logout-does-not-restore-session

**Tags:** @regression

**Observed (recorded live):** after logging out and pressing Back, the browser returns to `https://automationexercise.com/` (the page before logout) and the header shows the logged-out state. Visiting `/checkout` and `/payment` while logged out loads without redirect and the header stays logged out; what those pages show in the body has not been recorded, so no assertion is made about them.

- **Given** the user is logged in with `AE_EMAIL` / `AE_PASSWORD`
  - **Then** "Logged in as" `AE_NAME` is visible
- **When** the user clicks **Logout** in the header
  - **Then** the URL is `https://automationexercise.com/login`
- **When** the user presses the browser **Back** button
  - **Then** the URL is `https://automationexercise.com/`
  - **And** the "Logged in as" banner is not present
  - **And** the **Logout** link is not present
  - **And** the "Signup / Login" link is visible

#### 3.6. visiting-login-while-already-logged-in

**Tags:** @regression

**Observed (recorded live):** opening `/login` while logged in does not show the login form. The server redirects to `https://automationexercise.com/` (HTTP 200 on the final page); the header still shows **Logout** and "Logged in as <NAME>", and "Signup / Login" is absent.

- **Given** the user is logged in with `AE_EMAIL` / `AE_PASSWORD`
  - **Then** "Logged in as" `AE_NAME` is visible
- **When** the user opens `/login` directly (`page.goto('/login')`)
  - **Then** the URL is `https://automationexercise.com/` (redirected away from `/login`)
  - **And** the heading "Login to your account" is not present
  - **And** the heading "New User Signup!" is not present
  - **And** the **Logout** link is visible
  - **And** "Logged in as" `AE_NAME` is visible
  - **And** the "Signup / Login" link is not present

### 4. Rejected Credentials (data-driven)

**Seed:** `tests/seed.spec.ts` (opens `/login`, logged out, via the `loginPage` fixture)

**Data:** `tests/e2e/login/login.data.ts` (`REJECTED_CREDENTIALS`). One test is generated per row. None of the emails is a registered account, so the shared test account cannot be locked.

#### 4.1. rejected-credentials-show-an-error

**Tags:** @regression

| Row | Email | Password |
| --- | --- | --- |
| unregistered email with a plus tag | `nobody+tag@example.com` | `Passw0rd!` |
| password made only of spaces | `nobody@example.com` | three spaces |
| very long password | `nobody@example.com` | 200 characters |
| quote characters in the password | `nobody@example.com` | `' OR '1'='1` |

- **Given** the user is logged out on `/login`
- **When** the user logs in with the email and password of the row
  - **Then** the URL stays `/login`
  - **And** "Your email or password is incorrect!" is visible
  - **And** there is no "Logged in as" banner and no Logout link
