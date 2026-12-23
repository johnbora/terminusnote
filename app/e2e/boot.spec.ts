import { expect, test, type Page } from '@playwright/test'

// SPEC §8 P0: the app boots to an empty canvas inside the F14.3 chrome skeleton.

async function shapeCount(page: Page): Promise<number> {
  return page.evaluate(() => window.tnEditor?.getCurrentPageShapeIds().size ?? -1)
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.tl-canvas')).toBeVisible()
  await page.waitForFunction(() => window.tnEditor !== undefined)
})

test('boots to an empty canvas inside the chrome', async ({ page }) => {
  for (const domain of ['DRAW', 'STRUCTURE', 'THINK']) {
    await expect(page.getByRole('tab', { name: domain })).toBeVisible()
  }
  await expect(page.getByTestId('status-bar')).toContainText('SCHEMA 1')
  await expect(page.getByRole('textbox', { name: 'Command line' })).toBeVisible()
  expect(await shapeCount(page)).toBe(0)
  await expect(page).toHaveTitle('TerminusNote')
})

test('status bar tracks the pointer in page coordinates', async ({ page }) => {
  const box = (await page.locator('.tl-canvas').boundingBox())!
  const x = page.getByTestId('coord-x')
  await page.mouse.move(box.x + 100, box.y + 100)
  const first = await x.textContent()
  await page.mouse.move(box.x + 400, box.y + 100)
  await expect(x).not.toHaveText(first ?? '')
})

test('Select, Hand and Draw switch the tool; later tools are disabled placeholders', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'HAND' }).click()
  await expect(page.getByRole('button', { name: 'HAND' })).toHaveAttribute('aria-pressed', 'true')
  expect(await page.evaluate(() => window.tnEditor?.getCurrentToolId())).toBe('hand')

  const erase = page.getByRole('button', { name: 'ERASE' })
  await expect(erase).toBeDisabled()
  await expect(erase).toHaveAttribute('title', /P1/)

  await page.getByRole('tab', { name: 'STRUCTURE' }).click()
  await expect(page.getByRole('tab', { name: 'STRUCTURE' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await expect(page.getByRole('button', { name: 'TABLE' })).toBeDisabled()
})

test('the Draw tool makes a stroke on the canvas', async ({ page }) => {
  await page.getByRole('button', { name: 'DRAW', exact: true }).click()
  const box = (await page.locator('.tl-canvas').boundingBox())!
  await page.mouse.move(box.x + 200, box.y + 200)
  await page.mouse.down()
  await page.mouse.move(box.x + 260, box.y + 240, { steps: 8 })
  await page.mouse.move(box.x + 320, box.y + 210, { steps: 8 })
  await page.mouse.up()
  await expect.poll(() => shapeCount(page)).toBe(1)
})

test('command line keeps history; Esc clears the line', async ({ page }) => {
  const line = page.getByRole('textbox', { name: 'Command line' })
  await line.click()
  await line.fill('foo')
  await line.press('Enter')
  await expect(page.getByTestId('command-echo')).toContainText('foo')
  await line.fill('bar')
  await line.press('Enter')
  await line.press('ArrowUp')
  await expect(line).toHaveValue('bar')
  await line.press('ArrowUp')
  await expect(line).toHaveValue('foo')
  await line.press('ArrowDown')
  await expect(line).toHaveValue('bar')
  await line.press('Escape')
  await expect(line).toHaveValue('')
  expect(await shapeCount(page)).toBe(0)
})

test('MODEL / PAPER switches the theme', async ({ page }) => {
  const canvasVar = () =>
    page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--tn-canvas').trim(),
    )
  expect(await canvasVar()).toBe('#121A2A')
  await page.getByRole('button', { name: /MODEL/ }).click()
  expect(await canvasVar()).toBe('#FFFFFF')
  await expect(page.locator('html')).toHaveAttribute('data-space', 'PAPER')
  expect(await page.evaluate(() => window.tnEditor?.getColorMode())).toBe('light')
})

test('UI fonts load from the bundle', async ({ page }) => {
  const loaded = await page.evaluate(async () => {
    const faces = await Promise.all([
      document.fonts.load('600 12px "IBM Plex Sans Condensed"'),
      document.fonts.load('400 12px "IBM Plex Mono"'),
      document.fonts.load('italic 800 20px "Barlow Condensed"'),
    ])
    return faces.map((f) => f.length)
  })
  expect(loaded.every((n) => n > 0)).toBe(true)
})
