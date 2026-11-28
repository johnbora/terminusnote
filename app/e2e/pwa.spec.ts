import { expect, test } from '@playwright/test'

// Runs against the production build (vite preview), SPEC §3: installable PWA for the iPad.

test('serves the install manifest', async ({ request }) => {
  const res = await request.get('/manifest.webmanifest')
  expect(res.ok()).toBe(true)
  const manifest = (await res.json()) as {
    name: string
    display: string
    icons: { sizes: string; purpose?: string }[]
  }
  expect(manifest.name).toBe('TerminusNote')
  expect(manifest.display).toBe('standalone')
  expect(manifest.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable')).toBe(true)
})

test('registers the offline service worker', async ({ page }) => {
  await page.goto('/')
  const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope)
  expect(scope).toBe('http://localhost:4173/')
})

test('the production build boots to the canvas', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.tl-canvas')).toBeVisible()
  await expect(page.getByRole('tab', { name: 'DRAW' })).toBeVisible()
})
