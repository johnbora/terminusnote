// Spike 3b: how big does a page's Yjs state get over six months, and how long does it take
// to load? Change counts per gesture come from the captured tldraw records
// (fixtures/tldraw-records.json: one store change per pointer move while drawing).
//
// Bindings
//   raw        every tldraw store change → Y.Map.set(id, record)   (SPEC §5 as written)
//   coalesced  one Y.Map.set per record per finished gesture
//   perProp    coalesced, each record a nested Y.Map; only changed fields are written
//
// Usage: node sync/growth.mjs [--scenario typical|heavy|both]
import * as Y from 'yjs'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { argv } from 'node:process'
import { performance } from 'node:perf_hooks'

const scenarioArg = argv.includes('--scenario') ? argv[argv.indexOf('--scenario') + 1] : 'both'
const fx = JSON.parse(
  readFileSync(new URL('./fixtures/tldraw-records.json', import.meta.url), 'utf8'),
)

// Measured: draw record bytes grow ~5.5 base64 chars per point; one store change per move.
const STROKE_TEMPLATE = fx.strokes[1].record
const GEO_TEMPLATE = fx.geo.record
const TEXT_TEMPLATE = fx.text.record
const MOVE_CHANGES_PER_GESTURE = fx.moveGesture.listens // 19 for a 30-move drag
const TEXT_CHANGES_PER_EDIT = fx.text.storeListens // 33 for 48 typed characters

const SCENARIOS = {
  // A regular notebook page used three times a week.
  typical: { weeks: 26, sessionsPerWeek: 3, strokes: 40, moves: 15, deletes: 5, textEdits: 3 },
  // A page worked on every day, heavily.
  heavy: { weeks: 26, sessionsPerWeek: 7, strokes: 120, moves: 40, deletes: 15, textEdits: 10 },
}

function mulberry32(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

function makeBinding(kind, doc) {
  const map = doc.getMap('records')
  const write = (id, rec, prev) => {
    if (kind !== 'perProp') return map.set(id, rec)
    let ym = map.get(id)
    if (!ym) {
      ym = new Y.Map()
      map.set(id, ym)
    }
    for (const [k, v] of Object.entries(rec)) {
      if (!prev || JSON.stringify(prev[k]) !== JSON.stringify(v)) ym.set(k, v)
    }
  }
  return {
    map,
    // A gesture is a list of successive record versions; raw writes all, others write the last.
    gesture(id, versions, prev) {
      if (kind === 'raw') {
        let p = prev
        for (const v of versions) {
          doc.transact(() => write(id, v, p))
          p = v
        }
      } else doc.transact(() => write(id, versions[versions.length - 1], prev))
    },
    remove(id) {
      doc.transact(() => map.delete(id))
    },
  }
}

function loadMs(update) {
  const times = []
  for (let i = 0; i < 3; i++) {
    const t = performance.now()
    const d = new Y.Doc()
    Y.applyUpdate(d, update)
    times.push(performance.now() - t)
  }
  return Math.round(times.sort((a, b) => a - b)[1] * 10) / 10
}

function run(scenarioName, kind) {
  const sc = SCENARIOS[scenarioName]
  const rng = mulberry32(42)
  // Two devices (desktop, iPad) alternate sessions and exchange updates after each one.
  const docs = [new Y.Doc(), new Y.Doc()]
  docs[0].clientID = 101
  docs[1].clientID = 202
  const bindings = docs.map((d) => makeBinding(kind, d))
  const live = new Map() // id → current record (ground truth)
  let n = 0
  let changes = 0
  const series = []
  const deltaBytes = [] // one session's changes, encoded as a Yjs update
  const sessions = sc.weeks * sc.sessionsPerWeek
  const started = performance.now()

  for (let s = 0; s < sessions; s++) {
    const dev = s % 2
    const b = bindings[dev]
    for (let i = 0; i < sc.strokes; i++) {
      // Stroke length: 0.3–3 s at ~60 store changes per second (one per animation frame).
      const updates = Math.max(2, Math.round((0.3 + rng() * 2.7) * 60))
      const rec = structuredClone(STROKE_TEMPLATE)
      rec.id = `shape:s${n++}`
      rec.x = Math.round(rng() * 4000)
      rec.y = Math.round(rng() * 4000)
      let path = ''
      const versions = []
      for (let u = 0; u < updates; u++) {
        for (let k = 0; k < 6; k++) path += B64[Math.floor(rng() * 64)]
        versions.push({
          ...rec,
          props: {
            ...rec.props,
            segments: [{ type: 'free', path, dim: 2 }],
            isComplete: u === updates - 1,
          },
        })
      }
      b.gesture(rec.id, versions, null)
      live.set(rec.id, versions[versions.length - 1])
      changes += versions.length
    }
    if (s % 4 === 0) {
      // Now and then a shape or a text box.
      const base = rng() < 0.5 ? GEO_TEMPLATE : TEXT_TEMPLATE
      const rec = { ...structuredClone(base), id: `shape:g${n++}` }
      b.gesture(rec.id, [rec], null)
      live.set(rec.id, rec)
    }
    const ids = () => [...live.keys()]
    for (let i = 0; i < sc.moves && live.size; i++) {
      const id = ids()[Math.floor(rng() * live.size)]
      const prev = live.get(id)
      const versions = []
      let cur = prev
      for (let u = 0; u < MOVE_CHANGES_PER_GESTURE; u++) {
        cur = { ...cur, x: cur.x + 3, y: cur.y + 1 }
        versions.push(cur)
      }
      b.gesture(id, versions, prev)
      live.set(id, cur)
      changes += versions.length
    }
    for (let i = 0; i < sc.textEdits; i++) {
      const textIds = ids().filter((id) => live.get(id).type === 'text')
      if (!textIds.length) break
      const id = textIds[Math.floor(rng() * textIds.length)]
      const prev = live.get(id)
      const versions = []
      let cur = prev
      for (let u = 0; u < TEXT_CHANGES_PER_EDIT; u++) {
        cur = { ...cur, props: { ...cur.props, w: cur.props.w + 1 } }
        versions.push(cur)
      }
      b.gesture(id, versions, prev)
      live.set(id, cur)
      changes += versions.length
    }
    for (let i = 0; i < sc.deletes && live.size; i++) {
      const id = ids()[Math.floor(rng() * live.size)]
      b.remove(id)
      live.delete(id)
      changes += 1
    }
    // Session end: devices exchange their updates.
    const sv0 = Y.encodeStateVector(docs[0])
    const sv1 = Y.encodeStateVector(docs[1])
    const delta = Y.encodeStateAsUpdate(docs[dev], dev === 0 ? sv1 : sv0)
    deltaBytes.push(delta.length)
    Y.applyUpdate(docs[1], Y.encodeStateAsUpdate(docs[0], sv1))
    Y.applyUpdate(docs[0], Y.encodeStateAsUpdate(docs[1], sv0))

    const month = Math.floor((s + 1) / (sessions / 6))
    if ((s + 1) % Math.round(sessions / 6) === 0 || s === sessions - 1) {
      const update = Y.encodeStateAsUpdate(docs[0])
      const liveBytes = JSON.stringify([...live.values()]).length
      series.push({
        month: Math.min(6, month),
        liveRecords: live.size,
        storeChanges: changes,
        stateBytes: update.length,
        liveJsonBytes: liveBytes,
        overhead: Math.round((update.length / liveBytes) * 100) / 100,
        loadMs: loadMs(update),
        sessionDeltaMedianBytes: [...deltaBytes].sort((a, b) => a - b)[
          Math.floor(deltaBytes.length / 2)
        ],
      })
    }
  }
  const last = series[series.length - 1]
  return {
    scenario: scenarioName,
    binding: kind,
    seconds: Math.round((performance.now() - started) / 100) / 10,
    final: last,
    series,
  }
}

const names = scenarioArg === 'both' ? ['typical', 'heavy'] : [scenarioArg]
const results = []
for (const name of names) {
  for (const kind of ['raw', 'coalesced', 'perProp']) {
    const r = run(name, kind)
    results.push(r)
    const f = r.final
    console.log(
      `${name.padEnd(8)} ${kind.padEnd(10)} records ${String(f.liveRecords).padStart(6)}  changes ${String(f.storeChanges).padStart(8)}  state ${(f.stateBytes / 1e6).toFixed(2)} MB  live ${(f.liveJsonBytes / 1e6).toFixed(2)} MB  load ${f.loadMs} ms  session delta ${(f.sessionDeltaMedianBytes / 1e3).toFixed(0)} KB  (${r.seconds}s)`,
    )
  }
}
const outDir = fileURLToPath(new URL('./results/', import.meta.url))
mkdirSync(outDir, { recursive: true })
writeFileSync(
  `${outDir}growth.json`,
  `${JSON.stringify({ date: new Date().toISOString(), yjs: '13.6.33', node: process.version, scenarios: SCENARIOS, results }, null, 2)}\n`,
)
