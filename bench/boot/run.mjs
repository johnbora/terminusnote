// Boot benchmark: production build, cold loads in headless Chromium, time from navigation
// start to the `tn:canvas-ready` mark (tldraw editor mounted). P0 baseline.
import { chromium } from '@playwright/test'
import { fileURLToPath } from 'node:url'
import { build, preview } from 'vite'
import { commit, hardware, percentile, writeResult } from '../lib.mjs'

const SAMPLES = Number(process.env.BENCH_SAMPLES ?? 15)
const PORT = 4174
const appDir = fileURLToPath(new URL('../../app/', import.meta.url))
const configFile = `${appDir}vite.config.ts`

process.env.TN_HTTP = '1'
await build({ root: appDir, configFile, logLevel: 'warn' })
const server = await preview({
  root: appDir,
  configFile,
  logLevel: 'warn',
  preview: { port: PORT, strictPort: true, host: '127.0.0.1' },
})

const executablePath = process.env.PW_CHROMIUM_EXECUTABLE
const browser = await chromium.launch(executablePath ? { executablePath } : {})
const samples = []
try {
  for (let i = 0; i < SAMPLES; i++) {
    const context = await browser.newContext({ serviceWorkers: 'block' })
    const page = await context.newPage()
    await page.goto(`http://127.0.0.1:${PORT}/`)
    const ms = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const read = () => {
            const mark = performance.getEntriesByName('tn:canvas-ready')[0]
            if (mark) resolve(mark.startTime)
            else requestAnimationFrame(read)
          }
          read()
        }),
    )
    samples.push(ms)
    await context.close()
  }
} finally {
  await browser.close()
  await new Promise((resolve) => server.httpServer.close(resolve))
}

const sorted = [...samples].sort((a, b) => a - b)
const round = (n) => Math.round(n * 10) / 10
const result = {
  bench: 'boot',
  description: 'Cold load of the production PWA build to tldraw editor mounted (tn:canvas-ready).',
  commit: commit(),
  date: new Date().toISOString(),
  hardware: hardware(),
  runtime: { node: process.version, browser: `chromium ${browser.version()}` },
  samples: SAMPLES,
  metrics: {
    'boot.canvasReady.p50': { value: round(percentile(sorted, 50)), unit: 'ms' },
    'boot.canvasReady.p95': { value: round(percentile(sorted, 95)), unit: 'ms' },
    'boot.canvasReady.min': { value: round(sorted[0]), unit: 'ms' },
    'boot.canvasReady.max': { value: round(sorted[sorted.length - 1]), unit: 'ms' },
  },
}
console.log(
  `boot: p50 ${result.metrics['boot.canvasReady.p50'].value} ms, p95 ${result.metrics['boot.canvasReady.p95'].value} ms (${SAMPLES} samples)`,
)
console.log(`wrote ${writeResult('boot', result)}`)
