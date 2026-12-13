# Automation Exercise – Top Navigation Panel Test Plan

## Application Overview

The top navigation panel (the header menu) appears on every page of https://automationexercise.com/. Plus the site logo on the left, it holds the main menu links.

Explored live with `playwright-cli`, starting from the seed (`tests/seed.spec.ts`: logged out, on `/login`). Header options observed:

### Menu options (logged out)

| #   | Option          | `href`                                      | Opens                 | Page title after click                                  | Main heading(s)                        |
| --- | --------------- | ------------------------------------------- | --------------------- | ------------------------------------------------------- | -------------------------------------- |
| 1   | Home            | `/`                                         | `/`                   | `Automation Exercise`                                   | "AutomationExercise"                   |
| 2   | Products        | `/products`                                 | `/products`           | `Automation Exercise - All Products`                    | "All Products"                         |
| 3   | Cart            | `/view_cart`                                | `/view_cart`          | `Automation Exercise - Checkout`                        | "Subscription" (footer; cart is empty) |
| 4   | Signup / Login  | `/login`                                    | `/login`              | `Automation Exercise - Signup / Login`                  | "Login to your account"                |
| 5   | Test Cases      | `/test_cases`                               | `/test_cases`         | `Automation Practice Website for UI Testing - Test Cases` | "Test Cases"                         |
| 6   | API Testing     | `/api_list`                                 | `/api_list`           | `Automation Practice for API Testing`                   | "APIs List for practice"               |
| 7   | Video Tutorials | `https://www.youtube.com/c/AutomationExercise` | external YouTube   | `AutomationExercise - YouTube`                          | n/a (third-party site)                 |
| 8   | Contact us      | `/contact_us`                               | `/contact_us`         | `Automation Exercise - Contact Us`                      | "Contact Us"                           |

### Menu options (logged in)

Same as above except **Signup / Login** is replaced by **Logout** (`/logout`) and **Delete Account** (`/delete_account`, **never click it**), and a non-clickable "Logged in as `<NAME>`" item appears in the header. Order seen: Home, Products, Cart, Logout, Delete Account, Test Cases, API Testing, Video Tutorials, Contact us.

### Observed behaviour

- The header menu is **identical on every page** checked: `/`, `/products`, `/view_cart`, `/test_cases`, `/contact_us`, `/api_list`.
- Every menu link opens in the **same tab** (no `target` attribute), including **Video Tutorials**, which navigates the tab away to YouTube.
- The logo link (`a[href="/"]`, accessible name "Website for automation practice") goes to `https://automationexercise.com/`.
- No menu item has an `active` class on the pages checked, so **do not assert an active or highlighted state**.

### Notes and locators

- Most menu links have a leading icon glyph in their accessible name (for example `" Products"`). **`exact: true` matches nothing** for them, so match the end of the name, e.g. `getByRole('link', { name: /Products$/ })`. "Test Cases" happens to match exactly.
- The home page has a second "Test Cases" link outside the header, so **scope menu locators to the header** (`getByRole('banner')`) to avoid strict-mode errors.
- Existing page-object support: `HeaderComponent` already has `signupLoginLink`, `logoutLink`, `deleteAccountLink`, `loggedInAs`, `productsLink`. The other menu links (Home, Cart, Test Cases, API Testing, Video Tutorials, Contact us) and the logo are not defined yet: ask before adding them.
- Third-party ads and the "heavy load (queue full)" error page can occasionally interfere; navigation assertions should wait for the URL (`toHaveURL`) and the title (`toHaveTitle`), not for the `load` event.
- Credentials for the logged-in scenarios come from `AE_EMAIL`, `AE_PASSWORD`, `AE_NAME`. Each such scenario logs in on its own.

## Test Scenarios

**Files:** logged-out scenarios (1.1 and section 2) in `tests/e2e/navigation/navigation-panel.spec.ts`; logged-in scenarios (1.2 and section 3) in `tests/e2e/navigation/authenticated/navigation-panel-signed-in.spec.ts`. Those start already logged in, so 1.2 no longer logs in itself and 3.2 expects the logged-in menu. Each numbered section below becomes a nested `test.describe`; each scenario becomes one `test()` titled with its number.

**Format:** each scenario is written as Given / When / Then. Several When/Then pairs mean assertions sit between steps.

**Soft assertions:** a Then / And step marked *(soft)* is non-blocking (`expect.soft`); an unmarked step is a normal `expect` because a later step depends on it or it is the test's only check. See CLAUDE.md, Assertion rules.

### 1. Menu Options Are Present

**Seed:** `tests/seed.spec.ts` (opens `/login`, logged out, via the `loginPage` fixture)

#### 1.1. all-menu-options-visible-when-logged-out

**Tags:** @smoke @regression

- **Given** the user is logged out on `/login`
  - **Then** the header menu shows these links in this order: Home, Products, Cart, Signup / Login, Test Cases, API Testing, Video Tutorials, Contact us *(soft)*
  - **And** the **Logout** and **Delete Account** links are not present *(soft)*
  - **And** the site logo link is visible *(soft)*

#### 1.2. menu-options-visible-when-logged-in

**Tags:** @regression

**Seed note:** no logged-in seed exists yet, so this scenario starts from the logged-out seed and logs in itself.

- **Given** the user is logged in with `AE_EMAIL` / `AE_PASSWORD`
  - **Then** "Logged in as" `AE_NAME` is visible
- **When** the user views the header menu
  - **Then** it shows these links in this order: Home, Products, Cart, Logout, Delete Account, Test Cases, API Testing, Video Tutorials, Contact us *(soft)*
  - **And** the "Signup / Login" link is not present *(soft)*
  - **And** nothing is clicked on **Delete Account** (visibility only)

### 2. Menu Navigation (logged out)

All scenarios start from the seed and click one menu link, then assert the destination. They are read-only.

**Seed:** `tests/seed.spec.ts` (opens `/login`, logged out, via the `loginPage` fixture)

#### 2.1. home-opens-home-page

**Tags:** @regression

- **Given** the user is logged out on `/login`
- **When** the user clicks **Home** in the header
  - **Then** the URL is `https://automationexercise.com/` *(soft)*
  - **And** the page title is `Automation Exercise` *(soft)*

#### 2.2. products-opens-all-products-page

**Tags:** @smoke @regression

- **Given** the user is logged out on `/login`
- **When** the user clicks **Products** in the header
  - **Then** the URL is `https://automationexercise.com/products` *(soft)*
  - **And** the page title is `Automation Exercise - All Products` *(soft)*
  - **And** the heading "All Products" is visible *(soft)*

#### 2.3. cart-opens-cart-page

**Tags:** @regression

- **Given** the user is logged out on `/login`
- **When** the user clicks **Cart** in the header
  - **Then** the URL is `https://automationexercise.com/view_cart` *(soft)*
  - **And** the page title is `Automation Exercise - Checkout` *(soft)*

#### 2.4. signup-login-opens-login-page

**Tags:** @regression

- **Given** the user is logged out on the home page (`/`)
- **When** the user clicks **Signup / Login** in the header
  - **Then** the URL is `https://automationexercise.com/login` *(soft)*
  - **And** the page title is `Automation Exercise - Signup / Login` *(soft)*
  - **And** the heading "Login to your account" is visible *(soft)*

#### 2.5. test-cases-opens-test-cases-page

**Tags:** @regression

- **Given** the user is logged out on `/login`
- **When** the user clicks **Test Cases** in the header
  - **Then** the URL is `https://automationexercise.com/test_cases` *(soft)*
  - **And** the page title is `Automation Practice Website for UI Testing - Test Cases` *(soft)*
  - **And** the heading "Test Cases" is visible *(soft)*

#### 2.6. api-testing-opens-api-list-page

**Tags:** @regression

- **Given** the user is logged out on `/login`
- **When** the user clicks **API Testing** in the header
  - **Then** the URL is `https://automationexercise.com/api_list` *(soft)*
  - **And** the page title is `Automation Practice for API Testing` *(soft)*
  - **And** the heading "APIs List for practice" is visible *(soft)*

#### 2.7. contact-us-opens-contact-page

**Tags:** @regression

- **Given** the user is logged out on `/login`
- **When** the user clicks **Contact us** in the header
  - **Then** the URL is `https://automationexercise.com/contact_us` *(soft)*
  - **And** the page title is `Automation Exercise - Contact Us` *(soft)*
  - **And** the heading "Get In Touch" is visible *(soft)*

#### 2.8. video-tutorials-opens-youtube-channel

**Tags:** @regression

**Observed (recorded live):** the link has no `target`, so YouTube opens in the **same tab**. This depends on a third-party site, so assert only the URL; do not assert YouTube's page content.

- **Given** the user is logged out on `/login`
- **When** the user clicks **Video Tutorials** in the header
  - **Then** the URL is `https://www.youtube.com/c/AutomationExercise`

### 3. Logo and Header Consistency

**Seed:** `tests/seed.spec.ts` (opens `/login`, logged out, via the `loginPage` fixture)

#### 3.1. logo-click-returns-to-home-page

**Tags:** @regression

- **Given** the user is logged out on the Products page
- **When** the user clicks the site logo ("Website for automation practice")
  - **Then** the URL is `https://automationexercise.com/`

#### 3.2. header-menu-is-the-same-on-every-page

**Tags:** @regression

**Observed (recorded live):** the same eight options appear in the same order on `/`, `/products`, `/view_cart`, `/test_cases`, `/contact_us` and `/api_list`.

- **Given** the user is logged out
- **When** the user opens each of the pages `/`, `/products`, `/view_cart`, `/test_cases`, `/contact_us`, `/api_list`
  - **Then** on every page the header menu shows: Home, Products, Cart, Signup / Login, Test Cases, API Testing, Video Tutorials, Contact us, in that order *(soft)*
