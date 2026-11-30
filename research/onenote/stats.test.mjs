import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { aggregate, pageStats, splitPage } from './stats.mjs'

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8')

test('nested tables: depth, merges, outlines, images, PDF printouts', () => {
  const s = pageStats(splitPage(fixture('nested.page')))
  assert.deepEqual(s.tables.map((t) => t.depth).sort(), [1, 2, 3])
  const outer = s.tables.find((t) => t.depth === 1)
  assert.equal(outer.colspan, 1)
  assert.equal(outer.rows, 2)
  assert.equal(outer.maxCells, 3)
  assert.equal(s.outlines, 2)
  assert.equal(s.images, 1)
  assert.equal(s.pdfObjects, 1)
  assert.equal(s.width, 1200)
  assert.equal(s.height, 1000)
})

test('handwriting: InkML strokes and points from the multipart page', () => {
  const s = pageStats(splitPage(fixture('ink.page')))
  assert.equal(s.inkStrokes, 2)
  assert.deepEqual(s.pointsPerStroke, [4, 2])
  assert.equal(s.tables.length, 0)
})

test('aggregate output holds numbers only: no text from the notes leaks', () => {
  const pages = readdirSync(new URL('./fixtures/', import.meta.url))
    .filter((f) => f.endsWith('.page'))
    .map((f) => pageStats(splitPage(fixture(f))))
  const out = aggregate(pages)
  const json = JSON.stringify(out)
  assert.ok(!/zebraquartzmarker|shopping|eggs|planning|handwriting/i.test(json))
  const walk = (v, path) => {
    if (typeof v === 'number') return
    assert.ok(v && typeof v === 'object' && !Array.isArray(v), `non-number leaf at ${path}`)
    for (const [k, x] of Object.entries(v)) {
      assert.match(k, /^[A-Za-z0-9]+$/, `unexpected key ${k} at ${path}`)
      walk(x, `${path}.${k}`)
    }
  }
  walk(out, 'root')
  assert.equal(out.pages, 3)
  assert.equal(out.pagesWith.nestedTables, 1)
  assert.equal(out.tables.depthHistogram[3], 1)
})
