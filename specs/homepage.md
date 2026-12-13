# Automation Exercise – Home Page Slider Test Plan

## Application Overview

The home page (`https://automationexercise.com/`) opens with a slider ("carousel") in its first section. Explored live with `playwright-cli`, starting from the seed (`tests/seed.spec.ts`: logged out, on `/login`), then opening the home page.

**Split:** what the slides and arrows look like (content, wrap-around) is covered by screenshot comparisons in `specs/visual.md`, section 4. This plan covers only the behaviour that a screenshot does not show well: the indicator dots and the slide buttons.

### Slider structure (observed live)

| Area        | What it contains                                                                                                                                                                 |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Slides      | **3** slides (`#slider-carousel`, class `carousel slide`). Exactly one is active. All three have the **same text** and differ only in the image (`girl2`, `girl1`, `girl3`)           |
| Slide text  | Heading "AutomationExercise", sub-heading "Full-Fledged practice website for Automation Engineers", a paragraph starting "All QA engineers can use this website…"                    |
| Slide image | Alt text "demo website for practice" on every slide                                                                                                                              |
| Buttons     | **Test Cases** (wrapped in a link to `/test_cases`) and **APIs list for practice** (link to `/api_list`)                                                                          |
| Arrows      | Two icon-only links, `a.left` (`data-slide="prev"`) and `a.right` (`data-slide="next"`). No accessible name, hidden on very small screens                                         |
| Indicators  | Three dots (`ol.carousel-indicators > li`, `data-slide-to` 0, 1, 2); the dot of the active slide has the class `active`                                                            |

### Observed behaviour

- On load, slide 1 (`girl2`) is active and the first indicator is active.
- **Right arrow** moves to the next slide; after the last slide it wraps to the first. **Left arrow** moves to the previous slide; on the first slide it wraps to the last (checked visually, see `specs/visual.md`).
- Clicking an **indicator** shows that slide.
- **Test Cases** opens `/test_cases`; **APIs list for practice** opens `/api_list`.

### Notes and locators

- The slider has no landmark role. Arrows and indicators have no accessible name and no `data-qa`, so they use the approved CSS fallback, scoped to `#slider-carousel`, with a code comment.
- The slide that is showing is identified by the indicator that has the class `active` and by the single `.item.active`. The text is the same on every slide, so do not use it to tell slides apart.
- **Auto-advance (not verified):** the carousel is set to cycle (`data-ride="carousel"`), so it may move on its own after a few seconds. The tests move the mouse over the slider first (hover), which normally pauses it, and assert straight after each click. If a test is flaky, check this first.
- The home page is read-only, so these scenarios run **logged in** (under `authenticated/`) and can run in parallel with other read-only specs. They never touch the cart.

## Test Scenarios

**Files:** `tests/e2e/home/authenticated/home-slider.spec.ts`, test data in `tests/e2e/home/home.data.ts`. Each numbered section below becomes a nested `test.describe`; each scenario becomes one `test()` titled with its number.

**Format:** each scenario is written as Given / When / Then. A Then / And step marked _(soft)_ is non-blocking (`expect.soft`); see CLAUDE.md, Assertion rules.

**Seed:** `tests/seed.spec.ts` (exploration start); the generated tests start logged in, on the home page, with the mouse over the slider.

### 1. Indicators

#### 1.1. indicator-shows-its-slide

**Tags:** @regression

- **Given** the user is on the home page and slide 1 is active
- **When** the user clicks the third indicator
  - **Then** the third indicator is active and the others are not
  - **And** exactly one slide is active _(soft)_

### 2. Slide Buttons

#### 2.1. slide-button-opens-its-page

**Tags:** @regression

For each button in `Test Cases` (`/test_cases`, title `Automation Practice Website for UI Testing - Test Cases`) and `APIs list for practice` (`/api_list`, title `Automation Practice for API Testing`):

- **Given** the user is on the home page
- **When** the user clicks the button on the active slide
  - **Then** the URL is the button's page
  - **And** the page title matches _(soft)_
