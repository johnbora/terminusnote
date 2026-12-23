// Spike 3: seeded fault simulation of the SPEC F6 sync design.
// tldraw records live in a Y.Map (one value per record); each device writes its full Yjs
// state to its own S3 key; devices LIST + GET the others' keys and merge.
//
// Modes
//   v1  SPEC as written: human devices PUT their key unconditionally; the two agent
//       instances share one key and PUT with If-Match (reload, merge, retry on 412).
//   v2  every device PUTs with If-Match (If-None-Match: * for the first write).
//
// Usage: node sync/sim.mjs --mode v1|v2|both --seeds 10000 [--seed 123] [--steps 200]
import * as Y from 'yjs'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { argv } from 'node:process'

const args = Object.fromEntries(
  argv
    .slice(2)
    .reduce(
      (acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1]]] : acc),
      [],
    ),
)
const MODES = args.mode === 'both' || !args.mode ? ['v1', 'v2'] : [args.mode]
const SEEDS = Number(args.seeds ?? 10000)
const ONE_SEED = args.seed !== undefined ? Number(args.seed) : null
const STEPS = Number(args.steps ?? 200)
const fixtures = JSON.parse(
  readFileSync(new URL('./fixtures/tldraw-records.json', import.meta.url), 'utf8'),
)

// ── deterministic randomness ───────────────────────────────────────────────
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

// ── records shaped like the captured tldraw records ────────────────────────
function makeRecordFactory(rng) {
  let n = 0
  const draw = fixtures.strokes[1].record
  const geo = fixtures.geo.record
  const text = fixtures.text.record
  const id = () => `shape:${(n++).toString(36)}${Math.floor(rng() * 1e9).toString(36)}`
  const path = (points) => {
    let s = ''
    for (let i = 0; i < Math.round(points * 5.5); i++) s += B64[Math.floor(rng() * 64)]
    return s
  }
  return {
    create() {
      const r = rng()
      const base = r < 0.7 ? draw : r < 0.85 ? geo : text
      const rec = structuredClone(base)
      rec.id = id()
      rec.x = Math.round(rng() * 4000)
      rec.y = Math.round(rng() * 4000)
      if (rec.type === 'draw')
        rec.props.segments = [{ type: 'free', path: path(20 + Math.floor(rng() * 380)), dim: 2 }]
      return rec
    },
    update(rec) {
      const next = structuredClone(rec)
      const r = rng()
      if (r < 0.6) {
        next.x += Math.round(rng() * 200 - 100)
        next.y += Math.round(rng() * 200 - 100)
      } else if (r < 0.8)
        next.props.color = ['black', 'blue', 'red', 'green'][Math.floor(rng() * 4)]
      else next.props.size = ['s', 'm', 'l', 'xl'][Math.floor(rng() * 4)]
      return next
    },
  }
}

const stable = (v) =>
  JSON.stringify(v, (_k, x) =>
    x && typeof x === 'object' && !Array.isArray(x)
      ? Object.fromEntries(Object.entries(x).sort())
      : x,
  )

// ── S3 with ETags and conditional writes (strongly consistent, like S3 since 2020) ──
class S3 {
  objects = new Map()
  seq = 0
  put(key, body, cond) {
    const cur = this.objects.get(key)
    if (cond?.ifNoneMatch && cur) return { status: 412 }
    if (cond?.ifMatch && (!cur || cur.etag !== cond.ifMatch)) return { status: 412 }
    const etag = `"${++this.seq}"`
    this.objects.set(key, { body, etag })
    return { status: 200, etag }
  }
  get(key) {
    const cur = this.objects.get(key)
    return cur ? { status: 200, body: cur.body, etag: cur.etag } : { status: 404 }
  }
  list() {
    return { status: 200, items: [...this.objects].map(([key, o]) => ({ key, etag: o.etag })) }
  }
}

function runSeed(seed, mode) {
  const rng = mulberry32(seed)
  const records = makeRecordFactory(rng)
  const s3 = new S3()
  // Fault levels vary per seed for coverage.
  const fault = {
    dropReq: rng() * 0.2,
    dropResp: rng() * 0.2,
    dup: rng() * 0.1,
    maxDelay: 1 + Math.floor(rng() * 10),
  }
  const TIMEOUT = 12
  let now = 0
  let queue = []
  const at = (time, fn) => queue.push({ time, fn, order: rng() })

  // Network: a request may be lost, delayed, duplicated; its response may be lost.
  function call(op, onResult) {
    let settled = false
    const settle = (res) => {
      if (settled) return
      settled = true
      onResult(res)
    }
    at(now + TIMEOUT, () => settle({ status: 'timeout' }))
    if (rng() < fault.dropReq) return
    const d1 = 1 + Math.floor(rng() * fault.maxDelay)
    at(now + d1, () => {
      const res = op()
      if (rng() < fault.dropResp) return
      at(now + 1 + Math.floor(rng() * fault.maxDelay), () => settle(res))
    })
    if (rng() < fault.dup) at(now + d1 + 1 + Math.floor(rng() * fault.maxDelay * 2), () => op())
  }

  const conditionalHumans = mode === 'v2'
  const devices = [
    { name: 'desktop', key: 'docs/page/desktop', human: true },
    { name: 'ipad', key: 'docs/page/ipad', human: true },
    { name: 'agent-1', key: 'docs/page/agent-keeper', human: false },
    { name: 'agent-2', key: 'docs/page/agent-keeper', human: false },
  ].map((d) => ({
    ...d,
    doc: new Y.Doc(),
    myEtag: null,
    seen: new Map(),
    dirty: false,
    pushing: false,
    pulling: false,
    lastOp: -99,
  }))
  for (const d of devices) {
    // Yjs breaks ties by client ID; derive it from the seed so every run replays exactly.
    d.doc.clientID = 1 + Math.floor(rng() * 2 ** 30)
    d.map = d.doc.getMap('records')
  }

  const created = new Set()
  const deleted = new Set()
  const written = new Map() // id → Set of stable JSON values written by any device

  function localOp(d) {
    const live = [...d.map.keys()]
    const r = rng()
    if (r < 0.35 || live.length === 0) {
      const rec = records.create()
      d.map.set(rec.id, rec)
      created.add(rec.id)
      written.set(rec.id, new Set([stable(rec)]))
      // A stroke's intermediate store changes (the binding sees every one).
      for (let i = 0; i < 3; i++) {
        const mid = records.update(rec)
        d.map.set(rec.id, mid)
        written.get(rec.id).add(stable(mid))
      }
    } else if (r < 0.8) {
      const id = live[Math.floor(rng() * live.length)]
      const next = records.update(d.map.get(id))
      d.map.set(id, next)
      written.get(id).add(stable(next))
    } else {
      const id = live[Math.floor(rng() * live.length)]
      d.map.delete(id)
      deleted.add(id)
    }
    d.dirty = true
    d.lastOp = now
  }

  function push(d) {
    if (d.pushing || !d.dirty) return
    d.pushing = true
    const body = Y.encodeStateAsUpdate(d.doc)
    const conditional = !d.human || conditionalHumans
    const cond = conditional
      ? d.myEtag
        ? { ifMatch: d.myEtag }
        : { ifNoneMatch: true }
      : undefined
    d.dirty = false
    const opsBefore = d.lastOp
    call(
      () => s3.put(d.key, body, cond),
      (res) => {
        if (res.status === 200) {
          d.myEtag = res.etag
          d.pushing = false
          if (d.lastOp !== opsBefore) d.dirty = true
          return
        }
        if (res.status === 412) {
          // Someone else (or our own lost-response write) moved the key: reload, merge, retry.
          call(
            () => s3.get(d.key),
            (g) => {
              if (g.status === 200) {
                Y.applyUpdate(d.doc, g.body)
                d.myEtag = g.etag
              } else if (g.status === 404) d.myEtag = null
              d.dirty = true
              d.pushing = false
            },
          )
          return
        }
        d.dirty = true // timeout: unknown outcome, push again
        d.pushing = false
      },
    )
  }

  function pull(d) {
    if (d.pulling) return
    d.pulling = true
    call(
      () => s3.list(),
      (res) => {
        if (res.status !== 200) {
          d.pulling = false
          return
        }
        const changed = res.items.filter(
          (it) =>
            (it.key !== d.key || !d.human) &&
            it.etag !== d.seen.get(it.key) &&
            it.etag !== (it.key === d.key ? d.myEtag : null),
        )
        let pending = changed.length
        if (pending === 0) d.pulling = false
        for (const it of changed) {
          call(
            () => s3.get(it.key),
            (g) => {
              if (g.status === 200) {
                Y.applyUpdate(d.doc, g.body)
                d.seen.set(it.key, g.etag)
              }
              if (--pending === 0) d.pulling = false
            },
          )
        }
      },
    )
  }

  function drain(untilTime) {
    while (true) {
      queue.sort((a, b) => a.time - b.time || a.order - b.order)
      const ev = queue[0]
      if (!ev || ev.time > untilTime) break
      queue.shift()
      now = Math.max(now, ev.time)
      ev.fn()
    }
    now = untilTime
  }

  // Chaos phase.
  for (let t = 0; t < STEPS; t++) {
    for (const d of devices) {
      if (rng() < (d.human ? 0.3 : 0.15)) localOp(d)
      if (now - d.lastOp >= 3 && rng() < 0.7) push(d)
      if (rng() < 0.2) pull(d)
    }
    drain(now + 1)
  }

  const chaosFault = { ...fault }
  // Healing phase: the network becomes perfect; nobody edits any more.
  Object.assign(fault, { dropReq: 0, dropResp: 0, dup: 0, maxDelay: 1 })
  drain(now + TIMEOUT * 3)
  let rounds = 0
  const same = () => {
    const first = stable(devices[0].map.toJSON())
    return devices.every((d) => stable(d.map.toJSON()) === first)
  }
  for (; rounds < 40; rounds++) {
    for (const d of devices) push(d)
    drain(now + TIMEOUT * 2)
    for (const d of devices) pull(d)
    drain(now + TIMEOUT * 2)
    if (same() && devices.every((d) => !d.dirty && !d.pushing)) break
  }

  function debugState() {
    const ref = new Set(Object.keys(devices[0].map.toJSON()))
    return {
      devices: devices.map((d) => {
        const keys = new Set(Object.keys(d.map.toJSON()))
        return {
          name: d.name,
          records: keys.size,
          onlyHere: [...keys].filter((k) => !ref.has(k)).length,
          missingVsDesktop: [...ref].filter((k) => !keys.has(k)).length,
          dirty: d.dirty,
          pushing: d.pushing,
          pulling: d.pulling,
          myEtag: d.myEtag,
          seen: Object.fromEntries(d.seen),
        }
      }),
      s3: [...s3.objects].map(([key, o]) => {
        const doc = new Y.Doc()
        Y.applyUpdate(doc, o.body)
        return { key, etag: o.etag, records: doc.getMap('records').size }
      }),
    }
  }
  const final = devices[0].map.toJSON()
  const finalIds = new Set(Object.keys(final))
  const converged = same()
  const missing = [...created].filter((id) => !deleted.has(id) && !finalIds.has(id))
  const corrupt = Object.entries(final)
    .filter(([id, v]) => !written.get(id)?.has(stable(v)))
    .map(([id]) => id)
  const resurrected = [...deleted].filter((id) => finalIds.has(id)).length

  // Durability: S3 alone (every key merged) must hold everything the devices hold.
  const fromS3 = new Y.Doc()
  for (const o of s3.objects.values()) Y.applyUpdate(fromS3, o.body)
  const durable = stable(fromS3.getMap('records').toJSON()) === stable(final)

  return {
    seed,
    converged,
    missing: missing.length,
    corrupt: corrupt.length,
    durable,
    resurrected,
    deletes: deleted.size,
    healRounds: rounds,
    records: finalIds.size,
    fault: chaosFault,
    ...(process.env.SIM_DEBUG ? { debug: debugState() } : {}),
  }
}

function summarize(mode, results) {
  const n = results.length
  const fails = (pred) => results.filter(pred).map((r) => r.seed)
  const rounds = results.map((r) => r.healRounds).sort((a, b) => a - b)
  const pct = (p) => rounds[Math.min(n - 1, Math.ceil((p / 100) * n) - 1)]
  const nonConverged = fails((r) => !r.converged)
  const missing = fails((r) => r.missing > 0)
  const corrupt = fails((r) => r.corrupt > 0)
  const notDurable = fails((r) => !r.durable)
  const deletes = results.reduce((s, r) => s + r.deletes, 0)
  const resurrected = results.reduce((s, r) => s + r.resurrected, 0)
  return {
    mode,
    seeds: n,
    steps: STEPS,
    convergenceRate: (n - nonConverged.length) / n,
    nonConvergedSeeds: nonConverged.slice(0, 20),
    nonConvergedCount: nonConverged.length,
    missingRecordSeeds: missing.slice(0, 20),
    missingRecordCount: missing.length,
    corruptValueCount: corrupt.length,
    s3DurabilityFailures: notDurable.length,
    s3DurabilityFailureSeeds: notDurable.slice(0, 20),
    healRounds: { p50: pct(50), p95: pct(95), max: rounds[n - 1] },
    resurrectedAfterDelete: { resurrected, deletes, rate: deletes ? resurrected / deletes : 0 },
  }
}

if (ONE_SEED !== null) {
  for (const mode of MODES) console.dir({ mode, ...runSeed(ONE_SEED, mode) }, { depth: 6 })
} else {
  const outDir = fileURLToPath(new URL('./results/', import.meta.url))
  mkdirSync(outDir, { recursive: true })
  for (const mode of MODES) {
    const started = Date.now()
    const results = []
    for (let s = 1; s <= SEEDS; s++) results.push(runSeed(s, mode))
    const summary = {
      ...summarize(mode, results),
      seconds: Math.round((Date.now() - started) / 1000),
      date: new Date().toISOString(),
      yjs: '13.6.33',
    }
    writeFileSync(`${outDir}sim-${mode}.json`, `${JSON.stringify(summary, null, 2)}\n`)
    console.log(JSON.stringify(summary))
  }
}
