// Analyses the filmed Pencil latency strokes (docs/research/data/pencil-latency.csv) against
// the owner's pre-registered threshold (docs/research/data/pencil-threshold.json).
// Usage: node latency/analyze.mjs [csvPath] [thresholdPath]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export function parseCsv(text) {
  const [header, ...lines] = text.trim().split(/\r?\n/)
  const cols = header.split(',')
  return lines
    .filter((l) => l.trim())
    .map((l) => {
      const cells = l.split(',')
      return Object.fromEntries(cols.map((c, i) => [c, cells[i]?.trim() ?? '']))
    })
}

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}
const quantile = (xs, q) => {
  const s = [...xs].sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.max(0, Math.ceil(q * s.length) - 1))]
}

/** rows: { condition: 'pencilkit'|'raw'|'tldraw', frames, fps }; returns per-condition ms stats and a verdict. */
export function analyze(rows, threshold) {
  const byCondition = {}
  for (const r of rows) {
    const ms = (Number(r.frames) * 1000) / Number(r.fps || 240)
    if (!Number.isFinite(ms)) continue
    ;(byCondition[r.condition] ??= []).push(ms)
  }
  const stats = Object.fromEntries(
    Object.entries(byCondition).map(([c, xs]) => [
      c,
      { n: xs.length, medianMs: round(median(xs)), p90Ms: round(quantile(xs, 0.9)) },
    ]),
  )
  const a = stats.pencilkit?.medianMs
  const b = stats.raw?.medianMs
  const c = stats.tldraw?.medianMs
  const gapVsNative = a !== undefined && c !== undefined ? round(c - a) : null
  const gapVsRaw = b !== undefined && c !== undefined ? round(c - b) : null
  let verdict = 'incomplete: need all three conditions'
  if (!threshold?.committedBeforeFilming || typeof threshold.killMs !== 'number') {
    verdict = 'no verdict: the kill threshold was not committed before filming'
  } else if (gapVsNative !== null && gapVsRaw !== null) {
    if (gapVsNative > threshold.killMs)
      verdict = 'kill: the PWA is too far behind native; plan a native iPad app'
    else if (gapVsRaw > threshold.changeMs)
      verdict = 'change: tldraw adds the lag; fix the drawing path, keep the PWA'
    else verdict = 'keep: the PWA is within the threshold'
  }
  return { stats, gapVsNativeMs: gapVsNative, gapVsRawMs: gapVsRaw, threshold, verdict }
}

function round(n) {
  return Math.round(n * 10) / 10
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = new URL('../../', import.meta.url)
  const csv =
    process.argv[2] ?? fileURLToPath(new URL('docs/research/data/pencil-latency.csv', root))
  const thr =
    process.argv[3] ?? fileURLToPath(new URL('docs/research/data/pencil-threshold.json', root))
  const result = analyze(parseCsv(readFileSync(csv, 'utf8')), JSON.parse(readFileSync(thr, 'utf8')))
  const out = fileURLToPath(new URL('./results/', import.meta.url))
  mkdirSync(out, { recursive: true })
  writeFileSync(
    `${out}latency.json`,
    `${JSON.stringify({ date: new Date().toISOString(), ...result }, null, 2)}\n`,
  )
  console.log(JSON.stringify(result, null, 2))
}
