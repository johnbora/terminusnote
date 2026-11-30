import { expect, test } from '@playwright/test'

// The raw-canvas latency page must draw, so the owner's iPad measurement isn't wasted.
test('raw latency page draws a stroke', async ({ page }) => {
  await page.goto('/spikes/latency.html')
  const canvas = page.locator('#c')
  await expect(canvas).toBeVisible()
  await page.mouse.move(100, 200)
  await page.mouse.down()
  await page.mouse.move(400, 260, { steps: 20 })
  await page.mouse.up()
  const inked = await page.evaluate(() => {
    const c = document.getElementById('c') as HTMLCanvasElement
    const data = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
    let dark = 0
    for (let i = 0; i < data.length; i += 4) if (data[i]! < 100) dark++
    return dark
  })
  expect(inked).toBeGreaterThan(100)
})
