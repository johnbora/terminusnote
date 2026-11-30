import { _electron as electron, expect, test } from '@playwright/test'
import { resolve } from 'node:path'

// SPEC §8 P0: the Electron app boots to an empty canvas. Run after `electron-vite build`.

test('desktop app opens a TerminusNote window with the canvas', async () => {
  const args = [resolve('out/main/index.js')]
  // Linux CI runners and root containers cannot use Chromium's setuid sandbox.
  const isRoot = typeof process.getuid === 'function' && process.getuid() === 0
  if (process.platform === 'linux' && (process.env.CI || isRoot)) args.unshift('--no-sandbox')

  const app = await electron.launch({ args })
  try {
    const win = await app.firstWindow()
    await expect(win.locator('.tl-canvas')).toBeVisible({ timeout: 30_000 })
    await expect(win).toHaveTitle('TerminusNote')
    await expect(win.getByRole('tab', { name: 'DRAW' })).toBeVisible()
    await expect(win.getByTestId('status-bar')).toContainText('SCHEMA 1')
    const hasWorker = await win.evaluate('navigator.serviceWorker?.controller != null')
    expect(hasWorker).toBe(false)
  } finally {
    await app.close()
  }
})
