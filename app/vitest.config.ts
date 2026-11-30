import { defineConfig } from 'vitest/config'

// Unit tests only; browser flows live in e2e/ and run under Playwright.
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
})
