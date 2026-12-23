import assert from 'node:assert/strict'
import { test } from 'node:test'
import { analyze, parseCsv } from './analyze.mjs'

const csv = `condition,stroke,frames,fps,device,ipados,notes
pencilkit,1,4,240,iPad,18,
pencilkit,2,5,240,iPad,18,
raw,1,7,240,iPad,18,
raw,2,8,240,iPad,18,
tldraw,1,9,240,iPad,18,
tldraw,2,10,240,iPad,18,`

const committed = { killMs: 15, changeMs: 8, committedBeforeFilming: true }

test('frames at 240 fps become milliseconds per condition', () => {
  const r = analyze(parseCsv(csv), committed)
  assert.equal(r.stats.pencilkit.medianMs, 18.8)
  assert.equal(r.stats.tldraw.medianMs, 39.6)
  assert.equal(r.gapVsNativeMs, 20.8)
})

test('a gap above the kill threshold is a kill', () => {
  assert.match(analyze(parseCsv(csv), committed).verdict, /^kill/)
})

test('within the kill threshold but far behind raw canvas is a change', () => {
  assert.match(analyze(parseCsv(csv), { ...committed, killMs: 25, changeMs: 5 }).verdict, /^change/)
})

test('no verdict unless the threshold was committed before filming', () => {
  assert.match(
    analyze(parseCsv(csv), { killMs: 15, committedBeforeFilming: false }).verdict,
    /^no verdict/,
  )
  assert.match(
    analyze(parseCsv(csv), { killMs: null, committedBeforeFilming: true }).verdict,
    /^no verdict/,
  )
})
