// Raw material for the sync spike: real tldraw records and how many store changes each
// gesture produces, captured from the running app (dev server, synthetic strokes only).
// Usage: start `pnpm dev:pwa` (TN_HTTP=1), then `pnpm --filter @terminusnote/research sync:capture`.
import { chromium } from '@playwright/test'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const BASE = process.env.TN_URL ?? 'http://localhost:5173/'
const out = fileURLToPath(new URL('./fixtures/tldraw-records.json', import.meta.url))
const executablePath = process.env.PW_CHROMIUM_EXECUTABLE

const browser = await chromium.launch(executablePath ? { executablePath } : {})
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } })
await page.goto(BASE)
await page.waitForFunction(() => window.tnEditor !== undefined)

// Count store changes coming from the user, document scope (what the Yjs binding would see).
await page.evaluate(() => {
  window.__changes = { listens: 0, records: 0 }
  window.tnEditor.store.listen(
    (entry) => {
      window.__changes.listens += 1
      window.__changes.records +=
        Object.keys(entry.changes.added).length +
        Object.keys(entry.changes.updated).length +
        Object.keys(entry.changes.removed).length
    },
    { source: 'user', scope: 'document' },
  )
})

const resetCounts = () =>
  page.evaluate(() => {
    window.__changes = { listens: 0, records: 0 }
  })
const counts = () => page.evaluate(() => ({ ...window.__changes }))
const canvas = (await page.locator('.tl-canvas').boundingBox()) ?? { x: 0, y: 0 }

async function stroke(steps, y) {
  await page.evaluate(() => {
    window.tnEditor.setCurrentTool('draw')
  })
  await resetCounts()
  const x0 = canvas.x + 80
  const y0 = canvas.y + y
  await page.mouse.move(x0, y0)
  await page.mouse.down()
  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    await page.mouse.move(x0 + t * 900, y0 + Math.sin(t * Math.PI * 6) * 30)
  }
  await page.mouse.up()
  const c = await counts()
  const record = await page.evaluate(() => {
    const ed = window.tnEditor
    const id = [...ed.getCurrentPageShapeIds()].pop()
    return ed.getShape(id)
  })
  return {
    pointerMoves: steps,
    storeListens: c.listens,
    recordChanges: c.records,
    bytes: JSON.stringify(record).length,
    record,
  }
}

const strokes = []
let y = 80
for (const steps of [20, 60, 150, 400]) {
  strokes.push(await stroke(steps, y))
  y += 120
}

// A rectangle (geo) via the editor, then a drag-move gesture on it.
const geo = await page.evaluate(() => {
  const ed = window.tnEditor
  ed.setCurrentTool('select')
  ed.createShape({ type: 'geo', x: 200, y: 650, props: { w: 240, h: 120, geo: 'rectangle' } })
  const id = [...ed.getCurrentPageShapeIds()].pop()
  ed.select(id)
  return ed.getShape(id)
})
await resetCounts()
const geoScreen = await page.evaluate(() => {
  const ed = window.tnEditor
  const s = ed.pageToScreen({ x: 320, y: 710 })
  return { x: s.x, y: s.y }
})
await page.mouse.move(geoScreen.x, geoScreen.y)
await page.mouse.down()
await page.mouse.move(geoScreen.x + 200, geoScreen.y + 40, { steps: 30 })
await page.mouse.up()
const moveGesture = { pointerMoves: 30, ...(await counts()) }

// A text shape and a sticky note typed through tldraw's own tools (keyboard shortcuts).
async function typed(toolKey, text, at) {
  await page.mouse.click(canvas.x + 20, canvas.y + 20)
  await page.keyboard.press('Escape')
  await page.keyboard.press(toolKey)
  await resetCounts()
  await page.mouse.click(canvas.x + at.x, canvas.y + at.y)
  await page.keyboard.type(text, { delay: 5 })
  await page.keyboard.press('Escape')
  const c = await counts()
  const record = await page.evaluate(() => {
    const ed = window.tnEditor
    const id = [...ed.getCurrentPageShapeIds()].pop()
    return ed.getShape(id)
  })
  return {
    chars: text.length,
    storeListens: c.listens,
    recordChanges: c.records,
    bytes: JSON.stringify(record).length,
    record,
  }
}
const text = await typed('t', 'Canvas splits into file format and nested tables', {
  x: 700,
  y: 650,
})
const note = await typed('n', 'Sync: per-device state files', { x: 1100, y: 650 })

const snapshot = await page.evaluate(() => window.tnEditor.store.serialize('document'))
const recordTypes = {}
for (const r of Object.values(snapshot))
  recordTypes[r.typeName] = (recordTypes[r.typeName] ?? 0) + 1

const result = {
  capturedAt: new Date().toISOString(),
  tldraw: await page.evaluate(
    () => document.querySelector('meta[name="tldraw-version"]')?.content ?? null,
  ),
  provenance: 'Synthetic strokes drawn by Playwright in headless Chromium. No personal content.',
  strokes,
  geo: { bytes: JSON.stringify(geo).length, record: geo },
  moveGesture,
  text,
  note,
  documentSnapshot: { recordTypes, bytes: JSON.stringify(snapshot).length, records: snapshot },
}
writeFileSync(out, `${JSON.stringify(result, null, 2)}\n`)
await browser.close()

for (const s of strokes) {
  console.log(
    `stroke ${s.pointerMoves} moves: ${s.storeListens} store changes, record ${s.bytes} B`,
  )
}
console.log(`move gesture (30 moves): ${moveGesture.listens} store changes`)
console.log(
  `text (${text.chars} chars): ${text.storeListens} changes, ${text.bytes} B · note: ${note.storeListens} changes, ${note.bytes} B`,
)
console.log(`wrote ${out}`)
