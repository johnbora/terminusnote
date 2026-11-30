// Model check of the S3 job-claim protocol (SPEC F10), by exhaustive breadth-first search
// over every interleaving of two dispatcher invocations, the agent session, the webhook,
// crashes and lease expiry. BFS returns the shortest counterexample for each violation.
//
// Properties
//   S1 safety:   a job's notebook effects are applied at most once.
//   S2 cost:     at most one agent session is created per job (reported, not required).
//   L  liveness: in every state where nothing more can happen, the job is done or failed.
//
// Protocols
//   v1  SPEC as written: claim = conditional create (If-None-Match: *); a 412 means
//       "someone else has it" and the dispatcher stops.
//   v2  claim object with a lease and an attempt number; an expired lease is taken over
//       with If-Match on the claim's ETag; the MCP server only accepts writes from the
//       current attempt (fencing); a scheduled sweeper re-invokes the dispatcher.
//   v3  v2's lease, takeover and sweeper, but an agent session's ops are staged per
//       attempt and only complete_job commits them, with a compare-and-set on the job
//       record: the first attempt to commit wins, every later one is rejected.
//
// Usage: node claim/check.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const LIMITS = { crashes: 2, expiries: 2, sessionFailures: 1 }

function initial() {
  return {
    status: 'pending', // job status in the index doc
    claim: null, // { owner, attempt, expired }
    sessions: [], // { attempt, pc: 'effect' | 'complete' | 'idle-done' | 'idle-failed' }
    effects: 0, // notebook effects accepted
    committed: null, // v3: attempt whose staged ops were committed
    d: [
      { pc: 'start', attempt: 0 },
      { pc: 'start', attempt: 0 },
    ],
    crashes: 0,
    expiries: 0,
    sessionFailures: 0,
  }
}

const clone = (s) => structuredClone(s)
const key = (s) => JSON.stringify(s)
const terminalJob = (s) => s.status === 'done' || s.status === 'failed'

function transitions(s, proto) {
  const out = []
  const add = (label, mutate) => {
    const n = clone(s)
    mutate(n)
    out.push([label, n])
  }

  s.d.forEach((d, i) => {
    const name = `D${i + 1}`
    switch (d.pc) {
      case 'start':
        // An invocation: v1 is triggered only by S3 events (bounded by crashes below);
        // v2 also by the sweeper, so an idle dispatcher can always start again.
        add(`${name} reads job status`, (n) => {
          n.d[i].pc = terminalJob(n) ? 'end' : 'claim'
        })
        break
      case 'claim':
        if (proto === 'v1') {
          add(`${name} PUT claim If-None-Match:*`, (n) => {
            if (n.claim)
              n.d[i].pc = 'end' // 412: assume someone else is on it
            else {
              n.claim = { owner: i, attempt: 1, expired: false }
              n.d[i].attempt = 1
              n.d[i].pc = 'session'
            }
          })
        } else {
          add(`${name} claim (create, or take over an expired lease with If-Match)`, (n) => {
            const c = n.claim
            if (!c || c.expired) {
              const attempt = (c?.attempt ?? 0) + 1
              n.claim = { owner: i, attempt, expired: false }
              n.d[i].attempt = attempt
              n.d[i].pc = 'session'
            } else n.d[i].pc = 'end'
          })
        }
        break
      case 'session':
        add(`${name} creates agent session (attempt ${d.attempt})`, (n) => {
          n.sessions.push({ attempt: d.attempt, pc: 'effect' })
          n.d[i].pc = 'end'
        })
        break
      case 'end':
        // v2: the sweeper invokes the dispatcher again later.
        if (proto !== 'v1' && !terminalJob(s))
          add(`${name} invoked again by the sweeper`, (n) => (n.d[i] = { pc: 'start', attempt: 0 }))
        break
    }
    // Crash (Lambda killed) between steps, then a later S3 event or the sweeper re-invokes it.
    if (['claim', 'session'].includes(d.pc) && s.crashes < LIMITS.crashes) {
      add(`${name} crashes at ${d.pc}`, (n) => {
        n.d[i] = { pc: proto === 'v1' ? 'start' : 'end', attempt: 0 }
        n.crashes += 1
      })
    }
  })

  s.sessions.forEach((x, j) => {
    const current = proto === 'v1' || s.claim?.attempt === x.attempt
    if (x.pc === 'effect') {
      add(`session ${j + 1} applies its ops${proto === 'v3' ? ' (staged)' : ''}`, (n) => {
        if (proto === 'v1' || (proto === 'v2' && current)) n.effects += 1 // v2: MCP server rejects stale attempts
        n.sessions[j].pc = 'complete'
      })
      if (s.sessionFailures < LIMITS.sessionFailures) {
        add(`session ${j + 1} fails before applying ops`, (n) => {
          n.sessions[j].pc = 'idle-failed'
          n.sessionFailures += 1
        })
      }
    } else if (x.pc === 'complete') {
      add(`session ${j + 1} calls complete_job`, (n) => {
        if (proto === 'v3') {
          // Compare-and-set on the job record: commit staged ops only if nobody has.
          if (n.committed === null && !terminalJob(n)) {
            n.committed = x.attempt
            n.effects += 1
            n.status = 'done'
          }
        } else if ((proto === 'v1' || current) && !terminalJob(n)) n.status = 'done'
        n.sessions[j].pc = 'idle-done'
      })
    } else if (x.pc === 'idle-failed') {
      // Webhook on session idle: job not complete → failed (v2/v3: only for the current attempt).
      add(`webhook sees session ${j + 1} idle without completion`, (n) => {
        if ((proto === 'v1' || current) && !terminalJob(n)) n.status = 'failed'
        n.sessions[j].pc = 'idle-done'
      })
    }
  })

  // Time passes: a lease expires (v2 only; the owner may be dead or merely slow).
  if (
    proto !== 'v1' &&
    s.claim &&
    !s.claim.expired &&
    !terminalJob(s) &&
    s.expiries < LIMITS.expiries
  ) {
    add('lease expires', (n) => {
      n.claim.expired = true
      n.expiries += 1
    })
  }
  return out
}

function check(proto) {
  const start = initial()
  const parent = new Map([[key(start), null]])
  const queue = [start]
  const found = { S1: null, S2: null, L: null }
  let states = 0
  let terminal = 0
  const trace = (s) => {
    const steps = []
    let k = key(s)
    while (parent.get(k)) {
      const [prevKey, label] = parent.get(k)
      steps.unshift(label)
      k = prevKey
    }
    return steps
  }
  while (queue.length) {
    const s = queue.shift()
    states += 1
    if (!found.S1 && s.effects > 1) found.S1 = trace(s)
    if (!found.S2 && s.sessions.length > 1) found.S2 = trace(s)
    const next = transitions(s, proto)
    // Liveness: nothing can happen any more except re-invocations that end immediately.
    const progress = next.filter(([, n]) => key(n) !== key(s))
    if (progress.length === 0) {
      terminal += 1
      if (!terminalJob(s) && !found.L) found.L = { trace: trace(s), state: s }
    }
    for (const [label, n] of next) {
      const k = key(n)
      if (!parent.has(k)) {
        parent.set(k, [key(s), label])
        queue.push(n)
      }
    }
  }
  return {
    protocol: proto,
    states,
    terminalStates: terminal,
    S1_effectsAtMostOnce: found.S1 ? { holds: false, counterexample: found.S1 } : { holds: true },
    S2_oneSessionPerJob: found.S2 ? { holds: false, counterexample: found.S2 } : { holds: true },
    L_jobAlwaysFinishes: found.L
      ? { holds: false, counterexample: found.L.trace, stuckState: found.L.state }
      : { holds: true },
  }
}

const results = ['v1', 'v2', 'v3'].map(check)
for (const r of results) {
  console.log(`\n${r.protocol}: ${r.states} states, ${r.terminalStates} terminal`)
  for (const p of ['S1_effectsAtMostOnce', 'S2_oneSessionPerJob', 'L_jobAlwaysFinishes']) {
    const v = r[p]
    console.log(`  ${p}: ${v.holds ? 'holds' : 'VIOLATED'}`)
    if (!v.holds) v.counterexample.forEach((step, i) => console.log(`     ${i + 1}. ${step}`))
  }
}
const outDir = fileURLToPath(new URL('./results/', import.meta.url))
mkdirSync(outDir, { recursive: true })
writeFileSync(
  `${outDir}check.json`,
  `${JSON.stringify({ date: new Date().toISOString(), limits: LIMITS, results }, null, 2)}\n`,
)
