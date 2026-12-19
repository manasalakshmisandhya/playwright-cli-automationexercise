# CLAUDE.md

Project rules for Claude Code. This is the single source of truth; skills and prompts defer to it.

## Commands

```powershell
npm test                          # all tests, headless
npx playwright test tests/e2e/login/<file>.spec.ts   # single file
npx playwright test -g "<title>"  # single test by title
npm run test:smoke                # --grep @smoke   (also test:regression)
npm run test:headed | test:ui | test:debug
npm run report                    # open last HTML report
npm run allure:generate | allure:open | allure:serve   # Allure report from allure-results/
npm run typecheck | lint | format:check   # run all three before finishing a change
```

## Architecture

- **System under test:** https://automationexercise.com (public practice site). `baseURL` comes from `playwright.config.ts` (`BASE_URL` env). Page objects use relative paths (`/login`); URLs never appear in specs.
- **Test id attribute:** `testIdAttribute` is `data-qa`, so `getByTestId('login-email')` matches `data-qa="login-email"`.
- **Projects:** `setup` (`tests/auth.setup.ts`, saves `playwright/.auth/user.json`), `chromium` (logged-out specs) and `chromium-authenticated` (only specs under any `authenticated/` folder; depends on `setup`).
- **Logged in by default:** a feature is tested logged in (under `authenticated/`) with the shared `AE_*` account. Only login/signup, the logged-out menu and guest-only flows (guest checkout, guest cart on login) run logged out. Tests that add to or remove from the cart do not use the shared account: `tests/e2e/cart/authenticated/cart.spec.ts` starts logged out and signs in as a new user from the `cartUser` fixture (created and deleted through the API for each test), so those tests run in parallel and never share a cart. Other logged-in specs only read.
- **Fixtures:** `src/fixtures/index.ts` is the only `test.extend()`. It provides `loginPage`, `homePage` and an auto fixture `blockAds`. Add new page-object fixtures there.
- **API client:** `src/api/ApiClient.ts` is the page-object equivalent for the REST API, provided as the `apiClient` fixture. API specs (`tests/e2e/api/`) run in the `api` project with no browser. See "API tests" below.
- **Page objects:** `src/pages/`, all extend `BasePage` (abstract `path`, `goto()`, shared `header`). Shared UI lives in `src/pages/components/`.
- **Env:** `src/utils/env.ts` is the only reader of `process.env`. Credentials: `AE_EMAIL`, `AE_PASSWORD`, `AE_NAME`, set per environment in `.env.dev`, `.env.qa` and `.env.prod` (see `.env.example`) or CI secrets. A local run with no `TEST_ENV` loads `.env.dev`; `TEST_ENV=qa` loads `.env.qa`; CI reads no file. The dev account is separate from the QA and production account (QA and production share one).
- **Reports:** Playwright HTML plus Allure (`allure-playwright` reporter, `allure-commandline` for the `allure` CLI, which needs Java). Results go to `allure-results/`, the report to `allure-report/`; both are gitignored.
  - **Clear results before each run.** The reporter never deletes old results, and `allure generate` counts everything in the folder, so stale runs inflate the report.
  - **History.** Allure keeps up to 20 runs. Before `allure:generate`, copy `allure-report/history` into `allure-results/history` (the folder must be named exactly `history`, directly inside `allure-results/`). `allure:generate` uses `--clean`, which deletes `allure-report/` including its history, so generating without the copy loses it. Use `allure:serve` for a quick look at a single test.
  - **Step detail is on (default).** Allure shows every Playwright step, including typed values such as `Fill "<value>"`, so the raw `allure-results/` and a locally built `allure-report/` show the account email and password: treat them as private. Wrapping `fill()` in `test.step` does not hide the value. Before CI builds the published report, the `merge-reports` job removes traces and videos and replaces the `AE_EMAIL` and `AE_PASSWORD` values with `***` in every text result file. Screenshots are not changed, so a failed-login screenshot can still show the typed email. Use a throwaway account.
  - **Labels.** Every test gets Allure epic, feature (folder name), story (nearest `describe`) and severity (`@smoke` critical, `@regression` normal, API minor) from an auto fixture in `src/fixtures` (helper: `src/utils/allureLabels.ts`). Do not add per-test label code.
  - **Failure categories.** The Categories tab sorts failed, broken and flaky tests by error message using `allure/categories.json` (committed). `allure:generate` and `allure:serve` copy it into `allure-results/` first, because the results folder is cleared before each run; CI gets it through `allure:generate`. Categories are matched top to bottom, first match wins, so keep the specific ones (network, element not found) above "Assertion failures". A clean run shows an empty tab, which is expected.
  - **Publishing.** The `publish-report` job deploys the latest Allure report to GitHub Pages (Settings, Pages, Source: GitHub Actions). The `executor.json` written in CI links the report back to the run.
  - **Environment info** (BASE_URL, OS, Node version, run mode) comes from the `environmentInfo` option in `playwright.config.ts`. Never put secrets in it.
- **Seed:** `tests/seed.spec.ts` starts a logged-out browser on `/login`. The planner/generator/healer start from it.
- **Plans:** `specs/*.md`, one per feature area, numbered scenarios (`1.1`, `1.2`). Every scenario carries a `**Tags:**` line (`@smoke` for the critical happy path, `@regression` for the rest; a scenario may have both). The generator copies these tags into the test's `{ tag: [...] }` option. Scenario steps are written in Given / When / Then format.

## Folder structure

- `src/pages/`, `src/pages/components/` page objects
- `src/fixtures/` custom fixtures
- `src/api/` API client classes (`ApiClient`); no assertions
- `src/utils/` pure helpers, no test logic (e.g. `getHref`)
- `tests/e2e/<area>/<feature>.data.ts` test data (cases, search terms, expected names) for that area's specs; specs hold only steps and assertions
- `tests/e2e/<area>/` specs, mirroring the app's areas (`login`, `signup`, `cart`, ...); logged-in specs go in `tests/e2e/<area>/authenticated/`
- `specs/` Markdown test plans

## Coding conventions

- Import `test`/`expect` from `src/fixtures`, never from `@playwright/test` (ESLint enforces this in `tests/`).
- One spec file per feature area (`tests/e2e/<area>/<feature>.spec.ts`). Each plan section becomes a nested `test.describe`; each scenario becomes one `test()` whose title starts with its scenario number (`'<1.1> <scenario description>'`). Split a file only when it passes ~20 tests or needs a different setup (e.g. `authenticated/`).
- One logical assertion group per test; `test.step` when a flow has more than 3 actions.
- File names kebab-case (`<feature-name>.spec.ts`); page-object files PascalCase.
- Every test has tags in the options object: `{ tag: '@smoke' }`, `{ tag: '@regression' }` or `{ tag: ['@smoke', '@regression'] }`.
- **No repeated setup in tests.** When every test in a `test.describe` starts with the same steps (navigation, test data creation, login, state reset), move them into a `test.beforeEach` in that describe, and put cleanup in `test.afterEach`. Use hooks only for steps every test in the group needs; a step that differs between tests stays in the test. Keep a step in the test when the test repeats it on purpose. A value a hook produces and a test needs goes in a `let` declared in the same describe and assigned in the hook.
- **Data-driven tests.** When the same steps repeat with different data (search words, rejected credentials), write the steps once and loop over a table exported from `tests/e2e/<area>/<feature>.data.ts` (`for (const row of ROWS) { test(...) }`); do not copy the test. Each row becomes its own test, so the title is the scenario number plus the row's label (`'4.1 rejected credentials show an error: <label>'`) and every title stays unique. The plan lists the rows in a table and names the data constant. Loop only over independent rows, never over steps that depend on each other. Check every row on the live site before adding it: a value read before the page finished loading can look like "no results". Rows that log in must never use a registered account on purpose to fail (it could lock the shared account).

## Locator priority (STRICT)

1. `getByRole` with accessible name
2. `getByLabel` for form fields
3. `getByPlaceholder` when no label exists
4. `getByTestId` (`data-qa`) when roles/labels are ambiguous
5. `getByText` only for genuinely static UI text
6. CSS / XPath forbidden unless explicitly approved, with a code comment explaining why

## Page Object contract

- One class per page, extends `BasePage`; constructor takes `page: Page` only
- All locators are `readonly` and assigned in the constructor
- Actions return `Promise<void>` or the next page object
- **Action methods for repeated steps.** When the same sequence of 2+ interactions appears in more than one test, or more than twice anywhere, add an action method to the page object that owns it. Name it for what the user does, keep it free of `expect()`, and return any data a test needs later (for example values read before the action). Do not wrap a step the test exists to verify, and do not build one large helper that hides several unrelated actions. Tests call the method; they do not copy its steps. Existing methods are the first choice: check the page objects before writing the steps out again.
- No `expect()` in page objects; no business logic in tests
- Perform a multi-step action through its page-object method (for example log in through `loginPage.login` or `loginPage.loginAsTestUser`). Use the individual locators directly only when a plan step asserts between the steps of that action.

## API tests

- **Use the `apiClient` fixture.** Specs never use `request` directly, never write endpoint paths or HTTP methods, and never import from `src/api/` except types. A new endpoint, including an unsupported-method check, gets a method on `ApiClient`.
- **`ApiClient` contract:** constructor takes `APIRequestContext` only; one method per endpoint; returns the parsed body typed (`ProductsBody`, `UserBody`, ...); no `expect()`, no test data, no business logic. Response types live in `ApiClient.ts`, not in specs.
- **Inputs and expectations live in `tests/e2e/api/api.data.ts`:** request data and builders (`buildUser`, `NO_SUCH_USER`), expected `responseCode` + `message` (`RESPONSES`, `MESSAGES`) and response shapes (`PRODUCT_SHAPE`). Specs hold only steps and assertions, e.g. `expect(body).toMatchObject(RESPONSES.notSupported)`. Do not write a literal message, code or field list in a spec.
- **Status is in the body.** The API always returns HTTP 200; assert `responseCode`, not the HTTP status.
- **Accounts:** create a random user with `buildUser()` and delete it in `afterEach`. Never use the shared `AE_*` account or the UI Delete Account button.
- **Live data:** the catalogue changes, so check shapes and read real values at run time instead of hard-coding products or brands.

## Assertion rules

- Web-first assertions only (`toBeVisible`, `toHaveText`, `toHaveURL`, `toHaveCount`)
- Use `expect.soft` for a non-blocking check: one that no later step depends on (for example the checks at the end of a test, or independent fields of the same row or modal). Keep a normal `expect` when a later step needs it to hold (a row count before a reload, remove or click; a URL before checks on the new page) and for a test's only assertion. Plans mark soft steps with _(soft)_ so the generator copies them.
- Never `page.waitForTimeout` or `waitForSelector`
- Custom timeouts only with a justifying comment

## Forbidden

- Skipping, `fixme` or commenting out failing tests to get green
- Masking a real failure: never use `test.fail()`, `test.skip()`, `test.fixme()`, retries, widened assertions or catch blocks to make a test that exposes a real app bug pass. A known bug stays **red**, asserts the expected behaviour, and carries `annotation: { type: 'issue', description: '<TICKET-ID>: <summary>' }`. Plans mark it `KNOWN BUG <TICKET-ID>`.
- `page.evaluate` unless there is no Playwright alternative; `page.pause()` in committed code
- Committing any `.env.*` file (except `.env.example`), credentials, `playwright/.auth/`, tokens, `allure-results/` or `allure-report/`
- Clicking **Delete Account** in any test (it destroys the shared test account)
- Changing `playwright.config.ts` or adding npm dependencies without asking

## When unsure

Ask before generating code. Prefer small focused changes. If a required file is missing, ask before creating it.

## AI workflow (CLI + skills, no MCP agents)

Planner, generator and healer are **roles played through the `playwright-cli` skill** (`.claude/skills/playwright-cli/`, see `references/test-generation.md`), not separate agent files. Start Claude Code from the project root and mention `playwright-cli` explicitly in the prompt. Prompt templates are in `README.md`. Review every generated diff: the healer must never weaken an assertion, add a timeout, or skip a test.
