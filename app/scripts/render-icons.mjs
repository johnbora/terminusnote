// Renders the PWA PNG icons from public/icon.svg. Run: node scripts/render-icons.mjs
// Uses PW_CHROMIUM_EXECUTABLE when set (containers with a preinstalled Chromium).
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const publicDir = fileURLToPath(new URL('../public/', import.meta.url))
const svg = readFileSync(`${publicDir}icon.svg`, 'utf8')
const executablePath = process.env.PW_CHROMIUM_EXECUTABLE

// Maskable icons keep the artwork inside the central 80 % safe zone.
const outputs = [
  { file: 'pwa-192.png', size: 192, inset: 0 },
  { file: 'pwa-512.png', size: 512, inset: 0 },
  { file: 'pwa-maskable-512.png', size: 512, inset: 0.12 },
  { file: 'apple-touch-icon.png', size: 180, inset: 0 },
]

const browser = await chromium.launch(executablePath ? { executablePath } : {})
for (const { file, size, inset } of outputs) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  const pad = Math.round(size * inset)
  await page.setContent(
    `<html><body style="margin:0;background:#121A2A">` +
      `<div style="padding:${pad}px;width:${size - 2 * pad}px;height:${size - 2 * pad}px">` +
      svg.replace('<svg ', '<svg width="100%" height="100%" ') +
      `</div></body></html>`,
  )
  await page.screenshot({ path: `${publicDir}${file}` })
  await page.close()
}
await browser.close()
console.log(`Rendered ${outputs.length} icons to ${publicDir}`)
