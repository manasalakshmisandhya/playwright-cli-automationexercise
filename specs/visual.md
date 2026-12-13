# Automation Exercise – Visual Comparison Test Plan

## Application Overview

A few screenshot comparisons (`toHaveScreenshot`) of pages and components whose look is stable: no ads (blocked by the `blockAds` fixture), no account name, and no moving parts (the one carousel, the home page slider, is checked one slide at a time with the pointer parked over it). They catch layout and styling regressions that the functional tests do not. They are not a replacement for them, so there are only a few.

### Notes

- **Baselines:** the first run on a machine has no baseline image and fails with "A snapshot doesn't exist"; it writes the image. Create them with `npx playwright test tests/e2e/visual --update-snapshots`, review the images, then commit them. Images are saved per browser and OS (for example `-chromium-win32`), so Linux CI needs its own baselines, ideally created on CI itself.
- **Not covered on purpose:** the home page as a whole and the product list (34 images and a catalogue that can change), anything that shows the account name. Where a page shows the name, capture only a block that does not include the header.
- **Shared settings** (diff tolerance, animations off) live in `tests/e2e/visual/visual.data.ts`.
- Update a baseline only after confirming the visual change is intended, never to make a failing test pass.

## Test Scenarios

**Files:** logged-out scenarios (sections 1 and 2) in `tests/e2e/visual/visual.spec.ts`; the logged-in scenarios (sections 3 and 4) in `tests/e2e/visual/authenticated/visual-signed-in.spec.ts`. Each numbered section becomes a nested `test.describe`; each scenario becomes one `test()` titled with its number.

**Format:** each scenario is written as Given / When / Then.

### 1. Login Page

**Seed:** `tests/seed.spec.ts` (opens `/login`, logged out)

#### 1.1. login-page-looks-as-expected

**Tags:** @regression

- **Given** the user is logged out on `/login` and the heading "Login to your account" is visible
  - **Then** the full page matches the baseline `login-page.png`

#### 1.2. logged-out-header-menu-looks-as-expected

**Tags:** @regression

- **Given** the user is logged out on `/login` and the site logo is visible
  - **Then** the header matches the baseline `header-logged-out.png`

### 2. Empty Cart

**Seed:** `tests/seed.spec.ts` (opens `/login`, logged out). A fresh browser has an empty guest cart.

#### 2.1. empty-guest-cart-page-looks-as-expected

**Tags:** @regression

- **Given** the user is logged out and opens the Cart page
  - **And** the message "Cart is empty!" is visible
  - **Then** the full page matches the baseline `cart-empty.png`

### 3. Product Details (signed in)

**Seed:** `tests/seed.spec.ts` (exploration start); the generated test starts logged in.

#### 3.1. product-details-block-looks-as-expected

**Tags:** @regression

**Note:** only the details block (name, price, category, availability, condition, brand) is captured, not the header, because the header shows the account name.

- **Given** the user is on the Products page
- **When** the user clicks **View Product** on the first product
  - **And** the product name is visible
  - **Then** the product details block matches the baseline `product-details.png`

### 4. Home Page Slider (signed in)

**Seed:** `tests/seed.spec.ts` (exploration start); the generated tests start logged in, on the home page, with the mouse parked in the middle of the slider.

**Note:** only the slider block is captured. It is public content with no account name. The slider has three slides with the same text and different images, so the images are what the baselines show. The mouse is parked in the middle of the slider so the arrows never show their hover style, and so the slider does not advance on its own. A screenshot of the slide just reached is also the wait before the next click, because a click while the slide is still moving can be ignored. Functional checks (indicators, buttons) are in `specs/homepage.md`.

#### 4.1. first-slide-looks-as-expected

**Tags:** @regression

- **Given** the user is on the home page
  - **Then** the slider matches the baseline `home-slider-slide-1.png`

#### 4.2. right-arrow-shows-the-second-slide

**Tags:** @regression

- **Given** the user is on the home page and slide 1 is showing
- **When** the user clicks the right arrow
  - **Then** the slider matches the baseline `home-slider-slide-2.png`

#### 4.3. left-arrow-shows-the-previous-slide

**Tags:** @regression

- **Given** the user is on the home page and has clicked the right arrow once (slide 2 matches `home-slider-slide-2.png`)
- **When** the user clicks the left arrow
  - **Then** the slider matches the baseline `home-slider-slide-1.png`

#### 4.4. left-arrow-on-the-first-slide-wraps-to-the-last-slide

**Tags:** @regression

- **Given** the user is on the home page and slide 1 is showing
- **When** the user clicks the left arrow
  - **Then** the slider matches the baseline `home-slider-slide-3.png`

#### 4.5. right-arrow-on-the-last-slide-wraps-to-the-first-slide

**Tags:** @regression

- **Given** the user is on the home page and has moved to the last slide with the left arrow (it matches `home-slider-slide-3.png`)
- **When** the user clicks the right arrow
  - **Then** the slider matches the baseline `home-slider-slide-1.png`
