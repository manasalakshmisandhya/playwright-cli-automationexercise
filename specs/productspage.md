
 # Automation Exercise – Products Page Test Plan

## Application Overview

`https://automationexercise.com/products` ("All Products") lists the shop's catalogue. Reachable from the header **Products** link. Explored live with `playwright-cli`, starting from the seed (`tests/seed.spec.ts`: logged out, on `/login`), then opening Products from the header.

### Page structure (observed live)

| Area                | What it contains                                                                                                                                                                                                                                         |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Page                | URL `/products`, title `Automation Exercise - All Products`, heading "All Products"                                                                                                                                                                       |
| Search              | Textbox "Search Product" plus an icon-only search button (`#submit_search`, no accessible name)                                                                                                                                                           |
| Product cards       | **34** cards. Each has a name, a price in the form `Rs. <number>`, an image, a **View Product** link (`/product_details/<id>`) and an **Add to cart** control (two per card: one in the card, one in the hover overlay)                                    |
| Category sidebar    | Heading "Category" with three collapsible groups: **Women** (Dress `/category_products/1`, Tops `/category_products/2`, Saree `/category_products/7`), **Men**, **Kids**. 7 sub-category links exist in the DOM                                          |
| Brands sidebar      | Heading "Brands" with 8 brands, each shown as `(<count>)<name>`: (6) Polo, (5) H&M, (5) Madame, (3) Mast & Harbour, (4) Babyhug, (3) Allen Solly Junior, (3) Kookie Kids, (5) Biba. Links go to `/brand_products/<name>`. The counts add up to the 34 products |

### Observed behaviour

- **View Product** (first card, "Blue Top"): opens `/product_details/1`, title `Automation Exercise - Product Details`. The details show name "Blue Top", `Rs. 500`, `Category: Women > Tops`, `Availability: In Stock`, `Condition: New`, `Brand: Polo`.
- **Category** Women → Dress: URL `/category_products/1`, title `Automation Exercise - Dress Products`, heading "Women - Dress Products", 3 products.
- **Brand** Polo: URL `/brand_products/Polo`, title `Automation Exercise - Polo Products`, heading "Brand - Polo Products", 6 products (matches the "(6)" count).
- **Search** `T-shirt`: URL `/products?search=T-shirt`, heading "Searched Products", 3 results. `Jeans` and `Saree` return 3 results each, all names containing the term. `zzzzqqqq` returns 0 results (heading still "Searched Products").
- **Search is case-insensitive:** `JEANS` returns the same 3 results as `Jeans`.
- **Empty search** (click the search button with the box empty): URL `/products?search=`, heading stays "All Products", all 34 products shown.
- **Add to cart** (logged out, hover the first card, click Add to cart): a modal titled **Added!** appears with "Your product has been added to cart." and the buttons **View Cart** and **Continue Shopping**. **Continue Shopping** closes the modal and stays on `/products`. The cart (`/view_cart`) then has one row: `Blue Top`, `Women > Tops`, `Rs. 500`, quantity 1, total `Rs. 500`.

### Notes and locators

- **The catalogue changes** (products, categories and brands are added and removed), so behaviour tests never hard-code them. The search term is the name of the first product read from the page; categories, sub-categories and brands are read from the sidebar at run time and every one of them is exercised in a loop. Only the content tests 2.3, 2.4 and 2.5 compare against an expected list (`products.data.ts`); when the menu legitimately changes, only those fail and that file is what to update.
- A loop inside one test reports every failing item (a `test.step` per item with soft assertions) and needs `test.slow()` because it visits one page per item. Each loop first asserts that the list is not empty, so an empty sidebar cannot pass by doing nothing.
- The search matches more than the name for short words (`Dress`, `Top`, `Tshirt` return products whose names do not contain the word), which is another reason to search for a full product name.
- The **Add to cart** control has no `href`, so it is **not** a link role (`getByRole('link', { name: 'Add to cart' })` finds 0). It sits in a hover overlay: hover the card first.
- The header and the product-card headings are all `h2`, and every price is an `h2` too, so do not count headings to count products. Product names are in `.productinfo p`.
- Category groups are collapsible: click the group name (Women, Men, Kids) before using its sub-categories. Verified live: the sub-categories are in the DOM but hidden until the group is clicked (Dress is not visible before clicking Women, visible after). The accordion container has no role, so the sidebar locators are scoped with CSS `.category-products`; the groups are `h4` headings containing a link whose accessible name is `Women`, `Men` or `Kids` (shown in capitals by CSS only). These locators live in `ProductsPage.categories`.
- Third-party ads and the "heavy load (queue full)" error page can interfere; assert on URLs, titles and elements, not on the `load` event.
- Each scenario uses a fresh browser, so the cart starts empty. Nothing here touches a real account; no login is needed.
- Existing page objects: `ProductsPage` (heading, search box, search button, `search()`, `productCard`, `categories`), `SearchedProductsPage` (results heading, `productNames`). Category, brand, product-card, product-detail and cart-modal locators do not exist yet: ask before adding them or creating new page objects.

## Test Scenarios

**Files:** the area is split by feature once it passes ~20 tests, under `tests/e2e/products/`: `products-search.spec.ts` (section 1), `products-browse.spec.ts` (sections 2-4) and `products-details.spec.ts` (section 5). Section 6 is in `tests/e2e/cart/authenticated/cart.spec.ts` (see the next paragraph). Test data lives in `products.data.ts`.

**Login state:** all products specs run logged in (under `tests/e2e/products/authenticated/`; read-only, so they run in parallel). The files are now `products-search.spec.ts`, `products-browse.spec.ts` and `products-details.spec.ts` (section 5). Scenario 6.1 (add to cart) changes the shared account's cart, so it lives in `tests/e2e/cart/authenticated/cart.spec.ts` with the other cart tests. Its title is `Products 6.1 ...` (not `6.1 ...`) because the Cart plan also has a scenario 6.1. The "logged out" seed lines below describe how each scenario was explored; the generated tests start logged in. Each numbered section below becomes a nested `test.describe`; each scenario becomes one `test()` titled with its number.

**Format:** each scenario is written as Given / When / Then. Several When/Then pairs mean the assertions sit between steps.

**Soft assertions:** a Then / And step marked *(soft)* is non-blocking (`expect.soft`); an unmarked step is a normal `expect` because a later step depends on it or it is the test's only check. See CLAUDE.md, Assertion rules.

**Implemented:** all scenarios. Search and the category and brand behaviour tests (1.1, 1.4, 3.1, 3.2, 3.3, 3.4, 4.1) work on what the page shows; 2.3, 2.4 and 2.5 are the only tests that compare against expected lists.

### 1. Search

**Seed:** `tests/seed.spec.ts` (opens `/login`, logged out), then the user opens the Products page.

#### 1.1. search-returns-only-matching-products

**Tags:** @smoke @regression

**Note:** the term is the full name of the first product on the page (`Blue Top` observed), read before searching, so the test does not depend on a fixed word. The URL only needs to contain `/products?search=` (the browser encodes spaces).

- **Given** the user is on the Products page, the heading "All Products" is visible and the name of the first product is noted
- **When** the user types that name into "Search Product" and clicks the search button
  - **Then** the URL contains `/products?search=` *(soft)*
  - **And** the heading "Searched Products" is visible *(soft)*
  - **And** at least one product is listed *(soft)*
  - **And** every listed product name contains the term (case-insensitive) *(soft)*

#### 1.2. search-with-no-matches-shows-no-products

**Tags:** @regression

- **Given** the user is on the Products page
- **When** the user searches for `zzzzqqqq`
  - **Then** the heading "Searched Products" is visible *(soft)*
  - **And** no products are listed *(soft)*

#### 1.3. empty-search-shows-all-products

**Tags:** @regression

**Observed (recorded live):** the page stays "All Products" and does not show the "Searched Products" heading.

- **Given** the user is on the Products page with the search box empty
- **When** the user clicks the search button
  - **Then** the URL is `https://automationexercise.com/products?search=` *(soft)*
  - **And** the heading "All Products" is visible *(soft)*
  - **And** the heading "Searched Products" is not present *(soft)*
  - **And** the same products as the unfiltered list are shown (34 observed) *(soft)*

#### 1.4. search-is-case-insensitive

**Tags:** @regression

- **Given** the user is on the Products page, has noted the name of the first product and has searched for it, and the names of the results are noted
- **When** the user opens the Products page again and searches for the same name in capital letters
  - **Then** the heading "Searched Products" is visible *(soft)*
  - **And** the same products are listed as for the first search *(soft)*

#### 1.5. searching-a-word-lists-products (data-driven)

**Tags:** @regression

**Data:** `MATCHING_TERMS` in `tests/e2e/products/products.data.ts` (`dress`, `top`, `jeans`, `tshirt`, `saree`). One test per word. Observed live: 9, 14, 3, 6 and 3 products.

**Note:** the result names do not all contain the word (a product from the matching category is listed too), so the scenario only checks that something is listed.

- **Given** the user is on the Products page
- **When** the user searches for the word of the row
  - **Then** the URL contains `/products?search=` *(soft)*
  - **And** the heading "Searched Products" is visible *(soft)*
  - **And** at least one product is listed *(soft)*

#### 1.6. searching-a-word-lists-no-products (data-driven)

**Tags:** @regression

**Data:** `NO_RESULT_TERMS` in `tests/e2e/products/products.data.ts` (`zzzzqqqq`, `xylophone`, `12345`). One test per word.

- **Given** the user is on the Products page
- **When** the user searches for the word of the row
  - **Then** the heading "Searched Products" is visible *(soft)*
  - **And** no products are listed *(soft)*

### 2. Page Content

**Seed:** `tests/seed.spec.ts` (opens `/login`, logged out), then the user opens the Products page.

#### 2.1. product-list-shows-name-price-and-actions

**Tags:** @regression

**Note:** the catalogue size (34 observed) may change, so assert at least one product and check the content of every card instead of a fixed count.

- **Given** the user is on the Products page
  - **Then** the URL is `https://automationexercise.com/products` *(soft)*
  - **And** the page title is `Automation Exercise - All Products` *(soft)*
  - **And** the heading "All Products" is visible *(soft)*
  - **And** at least one product is listed
  - **And** every product card shows a name, a price starting with `Rs.`, an image and a **View Product** link *(soft)*

#### 2.2. category-and-brand-sidebars-are-visible

**Tags:** @regression

**Note:** this checks that the sidebars show up and are not empty, whatever the categories and brands are. The exact lists are checked by 2.3, 2.4 and 2.5.

- **Given** the user is on the Products page
  - **Then** the heading "Category" is visible and at least one category group is listed *(soft)*
  - **And** the heading "Brands" is visible and at least one brand is listed *(soft)*
  - **And** every brand shows a count in brackets *(soft)*

#### 2.3. category-groups-are-as-expected

**Tags:** @regression

**Content test:** compares with the expected list in `products.data.ts` (Women, Men, Kids). It fails when a group is added or removed; update the data if the change is intended.

- **Given** the user is on the Products page
  - **Then** the category groups listed are exactly the expected groups, in order

#### 2.4. sub-categories-of-a-group-are-as-expected

**Tags:** @regression

**Content test:** for each expected group (Women: Dress, Tops, Saree; Men: Tshirts, Jeans; Kids: Dress, Tops & Shirts). A change in one group fails only that group.

- **Given** the user is on the Products page
- **When** the user clicks the group
  - **Then** the sub-categories listed are exactly the expected ones, in order

#### 2.5. brands-are-as-expected

**Tags:** @regression

**Content test:** compares with the expected brands in `products.data.ts` (Polo, H&M, Madame, Mast & Harbour, Babyhug, Allen Solly Junior, Kookie Kids, Biba). The counts in brackets change, so only a number in brackets is required.

- **Given** the user is on the Products page
  - **Then** the brands listed are exactly the expected brands, in order, each with a count in brackets

### 3. Categories

**Seed:** `tests/seed.spec.ts` (opens `/login`, logged out), then the user opens the Products page. These scenarios use whatever categories the page shows.

#### 3.1. every-category-expands-to-show-its-sub-categories

**Tags:** @regression

**Observed (recorded live):** all groups start collapsed; clicking a group shows its sub-categories.

- **Given** the user is on the Products page and at least one category group is listed
- **When** the user clicks each category group in turn
  - **Then** before the click its sub-categories are hidden *(soft)*
  - **And** after the click its first sub-category is visible *(soft)*

#### 3.2. every-sub-category-opens-its-own-product-list

**Tags:** @regression

- **Given** the user is on the Products page and has noted every sub-category with its group and its address (`/category_products/<id>`)
- **When** the user opens the Products page, expands the group and clicks the sub-category, for each one in turn
  - **Then** the URL is the sub-category link own address *(soft)*
  - **And** the page title is `Automation Exercise - <sub-category> Products` *(soft)*
  - **And** the heading "<group> - <sub-category> Products" is visible *(soft)*
  - **And** at least one product is listed *(soft)*

#### 3.3. opening-a-category-closes-the-one-that-was-open

**Tags:** @regression

**Observed (recorded live):** the Category menu is a single-open accordion. At first all groups are collapsed; after one group is clicked only that group is open; clicking another closes the first and opens the second.

- **Given** the user is on the Products page with the first category group expanded and fully open
- **When** the user clicks the second category group
  - **Then** the sub-categories of the second group are visible *(soft)*
  - **And** the sub-categories of the first group are hidden *(soft)*

#### 3.4. clicking-an-open-category-closes-it

**Tags:** @regression

**Note:** a click while the panel is still opening is ignored, so wait until the panel is fully open before the second click.

- **Given** the user is on the Products page with the first category group expanded and fully open
- **When** the user clicks the same group again
  - **Then** its sub-categories are hidden

### 4. Brands

**Seed:** `tests/seed.spec.ts` (opens `/login`, logged out), then the user opens the Products page. This scenario uses whatever brands the page shows.

#### 4.1. every-brand-opens-its-own-product-list

**Tags:** @regression

- **Given** the user is on the Products page and has noted every brand with its name, the count in brackets and its address (`/brand_products/<brand>`)
- **When** the user opens the Products page and clicks the brand, for each one in turn
  - **Then** the URL is the brand link own address *(soft)*
  - **And** the page title is `Automation Exercise - <brand> Products` *(soft)*
  - **And** the heading "Brand - <brand> Products" is visible *(soft)*
  - **And** the number of listed products equals the count shown next to the brand *(soft)*

### 5. Product Details

**Seed:** `tests/seed.spec.ts` (opens `/login`, logged out), then the user opens the Products page.

#### 5.1. view-product-opens-the-product-details

**Tags:** @regression

- **Given** the user is on the Products page and has noted the name and price of the first product (`Blue Top`, `Rs. 500` observed)
- **When** the user clicks **View Product** on the first product
  - **Then** the URL is `https://automationexercise.com/product_details/1` *(soft)*
  - **And** the page title is `Automation Exercise - Product Details` *(soft)*
  - **And** the product name and price match the ones noted on the list *(soft)*
  - **And** the details show a category (`Women > Tops`), availability (`In Stock`), condition (`New`) and a brand (`Polo`) *(soft)*

### 6. Add to Cart

**Seed:** `tests/seed.spec.ts` (opens `/login`, logged out), then the user opens the Products page. The cart starts empty in each fresh browser.

#### 6.1. add-product-to-cart-from-the-list

**Tags:** @smoke @regression

- **Given** the user is on the Products page and has noted the name and price of the first product (`Blue Top`, `Rs. 500` observed)
- **When** the user hovers over the first product and clicks **Add to cart**
  - **Then** a modal titled "Added!" is visible *(soft)*
  - **And** the modal says "Your product has been added to cart." *(soft)*
  - **And** the modal offers **View Cart** and **Continue Shopping** *(soft)*
- **When** the user clicks **Continue Shopping**
  - **Then** the modal is closed
  - **And** the URL stays `https://automationexercise.com/products` *(soft)*
- **When** the user opens the Cart from the header
  - **Then** the cart contains one row
  - **And** that row has the noted product name and price, quantity 1 and a total equal to the price *(soft)*
