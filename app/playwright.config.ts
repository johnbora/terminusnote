import { defineConfig, devices } from '@playwright/test'

// Containers with a preinstalled Chromium set PW_CHROMIUM_EXECUTABLE; elsewhere
// Playwright uses the browsers from `playwright install`.
const chromiumPath = process.env.PW_CHROMIUM_EXECUTABLE
const chromiumLaunch = chromiumPath ? { executablePath: chromiumPath } : {}

// TN_HTTP=1 keeps the servers on plain http even when mkcert certificates exist.
const serverEnv = { TN_HTTP: '1' }

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { trace: 'off' },
  projects: [
    {
      name: 'chromium',
      testIgnore: /pwa\.spec/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'http://localhost:5173',
        launchOptions: chromiumLaunch,
      },
    },
    {
      name: 'webkit',
      testIgnore: /pwa\.spec/,
      use: { ...devices['Desktop Safari'], baseURL: 'http://localhost:5173' },
    },
    {
      name: 'pwa',
      testMatch: /pwa\.spec/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'http://localhost:4173',
        launchOptions: chromiumLaunch,
      },
    },
  ],
  webServer: [
    {
      command: 'pnpm dev',
      url: 'http://localhost:5173',
      reuseExistingServer: !process.env.CI,
      env: serverEnv,
      timeout: 120_000,
    },
    {
      command: 'pnpm build && pnpm preview',
      url: 'http://localhost:4173',
      reuseExistingServer: !process.env.CI,
      env: serverEnv,
      timeout: 300_000,
    },
  ],
})
