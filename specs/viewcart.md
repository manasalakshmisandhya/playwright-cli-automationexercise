# Automation Exercise – View Cart Test Plan

## Application Overview

`https://automationexercise.com/view_cart` ("Shopping Cart") lists the products the user added to the cart, with a per-line price, quantity and total, a remove control and a **Proceed To Checkout** button. Reachable from the header **Cart** link. A visitor can add to the cart **without logging in** (guest cart); checkout needs an account.

Explored live with `playwright-cli`: first from a logged-out browser equivalent to the seed (`tests/seed.spec.ts`: logged out, on `/login`; the debug-attach session dropped between commands, so a fresh `playwright-cli open` was used instead), then logged in to see checkout and what happens to a guest cart on login. Products were added from `/products`.

**Where the scenarios run:** each cart test signs in as its own new user (the `cartUser` fixture creates it through the API and deletes it afterwards), so the cart starts empty and tests never share a cart. The file lives in `authenticated/` but starts logged out. Only the guest checkout modal (section 4) runs without signing in; 6.1 starts as a guest and signs in as the new user during the test.

### Page structure (observed live)

| Area           | What it contains                                                                                                                                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Page           | URL `/view_cart`, title `Automation Exercise - Checkout` (the title says Checkout even for the cart), breadcrumb **Home** > **Shopping Cart**                                                                             |
| Empty state    | Text "Cart is empty! Click **here** to buy products." The **here** link goes to `/products`. No table, no checkout button                                                                                                 |
| Cart table     | Header cells: Item, Description, Price, Quantity, Total, (blank). One row per distinct product                                                                                                                           |
| Cart row       | Image, name as a link (`/product_details/<id>`, e.g. `Blue Top` -> `/product_details/1`) with category below (`Women > Tops`), price `Rs. <n>`, quantity shown as a button, line total `Rs. <n>`, a remove icon (×)        |
| Checkout       | **Proceed To Checkout** button (an `<a>` with no `href`, so it is not a link role)                                                                                                                                       |
| Checkout modal | Logged out only: dialog "Checkout" with "Register / Login account to proceed on checkout.", a **Register / Login** link (`/login`) and a **Continue On Cart** button                                                       |
| Subscription   | Footer textbox "Your email address" + icon-only button; success text "You have been successfully subscribed!"                                                                                                              |

### Observed behaviour

- **Empty cart:** "Cart is empty! Click here to buy products." is shown. A fresh browser always starts with an empty guest cart.
- **Two different products** (`Blue Top` `Rs. 500` and `Men Tshirt` `Rs. 400`, both added from the list): two rows, each quantity 1 and total equal to its price. Men Tshirt category is `Men > Tshirts`.
- **Same product added twice**: one row, quantity 2, total `Rs. 1000` (price x quantity). It does not create a second row.
- **Persistence:** reloading `/view_cart` keeps the rows.
- **Remove** (× icon): the row is removed immediately without a confirmation; removing the last row switches to the empty state.
- **Proceed To Checkout, logged out:** opens the Checkout modal; **Register / Login** goes to `/login`; **Continue On Cart** closes the modal and stays on `/view_cart`.
- **Proceed To Checkout, logged in:** goes to `/checkout`, title `Automation Exercise - Checkout`, with the headings "Address Details", "YOUR DELIVERY ADDRESS", "YOUR BILLING ADDRESS" and "Review Your Order", and the cart product listed. Placing the order is out of scope.
- **Guest cart on login:** a product added as a guest (`Men Tshirt`) was still in the cart after logging in, with quantity 1. Only checked when the account's cart was empty; what happens when the account already holds products is **not verified**.
- **Subscription** (footer): a valid email shows "You have been successfully subscribed!".

### Notes and locators

- Adding goes through the Products page (hover the card, click **Add to cart**, then **View Cart** or **Continue Shopping** in the "Added!" modal), as in `specs/productspage.md` scenario 6.1. It is setup here, not the behaviour under test. Keep it in one page-object helper (e.g. adding the product at a given position); ask before adding it.
- **Remove** icon: `<a class="cart_quantity_delete" data-product-id="1">` with no accessible name and no `data-qa`. **Approved by the user:** CSS is allowed whenever no built-in locator (role, label, placeholder, test id, text) works; add a code comment explaining why.
- **Proceed To Checkout** is an `<a>` without `href`: use `getByText('Proceed To Checkout')` (static UI text) rather than a link role.
- The quantity is a `button` whose name is the number (`1`), not an input.
- Existing `CartPage` has `itemRows`, `item.description/price/quantity/total`. Not yet present: empty-state message, remove control, checkout button, checkout modal, subscription. Ask before extending it.
- **Logged-in tests share one account** (and one server-side cart). Section 6 therefore (a) empties the cart before and after each test, even on failure (one page-object helper such as `clearCart()`, ask before adding it), and (b) runs serially with `test.describe.configure({ mode: 'serial' })` at the top of its file because `playwright.config.ts` has `fullyParallel: true`. `playwright.config.ts` is not changed. Caveat: in serial mode one failure skips the rest of the file; a retry reruns the whole file and starts clean. Never click **Delete Account**.
- **Wait for `load` before clicking Proceed To Checkout or a remove icon.** The site binds those click handlers only after the page has fully loaded; an earlier click does nothing (no modal, no removal). Found while running the tests; handled in `CartPage.proceedToCheckout()` and `CartPage.removeItem()`.
- **Guest and account carts add up on login:** if the account's cart already holds the same product, the quantity becomes 2 (seen when a failed run left an item behind). 6.1 therefore signs in as a brand-new user, whose cart is empty.
- Third-party ads and the "heavy load (queue full)" error page can interfere; assert on URLs, titles and elements, not on the `load` event.

## Test Scenarios

**Files:**

- Sections 1, 2, 3, 5 and 6 (each test signs in as its own new user from the `cartUser` fixture, so they run in parallel): `tests/e2e/cart/authenticated/cart.spec.ts`, test data in `tests/e2e/cart/cart.data.ts`. This file also holds the Products plan scenario 6.1 (add to cart from the list), because it changes the same cart.
- Section 4 (logged out, project `chromium`): `tests/e2e/cart/cart-guest.spec.ts`.

Each numbered section below becomes a nested `test.describe`; each scenario becomes one `test()` titled with its number.

**Format:** each scenario is written as Given / When / Then. Several When/Then pairs mean the assertions sit between steps.

**Soft assertions:** a Then / And step marked *(soft)* is non-blocking: it is written with `expect.soft`, so a failure is reported but the test keeps running and all failing checks show up together. A step without the mark is blocking (a normal `expect`), because a later step depends on it (for example a row count before a reload, remove or checkout click) or it is the only check of the test. Mark a step soft only when it is independent of the steps after it.

**Seed:** `tests/seed.spec.ts` (opens `/login`, logged out) is the exploration start. The generated tests start logged in (sections 1, 2, 3, 5, 6.2), as a guest (section 4) or as a guest who then logs in (6.1).

**Not planned here:** "a product added from the Products list appears in the cart with name, price, quantity 1 and total" is already covered by `specs/productspage.md` scenario 6.1 (the test titled `Products 6.1 ...` in `tests/e2e/cart/authenticated/cart.spec.ts`). The scenarios below use Add to cart only as setup and assert only on the cart.

### 1. Cart Contents

The cart is a fresh, empty guest cart in each test.

#### 1.1. added-products-are-listed-in-the-cart

**Tags:** @regression

**Note:** the products are picked by position (first, second), not by name. Each name and price is read from its card **before** it is added and kept in a list (`{ name, price }`). The cart is then checked against that list, not against hardcoded names.

- **Given** the user is on the Products page
- **And** the user reads the name and price of the first product and saves them in the list
- **And** the user adds the first product to the cart and clicks **Continue Shopping**
- **And** the user reads the name and price of the second product and saves them in the list
- **And** the user adds the second product to the cart
- **When** the user opens the Cart from the header
  - **Then** the URL is `https://automationexercise.com/view_cart` *(soft)*
  - **And** the page title is `Automation Exercise - Checkout` *(soft)*
  - **And** the cart contains as many rows as saved products (2)
  - **And** for every saved product, exactly one cart row contains its name *(soft)*
  - **And** that row shows the saved unit price, a category, quantity 1 and a total equal to the price *(soft)*

#### 1.2. adding-the-same-product-twice-increases-the-quantity

**Tags:** @smoke @regression

- **Given** the user has added the first product to the cart twice (clicking **Continue Shopping** in between)
- **When** the user opens the Cart from the header
  - **Then** the cart contains one row, not two
  - **And** the quantity is 2 *(soft)*
  - **And** the total equals the saved unit price multiplied by 2 (`Rs. 1000` observed) *(soft)*

#### 1.3. cart-keeps-its-items-after-reload

**Tags:** @regression

- **Given** the user has added the first product to the cart and is on the Cart page
- **When** the user reloads the page
  - **Then** the cart still contains one row
  - **And** that row has the same quantity and total as before *(soft)*

#### 1.4. product-name-opens-the-product-details

**Tags:** @regression

- **Given** the cart contains the first product (name saved before adding; `Blue Top` observed)
- **When** the user clicks the product name in the cart row
  - **Then** the URL is `https://automationexercise.com/product_details/1` *(soft)*
  - **And** the page title is `Automation Exercise - Product Details` *(soft)*

### 2. Empty Cart

#### 2.1. empty-cart-shows-a-message-and-a-link-to-products

**Tags:** @regression

- **Given** the user has not added any product
- **When** the user opens the Cart from the header
  - **Then** the message "Cart is empty!" is visible *(soft)*
  - **And** no product rows are listed *(soft)*
  - **And** **Proceed To Checkout** is not present *(soft)*
- **When** the user clicks the **here** link
  - **Then** the URL is `https://automationexercise.com/products`

### 3. Remove Items

#### 3.1. removing-a-product-updates-the-cart

**Tags:** @regression

**Locator note:** the remove icon has no accessible name; use the approved CSS fallback (see Notes).

- **Given** the cart contains two products (first and second, names saved before adding)
- **When** the user removes the first product with its × icon
  - **Then** the cart contains one row *(soft)*
  - **And** the remaining row is the second product *(soft)*
  - **And** the removed product's name is no longer listed *(soft)*

#### 3.2. removing-the-last-product-shows-the-empty-cart

**Tags:** @regression

- **Given** the cart contains one product
- **When** the user removes it with its × icon
  - **Then** the message "Cart is empty!" is visible *(soft)*
  - **And** no product rows are listed *(soft)*
  - **And** the URL stays `https://automationexercise.com/view_cart` *(soft)*

### 4. Checkout as a Guest

#### 4.1. guest-checkout-asks-the-user-to-register-or-log-in

**Tags:** @regression

- **Given** the user is logged out and the cart contains one product
- **When** the user clicks **Proceed To Checkout**
  - **Then** a modal titled "Checkout" is visible *(soft)*
  - **And** it says "Register / Login account to proceed on checkout." *(soft)*
  - **And** it offers a **Register / Login** link and a **Continue On Cart** button *(soft)*
- **When** the user clicks **Continue On Cart**
  - **Then** the modal is closed *(soft)*
  - **And** the URL stays `https://automationexercise.com/view_cart` *(soft)*
  - **And** the cart row is still listed *(soft)*

#### 4.2. checkout-modal-register-login-link-opens-the-login-page

**Tags:** @regression

- **Given** the user is logged out, the cart contains one product and the **Checkout** modal is open
- **When** the user clicks **Register / Login**
  - **Then** the URL is `https://automationexercise.com/login` *(soft)*
  - **And** the heading "Login to your account" is visible *(soft)*

### 5. Subscription

#### 5.1. footer-subscription-confirms-a-valid-email

**Tags:** @regression

- **Given** the user is on the Cart page
- **When** the user enters a valid email address into "Your email address" and clicks the subscribe button
  - **Then** the message "You have been successfully subscribed!" is visible

### 6. Signed-in Cart

**Setup and cleanup (every scenario here):** the shared account's cart is emptied before the test and again after it, even when the test fails. The file runs serially. See Notes.

#### 6.1. guest-cart-items-stay-after-login

**Tags:** @regression

**Note:** the file is under `authenticated/`, which starts logged in. This scenario needs a guest, so it clears the storage state for itself (`test.use({ storageState: { cookies: [], origins: [] } })` on its describe) and logs in through `loginPage.login(email, password)`. The case where the account's cart already holds products is not verified; the cart is empty at the start, so only the simple case is covered.

- **Given** the user is logged out and the account's cart is empty
- **And** the user adds the first product to the cart as a guest (name saved before adding)
- **When** the user logs in with the test account and opens the Cart from the header
  - **Then** the cart contains one row
  - **And** that row has the saved product name, quantity 1 and a total equal to its price *(soft)*

#### 6.2. proceed-to-checkout-opens-the-checkout-page

**Tags:** @regression

**Note:** stop at the checkout page. Do not place the order.

- **Given** the user is logged in and the cart contains the first product (name saved before adding)
- **When** the user clicks **Proceed To Checkout**
  - **Then** the URL is `https://automationexercise.com/checkout`
  - **And** the page title is `Automation Exercise - Checkout` *(soft)*
  - **And** the headings "Address Details" and "Review Your Order" are visible *(soft)*
  - **And** the saved product name is listed in the order review *(soft)*
