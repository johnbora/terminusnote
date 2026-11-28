import { expect, test } from '@playwright/test'

test('boot logs no errors', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto('/')
  await expect(page.locator('.tl-canvas')).toBeVisible()
  await page.waitForTimeout(500)
  expect(errors).toEqual([])
})
