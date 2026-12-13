# automationexercise-playwright

UI test automation framework for [automationexercise.com](https://automationexercise.com), built with **Playwright + TypeScript**, the **Page Object Model**, custom fixtures, saved-session auth, and sharded CI on GitHub Actions. Test plans and specs are produced with an AI planner → generator → healer workflow driven by the `playwright-cli` skill, then reviewed by hand.

## Architecture

```mermaid
flowchart LR
  spec["tests/e2e/**/*.spec.ts"] --> fx["src/fixtures (test.extend)"]
  fx --> po["src/pages (Page Objects)"]
  po --> comp["src/pages/components"]
  setup["tests/auth.setup.ts"] -->|storageState| spec
  env["src/utils/env.ts + .env"] --> setup
  cfg["playwright.config.ts"] --> spec
```

```
.github/workflows/ci.yml   typecheck + lint + sharded tests + merged HTML report
src/pages/                 BasePage, LoginPage, HomePage, components/HeaderComponent
src/fixtures/index.ts      single test.extend(): page objects, ad blocking
src/utils/env.ts           typed env access
tests/auth.setup.ts        logs in once, saves session (gitignored)
tests/e2e/<area>/          specs; tests/e2e/<area>/authenticated/ start logged in
tests/seed.spec.ts         starting point for the AI prompts
specs/                     Markdown test plans
CLAUDE.md                  project rules for Claude Code
```

## Setup

```powershell
npm ci
npx playwright install chromium firefox chrome
copy .env.example .env     # then fill in AE_EMAIL, AE_PASSWORD, AE_NAME
```

Register a throwaway account on the site first. Never commit `.env`.

## Running

| Command                                          | What it does                         |
| ------------------------------------------------ | ------------------------------------ |
| `npm test`                                       | all tests, headless                  |
| `npm run test:headed` / `test:ui` / `test:debug` | visible browser / UI mode / debugger |
| `npm run test:smoke` / `test:regression`         | by tag                               |
| `npm run test:dev` / `test:qa` / `test:prod`     | against one environment (see below)  |
| `npx playwright test --project=api`              | API tests only (no browser opens)    |
| `npm run report`                                 | open the last HTML report            |
| `npm run allure:generate` / `allure:open`        | build / open the Allure report       |
| `npm run allure:serve`                           | build and open it in one step        |
| `npm run typecheck`, `lint`, `format:check`      | static checks (also run in CI)       |

### Running against another environment

Each environment has its own gitignored file with its `BASE_URL` and account: `.env.dev`, `.env.qa`, `.env.prod`. There are two ways to pick one. `npm test` with neither uses `.env`.

```powershell
# 1. Scripts (load the file with Node's --env-file)
npm run test:qa                          # whole suite against QA
npm run test:qa -- -g "<1.1>"            # extra Playwright arguments go after --
npm run test:prod                        # smoke only (adds --grep @smoke)

# 2. TEST_ENV variable (read by playwright.config.ts; also works from the VS Code extension)
$env:TEST_ENV = 'qa'                     # bash: export TEST_ENV=qa
npx playwright test
```

`TEST_ENV=qa` loads `.env.qa` first, then `.env` for anything it does not set. Values already set in the shell or CI are never overridden. A `TEST_ENV` with no matching file stops with an error instead of falling back to `.env`.

Never commit these files. In CI the same values come from GitHub Environments (`dev`, `qa`, `production`).

## Allure report

Runs write results to `allure-results/` (needs Java for the `allure` CLI). Both `allure-results/` and `allure-report/` are gitignored.

```powershell
Remove-Item -Recurse -Force allure-results     # clear old results first (the reporter never does)
npm test
npm run allure:generate
npm run allure:open
```

- **History:** before `allure:generate`, copy `allure-report/history` into `allure-results/history` and replace the old folder. The name must be exactly `history`. `allure:generate` uses `--clean`, so generating without the copy loses the history. `npm run allure:serve` is a quick look that leaves `allure-report/` alone.
- **Environment info:** the Overview page shows BASE_URL, OS, Node version and run mode, set by `environmentInfo` in `playwright.config.ts`.
- **Private report:** Allure shows each Playwright step with the value typed, so the account email and password are visible in the report. Do not share or publish it.

## Conventions

Locator priority is role → label → placeholder → `data-qa` test id → text; no XPath, no `waitForTimeout`, web-first assertions only. Specs import `test`/`expect` from `src/fixtures`. Tests are tagged `@smoke` / `@regression`. Full rules are in [CLAUDE.md](CLAUDE.md).

## CI

`.github/workflows/ci.yml` runs static checks, then tests in 2 shards, and merges the blob reports into one HTML report artifact. Add `AE_EMAIL`, `AE_PASSWORD`, `AE_NAME` as repository secrets.

## AI-assisted workflow

Run Claude Code from the project root. Planner, generator and healer are roles of the `playwright-cli` skill.

**Planner**

```
Act as the Planner from the playwright-cli test-generation skill. Explore https://automationexercise.com
with playwright-cli, starting from tests/seed.spec.ts, and write a numbered plan (1.1, 1.2, ...) for <feature>
to specs/<feature>.md. For every scenario include a **Tags:** line and write the steps in Given / When /
Then format (preconditions go in Given, expected results in Then / And). Do not write test code. Follow CLAUDE.md.

Tag rules: @smoke = the critical happy path that must pass on every build (max ~1-2 per feature);
@regression = everything else worth running before a release. A scenario can have both.
Use only @smoke and @regression.

Plan one spec file per feature: state the **File:** once at the top of Test Scenarios
(tests/e2e/<area>/<feature>.spec.ts), not on every scenario.
Each plan section becomes a nested test.describe and each scenario one test() titled with its number.
```

**Generator**

```
Act as the Generator from the playwright-cli test-generation skill. Implement scenario <n.n> from
specs/<feature>.md following CLAUDE.md. Use the plan's **Tags:** line for the test tags. Verify locators on
the live app, reuse existing page objects, ask before creating new ones, add it to the spec file named in the
plan's **File:** line (create the file if missing), titled with the scenario number, and run it until it passes, report if it's failing due to any issues.
```

**Healer**

```
Act as the Healer from the playwright-cli test-generation skill. <test file> is failing. Reproduce, classify
(locator drift / UI change / real bug), apply the smallest fix, never weaken assertions, add timeouts or skip
tests, re-run twice, and report. If it is a real app bug, stop and report.
```
