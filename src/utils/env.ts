/**
 * Typed access to environment variables. Values are read lazily so that importing this
 * file (e.g. from playwright.config.ts) never throws when credentials are not set.
 */
function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing environment variable ${name}. Copy .env.example to .env and fill it in.`,
    );
  }
  return value;
}

// Getters, not plain values: playwright.config.ts loads the .env files after importing this
// module, so values read at import time would miss them.
export const env = {
  /** Which environment file to load: TEST_ENV=qa loads .env.qa. Unset means dev locally and no file in CI. */
  get testEnv(): string | undefined {
    return process.env.TEST_ENV || undefined;
  },
  get baseURL(): string {
    return process.env.BASE_URL || 'https://automationexercise.com';
  },
  get headed(): boolean {
    return process.env.HEADED === 'true';
  },
  get email(): string {
    return required('AE_EMAIL');
  },
  get password(): string {
    return required('AE_PASSWORD');
  },
  get name(): string {
    return required('AE_NAME');
  },
};

/** Where tests/auth.setup.ts saves the logged-in session (gitignored). */
export const STORAGE_STATE = 'playwright/.auth/user.json';
