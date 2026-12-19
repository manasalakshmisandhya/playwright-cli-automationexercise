# playwright-cli-automationexercise

[![Playwright tests](https://github.com/manasalakshmisandhya/playwright-cli-automationexercise/actions/workflows/ci.yml/badge.svg)](https://github.com/manasalakshmisandhya/playwright-cli-automationexercise/actions/workflows/ci.yml)

UI and API test automation framework for [automationexercise.com](https://automationexercise.com), built with **Playwright + TypeScript**, the **Page Object Model**, custom fixtures, saved-session auth, API tests, visual regression, and sharded multi-browser CI on GitHub Actions with Allure reporting. Test plans and specs are produced with an AI planner → generator → healer workflow driven by the `playwright-cli` skill, then reviewed by hand.

## Architecture

```mermaid
flowchart LR
  spec["tests/e2e/**/*.spec.ts"] --> fx["src/fixtures (test.extend)"]
  fx --> po["src/pages (Page Objects)"]
  po --> comp["src/pages/components"]
  setup["tests/auth.setup.ts"] -->|storageState| spec
  env["src/utils/env.ts + .env.<env>"] --> setup
  cfg["playwright.config.ts"] --> spec
```

```
playwright-cli-automationexercise/
│
├── .github/workflows/           # GitHub Actions
│   ├── ci.yml                   # Static checks, sharded tests, Allure report, pass rate
│   └── update-snapshots.yml     # Manual: generates Linux visual baselines
│
├── .husky/                      # Pre-commit hook (lint-staged + typecheck)
├── .claude/skills/              # playwright-cli skill used by the AI workflow
│
├── src/                         # Source code
│   ├── pages/                   # Page Object Models (BasePage, LoginPage, CartPage, ...)
│   │   └── components/          # Shared UI (HeaderComponent)
│   ├── api/                     # ApiClient: one method per REST endpoint (no assertions)
│   ├── fixtures/                # Single test.extend(): page objects, apiClient, ad blocking
│   └── utils/                   # env.ts (typed env), locators, text
│
├── tests/                       # Test specifications (.spec.ts)
│   ├── auth.setup.ts            # Logs in once, saves the session (gitignored)
│   ├── seed.spec.ts             # Starting point for the AI prompts
│   └── e2e/                     # One folder per app area
│       ├── api/                 # API tests + api.data.ts (inputs and expected values)
│       ├── cart/                # Cart specs + cart.data.ts
│       ├── home/
│       ├── login/
│       ├── navigation/
│       ├── products/
│       └── visual/              # Visual regression + per-platform snapshots
│                                # (authenticated/ in each area starts logged in)
│
├── specs/                       # Markdown test plans (numbered scenarios + tags)
│
├── allure-results/              # Allure raw results (gitignored)
├── allure-report/               # Generated Allure report (gitignored)
├── playwright-report/           # Playwright HTML report (gitignored)
├── test-results/                # Traces, screenshots, videos of failures (gitignored)
├── playwright/.auth/            # Saved login sessions (gitignored)
│
├── .env.dev                     # Dev (default for plain runs): BASE_URL and account (gitignored)
├── .env.qa                      # QA: BASE_URL and account (gitignored)
├── .env.prod                    # Production: BASE_URL and account, same as QA (gitignored)
├── .env.example                 # Template with empty values (committed)
├── eslint.config.mjs            # ESLint configuration
├── .prettierrc                  # Prettier configuration
├── .gitignore                   # Git ignore rules
├── .gitattributes               # Line-ending rules (LF)
├── tsconfig.json                # TypeScript configuration
├── package.json                 # Dependencies & scripts
├── package-lock.json            # Lock file
├── playwright.config.ts         # Playwright configuration (projects, reporters)
└── CLAUDE.md                    # Project rules for Claude Code
```

## Setup

```bash
npm ci
npx playwright install chromium firefox chrome
```

Then create the environment file and fill in `AE_EMAIL`, `AE_PASSWORD` and `AE_NAME` (repeat for `.env.qa` and `.env.prod`):

```bash
# macOS, Linux, Git Bash
cp .env.example .env.dev
```

```powershell
# Windows PowerShell
copy .env.example .env.dev
```

Register a throwaway account on the site first. Never commit the `.env.*` files.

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

Each environment has its own gitignored file with its `BASE_URL` and account: `.env.dev`, `.env.qa`, `.env.prod`. There are two ways to pick one. A plain `npm test` with neither uses `.env.dev`.

```bash
# 1. Scripts (load the file with Node's --env-file; the same on every system)
npm run test:qa                          # whole suite against QA
npm run test:qa -- -g "<1.1>"            # extra Playwright arguments go after --
npm run test:prod                        # smoke only (adds --grep @smoke)
```

```bash
# 2. TEST_ENV variable (read by playwright.config.ts; also works from the VS Code extension)
# macOS, Linux, Git Bash
export TEST_ENV=qa
npx playwright test
```

```powershell
# 2. TEST_ENV variable, Windows PowerShell
$env:TEST_ENV = 'qa'
npx playwright test
```

`TEST_ENV=qa` loads `.env.qa`, and with no `TEST_ENV` the dev file is loaded. Values already set in the shell are never overridden. A selected environment with no matching file stops with an error instead of falling back to another account. CI reads no file.

Never commit these files. In CI the same values come from GitHub Environments (`dev`, `qa`, `production`).

## Allure report

Runs write results to `allure-results/` (needs Java for the `allure` CLI). Both `allure-results/` and `allure-report/` are gitignored.

Clear the old results first, because the reporter never does:

```bash
# macOS, Linux, Git Bash
rm -rf allure-results
```

```powershell
# Windows PowerShell
Remove-Item -Recurse -Force allure-results
```

Then run the tests and build the report (the same on every system):

```bash
npm test
npm run allure:generate
npm run allure:open
```

- **History:** before `allure:generate`, copy `allure-report/history` into `allure-results/history` and replace the old folder. The name must be exactly `history`. `allure:generate` uses `--clean`, so generating without the copy loses the history. `npm run allure:serve` is a quick look that leaves `allure-report/` alone.
- **Environment info:** the Overview page shows BASE_URL, OS, Node version and run mode, set by `environmentInfo` in `playwright.config.ts`.
- **Categories:** the Categories tab groups failures (network or API timeout, element not found, assertion failure, test error, flaky, skipped) using `allure/categories.json`. `allure:generate` and `allure:serve` copy it into `allure-results/` for you. The tab stays empty while every test passes. Edit the file to add or reword a category; the first matching category wins, so keep specific ones above the general ones.
- **Credentials:** Allure keeps every Playwright step, including `Fill "<value>"`, so a report built locally shows the typed email and password: keep it private. In CI, the `merge-reports` job removes traces and videos and replaces both values with `***` before the report is published. Screenshots are not changed, so a failed-login screenshot can still show the email.
- **Labels:** every test gets an epic, feature (folder), story (nearest `describe`) and severity (`@smoke` is critical, `@regression` normal) from one fixture, so the Behaviors and Severity tabs are filled.

## Conventions

Locator priority is role → label → placeholder → `data-qa` test id → text; no XPath, no `waitForTimeout`, web-first assertions only. Specs import `test`/`expect` from `src/fixtures`. Tests are tagged `@smoke` / `@regression`. Full rules are in [CLAUDE.md](CLAUDE.md).

### API tests

API specs (`tests/e2e/api/`) use the `apiClient` fixture, the API equivalent of a page object. They never call `request` directly and never write an endpoint path.

- **`src/api/ApiClient.ts`** has one method per endpoint (`getProducts()`, `createUser(user)`), returns the parsed JSON body and contains no `expect()`. To cover a new endpoint, add a method there.
- **`tests/e2e/api/api.data.ts`** holds every input (`buildUser()`, `NO_SUCH_USER`) and every expected value (`RESPONSES`, `MESSAGES`, `PRODUCT_SHAPE`). Specs contain only steps and assertions such as `expect(body).toMatchObject(RESPONSES.notSupported)`.
- The API always answers HTTP 200; the real status is `responseCode` in the body, so assert on that.
- Tests that create accounts use a random user from `buildUser()` and delete it in `afterEach`. They never touch the shared `AE_*` account.

## CI

`.github/workflows/ci.yml` picks the environment and tag filter from the trigger, then runs the tests in 2 shards on 3 browsers and merges the results into one report.

```mermaid
flowchart LR
  trig["PR / develop / release/** / release published / manual"] --> cfg["config: environment + tag filter"]
  cfg --> sc["static checks: typecheck, lint, format"]
  sc --> t1["test shard 1/2"]
  sc --> t2["test shard 2/2"]
  t1 --> m["merge-reports"]
  t2 --> m
  m --> out["Playwright HTML + Allure report + pass rate in run summary"]
```

| Trigger                            | Environment  | Tests                    |
| ---------------------------------- | ------------ | ------------------------ |
| Pull request, push to `develop`    | `dev`        | `@smoke`                 |
| Push to `release/**`               | `qa`         | `@smoke` + `@regression` |
| GitHub Release published           | `production` | `@smoke`                 |
| Manual (Actions tab, Run workflow) | your choice  | per environment above    |

- **Secrets:** add `AE_EMAIL`, `AE_PASSWORD`, `AE_NAME` as repository secrets. A GitHub Environment (`dev`, `qa`, `production`) can override them, and can set its own `BASE_URL`.
- **Reports:** download `playwright-report` and `allure-report` from the run page. The run summary shows the pass rate. The latest Allure report is also published to GitHub Pages by the `publish-report` job (turn Pages on once: Settings, Pages, Source: GitHub Actions).
- **Visual tests:** screenshots are per platform (`-win32.png` locally, `-linux.png` in CI). Run **Update visual snapshots** from the Actions tab to regenerate the Linux ones after an intended UI change.
- **Pre-commit:** Husky + lint-staged run ESLint and Prettier on staged files and the typecheck on the project before each commit.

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
